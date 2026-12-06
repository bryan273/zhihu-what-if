"""Zhihu What If? - Flask app. Stateless API: the browser carries the session."""
from __future__ import annotations

import logging
import os
import threading
import time
from collections import defaultdict, deque
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, jsonify, request, send_from_directory
from pydantic import BaseModel, ConfigDict, Field, ValidationError

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")

from whatif import agents, llm  # noqa: E402
from whatif.providers import ProviderError, get_provider  # noqa: E402
from whatif.schemas import (  # noqa: E402
    DecisionProfile, EvidencePack, Scenario, SimEvent, SimState,
)

log = logging.getLogger("whatif")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

app = Flask(__name__, static_folder=str(ROOT / "static"), static_url_path="/static")
app.config["MAX_CONTENT_LENGTH"] = 512 * 1024

# ---- protect the LLM key on a public demo link ------------------------------------
_HITS: dict[str, deque] = defaultdict(deque)
_LOCK = threading.Lock()
_DAY = {"day": "", "n": 0}
PER_IP_HOURLY = int(os.environ.get("RATE_PER_IP_HOURLY", "80"))
GLOBAL_DAILY = int(os.environ.get("RATE_GLOBAL_DAILY", "4000"))


def _limited() -> bool:
    ip = (request.headers.get("X-Forwarded-For", request.remote_addr or "?")).split(",")[0].strip()
    now = time.time()
    today = time.strftime("%Y-%m-%d")
    with _LOCK:
        if _DAY["day"] != today:
            _DAY.update(day=today, n=0)
        q = _HITS[ip]
        while q and now - q[0] > 3600:
            q.popleft()
        if len(q) >= PER_IP_HOURLY or _DAY["n"] >= GLOBAL_DAILY:
            return True
        q.append(now)
        _DAY["n"] += 1
    return False


# ---- CORS: the static site (getunfoldia.com/whatif) calls this API from another origin -----------
ALLOWED_ORIGINS = {o.strip() for o in os.environ.get(
    "WHATIF_CORS_ORIGINS", "https://getunfoldia.com,https://www.getunfoldia.com,http://127.0.0.1:5055,http://localhost:5055").split(",") if o.strip()}


@app.after_request
def _cors(resp):
    origin = request.headers.get("Origin", "")
    if origin in ALLOWED_ORIGINS:
        resp.headers["Access-Control-Allow-Origin"] = origin
        resp.headers["Vary"] = "Origin"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    return resp


@app.route("/api/<path:_p>", methods=["OPTIONS"])
def _preflight(_p):
    return ("", 204)


def err(code: str, message: str, status: int):
    return jsonify({"error": {"code": code, "message": message}}), status


@app.errorhandler(llm.LLMError)
def _llm_err(e):
    log.warning("llm error: %s", e)
    return err("llm_unavailable", "The AI service could not produce a valid answer. Please retry.", 502)


@app.errorhandler(ValidationError)
def _val_err(e):
    return err("bad_request", "; ".join(f"{'.'.join(map(str, x['loc']))}: {x['msg']}" for x in e.errors()[:4]), 400)


@app.errorhandler(ValueError)
def _value_err(e):
    return err("conflict", str(e), 409)


@app.errorhandler(413)
def _too_big(e):
    return err("too_large", "Request is too large.", 413)


@app.before_request
def _guard():
    if request.path.startswith("/api/") and request.method == "POST" and _limited():
        return err("rate_limited", "Too many requests. Please try again later.", 429)


# ---- request models ----------------------------------------------------------------
class _Req(BaseModel):
    model_config = ConfigDict(extra="ignore")
    lang: str = "en"

    def norm_lang(self) -> str:
        raw = (self.lang or "").strip().lower().replace("_", "-").split("-")[0]
        if raw == "in":
            raw = "id"
        return raw if raw in agents.LANG_NAME else "en"


class AnalyzeReq(_Req):
    question: str = Field(min_length=1, max_length=1000)
    category: str = Field(default="other", max_length=40)


class _Ctx(_Req):
    decision: DecisionProfile
    answers: dict[str, str] = Field(default_factory=dict)


class ResearchReq(_Ctx):
    pass


class ScenariosReq(_Ctx):
    evidence: EvidencePack


class SimStartReq(ScenariosReq):
    scenario: Scenario


class SimChoiceReq(SimStartReq):
    state: SimState
    event: SimEvent
    choice_id: str = Field(min_length=1, max_length=20)


class BlueprintReq(ScenariosReq):
    scenarios: list[Scenario] = Field(min_length=1, max_length=3)
    simulations: list[SimState] = Field(default_factory=list)


def _clean_answers(a: dict[str, str]) -> dict[str, str]:
    return {str(k)[:20]: str(v).strip()[:1000] for k, v in list(a.items())[:10]}


# ---- routes ------------------------------------------------------------------------
@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/img/<path:filename>")
def static_img_alias(filename: str):
    return send_from_directory(str(ROOT / "static" / "img"), filename)



@app.get("/api/zhihu/search")
def zhihu_search():
    """Live Zhihu search proxy. The Access Secret never leaves the server; results are cached and budgeted."""
    p = get_provider()
    if p.is_demo or not hasattr(p, "_fetch"):
        return err("ZHIHU_NOT_CONFIGURED", "Zhihu search is not configured on this server.", 503)
    if _limited():
        return err("RATE_LIMITED", "Too many requests. Try again later.", 429)
    q = (request.args.get("q") or "").strip()[:80]
    if not q:
        return err("BAD_REQUEST", "q is required", 400)
    try:
        raw = p._fetch(q)
    except ProviderError as e:
        log.warning("zhihu search failed: %s", e)
        return err("ZHIHU_UNAVAILABLE", "Zhihu search is unavailable right now.", 502)
    items, seen = [], set()
    for it in raw:
        cid = str(it.get("ContentID") or "")
        text = (it.get("ContentText") or "").strip()
        if not cid or cid in seen or not text:
            continue
        seen.add(cid)
        items.append({"id": cid, "title": (it.get("Title") or "")[:120], "excerpt": text[:420],
                      "url": (it.get("Url") or "").split("?")[0] or None, "author": it.get("AuthorName") or None,
                      "votes": int(it.get("VoteUpCount") or 0), "type": it.get("ContentType") or None})
    items.sort(key=lambda x: -x["votes"])
    return jsonify({"items": items[:12], "retrieved_at": __import__("datetime").datetime.now(
        __import__("datetime").timezone.utc).isoformat()})


ASK_SYSTEM = (
    "You answer a user's question about ONE scene of a decision simulation. Use ONLY the JSON context you are given: "
    "the scene, the user's profile, their decisions so far, and the evidence items. Never invent a source, quote, statistic, "
    "salary, law or visa rule. If the context does not support an answer, say so plainly. Do not tell the user what to decide. "
    "Reply in the requested language, at most 120 words. Return JSON: {\"answer\": string, \"citations\": [evidence ids you relied on]}."
)


@app.post("/api/ask")
def ask():
    if _limited():
        return err("RATE_LIMITED", "Too many requests. Try again later.", 429)
    d = request.get_json(silent=True) or {}
    question = str(d.get("question") or "").strip()[:300]
    if not question:
        return err("BAD_REQUEST", "question is required", 400)
    raw_lang = str(d.get("lang") or "").strip().lower().replace("_", "-").split("-")[0]
    if raw_lang == "in":
        raw_lang = "id"
    lang = agents.LANG_NAME.get(raw_lang, "English")
    ev = [e for e in (d.get("evidence") or [])[:8] if isinstance(e, dict) and e.get("id")]
    ctx = {"language": lang, "scene": d.get("event"), "profile": d.get("profile"), "history": (d.get("history") or [])[:20],
           "evidence": [{k: e.get(k) for k in ("id", "claim", "excerpt", "limitations", "provenance")} for e in ev]}
    import json as _json
    out = llm.chat_json(ASK_SYSTEM, _json.dumps({"question": question, "context": ctx}, ensure_ascii=False),
                        max_tokens=500, temperature=0.3)
    allowed = {e["id"] for e in ev}
    cites = [c for c in (out.get("citations") or []) if c in allowed]
    return jsonify({"answer": str(out.get("answer") or "")[:900], "citations": cites})


@app.get("/custom")
def custom():
    return send_from_directory(app.static_folder, "custom.html")


@app.get("/api/health")
def health():
    p = get_provider()
    return jsonify({"ok": True, "llm_configured": bool(llm.providers()),
                    "provider": p.name, "demo_data": p.is_demo})


@app.post("/api/analyze")
def analyze():
    r = AnalyzeReq.model_validate(request.get_json(silent=True) or {})
    if not r.question.strip():
        return err("bad_request", "Please describe your decision.", 400)
    prof = agents.analyze(r.question.strip(), r.category, r.norm_lang())
    return jsonify({"decision": prof.model_dump()})


@app.post("/api/research")
def research():
    r = ResearchReq.model_validate(request.get_json(silent=True) or {})
    pack = agents.research(r.decision, _clean_answers(r.answers), r.norm_lang())
    return jsonify({"evidence": pack.model_dump()})


@app.post("/api/scenarios")
def scenarios():
    r = ScenariosReq.model_validate(request.get_json(silent=True) or {})
    s = agents.make_scenarios(r.decision, _clean_answers(r.answers), r.evidence, r.norm_lang())
    return jsonify(s.model_dump())


@app.post("/api/sim/start")
def sim_start():
    r = SimStartReq.model_validate(request.get_json(silent=True) or {})
    state, ev = agents.sim_start(r.decision, _clean_answers(r.answers), r.evidence, r.scenario, r.norm_lang())
    return jsonify({"state": state.model_dump(), "event": ev.model_dump()})


@app.post("/api/sim/choice")
def sim_choice():
    r = SimChoiceReq.model_validate(request.get_json(silent=True) or {})
    if r.state.scenario_id != r.scenario.scenario_id:
        raise ValueError("state does not belong to this scenario")
    state, step = agents.sim_choice(r.decision, _clean_answers(r.answers), r.evidence, r.scenario,
                                    r.state, r.event, r.choice_id, r.norm_lang())
    return jsonify({"state": state.model_dump(), "step": step.model_dump()})


@app.post("/api/blueprint")
def blueprint():
    r = BlueprintReq.model_validate(request.get_json(silent=True) or {})
    res = agents.make_blueprint(r.decision, _clean_answers(r.answers), r.evidence, r.scenarios,
                                r.simulations, r.norm_lang())
    return jsonify(res.model_dump())


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5055")), debug=False, threaded=True)
