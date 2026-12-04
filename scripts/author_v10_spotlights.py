"""Author WHAT IF? v10 Viral Marketing Spotlight Scenarios (EN/ZH/VI) + Deduplicate Road/Cover Art across all 33 scenarios.
Spotlights:
  1. jaycent_elyssa  - The Silicon Gambit: Jaycent Huang & Elyssa Huang (Nuvidia CEO & MegaVelocity Singapore cloud partner)
  2. sam_board_coup  - The Friday Ouster: Samual Altman & Dr. Ilia Suts (AI lab CEO vs safety board coup)
  3. elan_split_bet  - The Last $40M: Elan Marsk's Christmas Cliff (rocket startup vs EV factory dual-bankruptcy bet)
"""
import concurrent.futures
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
SELLER = re.compile(r"留学|教育|考研|求职|招聘|咨询|中介|助手|学院|机构|官方|顾问|导师|老师|学长|学姐|career|offer|college", re.I)
BANNED_RE = re.compile(r"probability of success|\brecommended\b|best choice|% of people", re.I)

def load_env():
    env = {}
    p = ROOT / ".env"
    if p.exists():
        for ln in p.read_text(encoding="utf-8").splitlines():
            if "=" in ln and not ln.strip().startswith("#"):
                k, v = ln.split("=", 1)
                env[k.strip()] = v.strip()
    return env

ENV = load_env()
ZH_SECRET = ENV.get("ZHIHU_ACCESS_SECRET") or os.environ.get("ZHIHU_ACCESS_SECRET", "")
DS_KEY = ENV.get("DEEPSEEK_KEY", "")
DS_BASE = (ENV.get("DEEPSEEK_BASE") or "https://api.deepseek.com").rstrip("/")
if not DS_BASE.endswith("/v1"):
    DS_BASE += "/v1"

CAT_LABELS = {
    "career":  {"en": "Career", "zh": "职业", "vi": "Sự nghiệp"},
    "love":    {"en": "Love & Relationships", "zh": "感情与亲密关系", "vi": "Tình yêu & Quan hệ"},
    "study":   {"en": "Study & Exams", "zh": "升学与考证", "vi": "Học tập & Thi cử"},
    "money":   {"en": "Money & Living", "zh": "财务与安居", "vi": "Tài chính & Đời sống"},
    "startup": {"en": "Venture", "zh": "创业", "vi": "Khởi nghiệp"},
    "life":    {"en": "Life & Family", "zh": "人生与家庭", "vi": "Cuộc sống & Gia đình"},
}

SPOTLIGHTS = [
    {
        "id": "jaycent_elyssa", "cat": "career", "order": 1, "featured": True, "duo": True,
        "cover": ["penthouse", {"time": "dusk", "obj": "silicon_wafer"}],
        "road_anims": [
            ["penthouse", {"time": "love", "obj": "secret_chat"}],
            ["boardroom", {"time": "day", "obj": "shield_boundary"}],
            ["senate", {"time": "overcast", "obj": "handshake_split"}],
        ],
        "zone": "office_tower", "prop": "contract",
        "premise": (
            "You are Jaycent Huang, married 30-year leather-jacket co-founder and CEO of Nuvidia, the world's most valuable AI chipmaker. "
            "Elyssa Huang (no relation), charismatic founder of Singapore sovereign-cloud powerhouse MegaVelocity, controls a $4B Asian GPU cluster channel. "
            "Late-night private dinners in Singapore spark unmistakable mutual romantic chemistry while US export-control audits, a watchful board, and your 30-year marriage sit on the fault line. "
            "Path A: Pursue the private relationship with Elyssa while scaling the MegaVelocity GPU partnership (tests secret leverage, priority chip requests, spouse discovery, Senate/export scrutiny, and a 12-day CEO resignation/reinstatement crisis). "
            "Path B: Preserve the MegaVelocity commercial partnership while enforcing ironclad personal and compliance boundaries (tests whether Elyssa cools the deal or courts rival silicon, audit survival, and unspoken personal tension). "
            "Path C: Restructure and transfer MegaVelocity oversight to independent executives or alternative regional cloud partners to eliminate the conflict (tests short-term Asian revenue hit and rumors vs clean governance armor and marital stability)."
        ),
        "query": "公司高管 利益冲突 董事会 丑闻 治理",
    },
    {
        "id": "sam_board_coup", "cat": "startup", "order": 2, "featured": True, "duo": True,
        "cover": ["boardroom", {"time": "overcast", "obj": "gavel_subpoena"}],
        "road_anims": [
            ["boardroom", {"time": "day", "obj": "stage_mic"}],
            ["office", {"time": "dusk", "obj": "term_sheet"}],
            ["senate", {"time": "overcast", "obj": "shield_boundary"}],
        ],
        "zone": "office_tower", "prop": "contract",
        "premise": (
            "You are Samual Altman, charismatic CEO of FrontierAI, locked in a covert power struggle with your co-founder and Chief Scientist Dr. Ilia Suts and a nonprofit safety board days before a $90B tender offer. "
            "On a Friday morning, you learn the board is quietly preparing a surprise ouster vote accusing you of racing commercialization ahead of safety commitments. "
            "Path A: Push full-speed commercialization and rally investors and 700 employees to force a board showdown (tests employee walkout leverage, hyperscaler backing, and permanent trust rupture with your co-founder). "
            "Path B: Negotiate a binding safety-oversight truce with Dr. Ilia Suts before the board meets, slowing product launches to keep the founding team unified (tests investor impatience, rival lab catch-up, and whether Dr. Suts still trusts your word). "
            "Path C: Step aside cleanly to build an independent commercial AI venture with backing from your largest cloud partner (tests talent poaching lawsuits, losing the FrontierAI brand, and escaping nonprofit governance constraints)."
        ),
        "query": "创业公司 创始人 董事会 罢免 控制权 商业化 安全",
    },
    {
        "id": "elan_split_bet", "cat": "money", "order": 3, "featured": True, "duo": True,
        "cover": ["lab", {"time": "night", "obj": "stock_candle"}],
        "road_anims": [
            ["lab", {"time": "dusk", "obj": "runway_ledger"}],
            ["harbor", {"time": "dawn", "obj": "compass_node"}],
            ["apartment", {"time": "overcast", "obj": "split_heart_glass"}],
        ],
        "zone": "home_desk", "prop": "coin_stack",
        "premise": (
            "It is December 2008. You are Elan Marsk, sitting on your last $40M of personal cash from your previous exit while both of your companies face Christmas bankruptcy: "
            "OrbitalX has just suffered three straight rocket launch failures (one last rocket left), and VoltaMotors is burning $4M a month with payroll due in 72 hours while your divorce and press mockery escalate. "
            "Path A: Split your final $40M down the middle to keep both OrbitalX and VoltaMotors alive through one final launch and financing round (tests total personal bankruptcy if either slips, extreme sleeplessness, and rare dual-miracle survival). "
            "Path B: Go all-in on VoltaMotors' electric car round and let OrbitalX fold or sell its IP for parts (tests saving your highest-valuation consumer asset at the cost of your lifelong space mission and loyal rocket engineers). "
            "Path C: Ring-fence $10M for personal/family security and bring in controlling outside investors who strip your CEO title to rescue the companies (tests surviving financially with dignity vs losing control of the visions you built)."
        ),
        "query": "创业 资金链断裂 坚持还是放弃 真实经历",
    },
]

def zhihu_search(query):
    if not ZH_SECRET:
        return []
    url = "https://developer.zhihu.com/api/v1/content/zhihu_search?Query=" + urllib.parse.quote(query) + "&Count=8"
    req = urllib.request.Request(url, headers={
        "Authorization": f"Bearer {ZH_SECRET}",
        "X-Request-Timestamp": str(int(time.time())),
        "Content-Type": "application/json",
    })
    try:
        with urllib.request.urlopen(req, timeout=14) as r:
            j = json.loads(r.read().decode("utf-8"))
        out = []
        for x in (j.get("Data") or {}).get("Items") or []:
            u = str(x.get("Url") or "").split("?")[0]
            if not re.match(r"^https://([a-z0-9-]+\.)*zhihu\.com/", u):
                continue
            auth = str(x.get("AuthorName") or "").strip()
            if SELLER.search(auth):
                continue
            txt = re.sub(r"\s+", " ", str(x.get("ContentText") or "")).strip()
            title = re.sub(r"\s*-\s*知乎$", "", str(x.get("Title") or "").strip())
            if not txt or not title:
                continue
            out.append({
                "source_title": title[:140], "excerpt": txt[:200],
                "source_url": u, "author_name": auth[:40] or "知乎用户",
            })
        return out[:4]
    except Exception:
        return []

def llm_json(system_prompt, user_prompt, max_tokens=8192, temp=0.65):
    last_err = None
    for attempt in range(3):
        try:
            body = {
                "model": "deepseek-chat",
                "messages": [
                    {"role": "system", "content": system_prompt + "\nIMPORTANT: Output compact minified JSON (no pretty indentation)."},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": temp,
                "max_tokens": max_tokens,
                "response_format": {"type": "json_object"},
                "stream": True,
            }
            req = urllib.request.Request(
                f"{DS_BASE}/chat/completions",
                data=json.dumps(body).encode("utf-8"),
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {DS_KEY}", "User-Agent": "whatif-v10"},
                method="POST",
            )
            parts = []
            with urllib.request.urlopen(req, timeout=180) as r:
                for raw_line in r:
                    line = raw_line.decode("utf-8", errors="replace").strip()
                    if not line.startswith("data:"):
                        continue
                    payload = line[5:].strip()
                    if payload == "[DONE]":
                        break
                    try:
                        chunk = json.loads(payload)
                        delta = (chunk.get("choices") or [{}])[0].get("delta") or {}
                        if delta.get("content"):
                            parts.append(delta["content"])
                    except Exception:
                        pass
            txt = "".join(parts).strip()
            txt = re.sub(r"^```(?:json)?\s*|\s*```$", "", txt)
            a, z = txt.find("{"), txt.rfind("}")
            if a >= 0 and z > a:
                txt = txt[a:z + 1]
            return json.loads(txt)
        except Exception as e:
            last_err = e
            time.sleep(2.0 * (attempt + 1))
    raise RuntimeError(f"LLM failed: {last_err}")

def clean_text(s):
    if not isinstance(s, str):
        return s
    s = s.replace("\u2014", ", ").replace("—", ", ")
    s = BANNED_RE.sub("simulation odds", s)
    return s.strip()

def deep_clean(obj, skip_keys=frozenset({"source_title", "excerpt", "source_url", "author_name"})):
    if isinstance(obj, dict):
        return {k: (v if k in skip_keys else deep_clean(v, skip_keys)) for k, v in obj.items()}
    if isinstance(obj, list):
        return [deep_clean(x, skip_keys) for x in obj]
    if isinstance(obj, str):
        return clean_text(obj)
    return obj

ART_OBJS_POOL = [
    "silicon_wafer", "secret_chat", "shield_boundary", "handshake_split", "gavel_subpoena",
    "wedding_rings", "split_heart_glass", "term_sheet", "stock_candle", "runway_ledger",
    "stage_mic", "offer_letter", "compass_node", "dual_clock", "keycard_lease",
    "boarding_pass", "visa_dossier", "laptop_build", "admission_letter", "thesis_volume",
    "cafe_espresso", "mortgage_house", "baby_crib", "family_bridge", "backpack_nomad",
]

def author_spotlight_en(spec, zh_posts):
    zh_ctx = "\n".join(f"[{i+1}] {p['source_title']}: {p['excerpt']}" for i, p in enumerate(zh_posts)) or "(none)"
    meta_sys = f"""You are a master interactive-fiction designer authoring a flagship, high-stakes viral scenario in English following the WHAT IF Content Bible.
STRICT RULES:
- ZERO em dashes (never use '—'). ZERO banned phrases ("probability of success", "recommended", "best choice", "% of people").
- Morally neutral: NEVER frame one option as virtuous and another as foolish. Every choice has real gains and real sacrifices.
- Include 5 tailored indicators (snake_case ascii ids, icons from [wallet,clock,briefcase,trending,users,heart,book,door,star], start: 50, label, hint).
- Include 2 sharp profile setup questions (id, label, type:"select", why, options:[[key,label],[key,label],[key,label]]).
- Include 3 distinct strategic paths (id "A","B","C", title, summary, prologue, best:[2 items], costs:[2 items], assumptions:[2 items], zone, mood, actorMode, prop).
- Include 6 distinct endings (last one MUST have "if":{{}}) using the FULL 7-Part Deep Conclusion schema:
  Each ending: {{id, title, summary, if:{{...}}, uncertain:[2 strings], conclusion:{{
    headline, classification:"positive|negative|mixed|bittersweet|unexpected_success|unresolved|unexpected_consequence",
    whatHappened, gained:[2 x {{item, whyItMatters}}],
    sacrificed:{{immediate, longTerm, hidden}},
    uncertain:[2 x {{question, control:"external|influenceable"}}],
    deeperInsight, reflectionQuestion, fitWhen, watchOut, takeaways:[3 concrete items]
  }}}}.
- Include "zh_summaries": array matching the {len(zh_posts)} real Zhihu posts provided, each {{"claim":"<max 22 words>","detail":"<50-70 word summary>","context":"<max 10 words>","limit":"<max 14 words>","type":"experience|risk|contradiction|challenge"}}.
Return ONE valid JSON object with keys: title, blurb, indicators, profile, paths, endings, zh_summaries."""

    raw = llm_json(meta_sys, f"Scenario ID: {spec['id']}\nPremise:\n{spec['premise']}\n\nReal Zhihu posts:\n{zh_ctx}", max_tokens=8192, temp=0.65)
    inds = (raw.get("indicators") or [])[:5]
    for x in inds:
        x["start"] = 50
        x.setdefault("icon", "star")
    ind_ids = [x["id"] for x in inds]

    ev_list = []
    sums = raw.get("zh_summaries") or []
    for i, p in enumerate(zh_posts):
        sm = sums[i] if i < len(sums) and isinstance(sums[i], dict) else {}
        ev_list.append({
            "id": f"e{i+1}", "provenance": "zhihu_official_api",
            "insight_type": sm.get("type") if sm.get("type") in ("opportunity", "challenge", "risk", "contradiction", "experience", "open_question") else "experience",
            "claim": sm.get("claim") or f"First-hand Zhihu perspective on {spec['id'].replace('_',' ')}",
            "detail": sm.get("detail") or sm.get("claim") or p["excerpt"],
            "context": sm.get("context") or "First-hand Zhihu writer",
            "limitations": sm.get("limit") or "Individual case; verify against your own context.",
            "source_title": p["source_title"], "excerpt": p["excerpt"],
            "source_url": p["source_url"], "author_name": p["author_name"],
            "tags": [spec["cat"], spec["id"]],
        })
    valid_ev_ids = [e["id"] for e in ev_list]

    paths = (raw.get("paths") or [])[:3]
    for pi, p in enumerate(paths):
        pid = "ABC"[pi]
        p["id"] = pid
        p["start_event"] = pid.lower() + "1"
        p["anim"] = spec["road_anims"][pi]
        p.setdefault("start", {})

    events = {}
    for pi, p in enumerate(paths):
        pc = p["id"].lower()
        path_sys = f"""Author the 5 high-stakes branching narrative events for Path {p['id']} ("{p['title']}") of "{raw['title']}".
STRICT RULES:
- ZERO em dashes. ZERO banned phrases. Never leak zone IDs like cafe_table or office_tower into prose.
- Every event narrative (24 to 48 words) MUST weave in concrete stakes, named characters from the premise, and other-character agency.
- EXACT 5 EVENT IDs: "{pc}1", "{pc}2a", "{pc}2b", "{pc}3a", "{pc}4":
  * "{pc}1": branches to "{pc}2a" OR "{pc}2b" (ensure BOTH "{pc}2a" and "{pc}2b" are reachable via choice outcomes!).
  * "{pc}2a": branches to "{pc}3a" OR "{pc}4".
  * "{pc}2b": branches to "{pc}3a" OR "{pc}4".
  * "{pc}3a": goes to "{pc}4".
  * "{pc}4": goes to "@end".
- Each event has 3 choices ("c1","c2","c3") with 3 DIFFERENT "artObj" values from {ART_OBJS_POOL[:14]}, 2 conditional outcomes ("o1" baseWeight 60, "o2" baseWeight 40) with indicator modifiers using ONLY {ind_ids}.
- Duo 3D choreography: use actorMode in [duo_close, duo_tension, duo_split, solo] and props in [heart_whole, heart_cracked, contract, coin_stack, suitcase, laptop, compass].
- Zones: [home_desk, transit_bridge, office_tower, cafe_table, campus_quad, airport_gate, night_apartment, horizon_overlook]. Actions: [work_laptop, talk_table, wait_luggage, read_contract, look_horizon, headwind]. Moods: [dawn, day, dusk, night, storm].
- Evidence IDs: {valid_ev_ids}.
Return ONE valid JSON object {{"events": {{"{pc}1":{{...}},"{pc}2a":{{...}},"{pc}2b":{{...}},"{pc}3a":{{...}},"{pc}4":{{...}}}}}}."""
        pe = llm_json(path_sys, f"Path {p['id']}: {p['title']}\nSummary: {p['summary']}\nPrologue: {p['prologue']}\nPremise: {spec['premise']}", max_tokens=8192, temp=0.68)
        ev_map = pe.get("events") if isinstance(pe.get("events"), dict) else pe
        for eid in (f"{pc}1", f"{pc}2a", f"{pc}2b", f"{pc}3a", f"{pc}4"):
            ev = ev_map[eid]
            ev["id"] = eid
            ev.setdefault("chapter", f"Phase {eid[1]}")
            ev.setdefault("prompt", "How do you respond?")
            ev["anim"] = spec["road_anims"][pi]
            ev.setdefault("scene", {"caption": ev.get("title", eid)})
            if not ev["scene"].get("caption"):
                ev["scene"]["caption"] = ev.get("title", eid)
            ev["why"] = ev.get("why") or {"text": "", "evidence": []}
            ev["why"]["evidence"] = [x for x in (ev["why"].get("evidence") or []) if x in valid_ev_ids] or valid_ev_ids[:1]
            ev["tags"] = [spec["cat"], spec["id"]]
            allowed_next = (
                [f"{pc}2a", f"{pc}2b"] if eid.endswith("1") else
                [f"{pc}3a", f"{pc}4"] if eid.endswith("2a") or eid.endswith("2b") else
                [f"{pc}4"] if eid.endswith("3a") else
                ["@end"]
            )
            used_objs = set()
            for ci, c in enumerate((ev.get("choices") or [])[:3]):
                c["id"] = f"c{ci+1}"
                c.setdefault("label", f"Option {ci+1}")
                c.setdefault("tradeoff", "Weigh immediate leverage against long-term exposure.")
                c["deltas"] = {k: max(-12, min(12, int(v))) for k, v in (c.get("deltas") or {}).items() if k in ind_ids}
                obj = c.get("artObj") if c.get("artObj") in ART_OBJS_POOL and c.get("artObj") not in used_objs else None
                if not obj:
                    obj = next(x for x in ART_OBJS_POOL if x not in used_objs)
                used_objs.add(obj)
                c["artObj"] = obj
                if c.get("next") not in allowed_next:
                    c["next"] = allowed_next[ci % len(allowed_next)]
                outs = (c.get("outcomes") or [])[:2]
                c["outcomes"] = outs
                for oi, o in enumerate(outs):
                    o["id"] = f"o{ci+1}_{oi+1}"
                    o["baseWeight"] = 60 if oi == 0 else 40
                    o["band"] = "high" if oi == 0 else "moderate"
                    o["deltas"] = {k: max(-12, min(12, int(v))) for k, v in (o.get("deltas") or {}).items() if k in ind_ids}
                    if eid.endswith("1"):
                        o["next"] = f"{pc}2a" if oi == 0 else f"{pc}2b"
                    elif o.get("next") not in allowed_next:
                        o["next"] = allowed_next[(ci + oi) % len(allowed_next)]
                    clean_mods = []
                    for m in (o.get("modifiers") or []):
                        if isinstance(m, dict) and isinstance(m.get("if"), dict) and isinstance(m.get("add"), (int, float)):
                            cond = {}
                            for op in ("min", "max"):
                                if isinstance(m["if"].get(op), dict):
                                    sub = {k: int(v) for k, v in m["if"][op].items() if k in ind_ids}
                                    if sub:
                                        cond[op] = sub
                            if cond:
                                clean_mods.append({"if": cond, "add": max(-25, min(25, int(m["add"])))})
                    o["modifiers"] = clean_mods or [{"if": {"min": {ind_ids[0]: 55}}, "add": 15 if oi == 0 else -10}]
            events[eid] = ev

    endings = raw.get("endings") or []
    for en in endings[:-1]:
        cond = {}
        if isinstance(en.get("if"), dict):
            for op in ("min", "max"):
                if isinstance(en["if"].get(op), dict):
                    sub = {k: int(v) for k, v in en["if"][op].items() if k in ind_ids}
                    if sub:
                        cond[op] = sub
        en["if"] = cond or {"min": {ind_ids[0]: 60}}
    endings[-1]["if"] = {}
    for en in endings:
        en.setdefault("anim", ["horizon", {"time": "dawn"}])
        en.setdefault("uncertain", [])

    return deep_clean({
        "id": spec["id"], "cat": spec["cat"], "order": spec["order"], "featured": True,
        "category": CAT_LABELS[spec["cat"]]["en"], "minutes": 7, "version": "2.0",
        "probModelVersion": "2.0-illustrative", "v10_spotlight": True, "duo": True,
        "title": raw["title"], "question": raw["title"], "blurb": raw["blurb"],
        "anim": spec["cover"], "queries": [spec["query"]],
        "indicators": inds, "profile": raw.get("profile") or [],
        "paths": paths, "events": events, "endings": endings,
        "evidence": ev_list, "stress": [],
    })

def translate_case(case_en, lang):
    target = "Simplified Chinese (简体中文)" if lang == "zh" else "natural Vietnamese (Tiếng Việt)"
    sys_p = f"""Translate EVERY user-facing text value in this JSON into {target}.
Preserve ALL JSON keys, array lengths, IDs, classification enum values, and control enum values ("external"|"influenceable") unchanged!
ZERO em dashes. ZERO banned phrases. Return ONLY valid JSON."""
    meta_payload = {
        "title": case_en["title"], "blurb": case_en["blurb"],
        "indicators": [{"id": x["id"], "label": x["label"], "hint": x["hint"]} for x in case_en["indicators"]],
        "profile": [{"id": f["id"], "label": f["label"], "why": f["why"], "options": [[o[0], o[1]] for o in f["options"]]} for f in case_en["profile"]],
        "paths": [{"id": p["id"], "title": p["title"], "summary": p["summary"], "prologue": p["prologue"], "best": p["best"], "costs": p["costs"], "assumptions": p["assumptions"]} for p in case_en["paths"]],
        "endings": [{"id": e["id"], "title": e["title"], "summary": e["summary"], "uncertain": e["uncertain"], "conclusion": e["conclusion"]} for e in case_en["endings"]],
        "evidence": [{"id": e["id"], "claim": e["claim"], "detail": e["detail"], "context": e["context"], "limitations": e["limitations"]} for e in case_en["evidence"]],
    }
    tr = llm_json(sys_p, json.dumps(meta_payload, ensure_ascii=False), max_tokens=8192, temp=0.35)
    ev_tr = {}
    for pc in ("a", "b", "c"):
        ev_payload = {
            eid: {
                "chapter": ev.get("chapter", "Phase 1"), "title": ev.get("title", eid), "narrative": ev.get("narrative", ""), "prompt": ev.get("prompt", ""),
                "caption": ev["scene"]["caption"], "why": ev["why"]["text"],
                "choices": [{"id": c["id"], "label": c.get("label", ""), "tradeoff": c.get("tradeoff", ""), "outcomes": [{"id": o["id"], "title": o.get("title", ""), "text": o.get("text", "")} for o in c.get("outcomes", [])]} for c in ev.get("choices", [])],
            }
            for eid, ev in case_en["events"].items() if eid.startswith(pc)
        }
        tr_p = llm_json(sys_p, json.dumps({"events": ev_payload}, ensure_ascii=False), max_tokens=8192, temp=0.35)
        ev_tr.update(tr_p.get("events") if isinstance(tr_p.get("events"), dict) else tr_p)

    out = json.loads(json.dumps(case_en))
    out["category"] = CAT_LABELS[case_en["cat"]][lang]
    out["title"] = tr.get("title") or out["title"]
    out["question"] = out["title"]
    out["blurb"] = tr.get("blurb") or out["blurb"]
    ind_map = {x["id"]: x for x in (tr.get("indicators") or []) if isinstance(x, dict) and "id" in x}
    for x in out["indicators"]:
        if x["id"] in ind_map:
            x["label"] = ind_map[x["id"]].get("label") or x["label"]
            x["hint"] = ind_map[x["id"]].get("hint") or x["hint"]
    prof_map = {x["id"]: x for x in (tr.get("profile") or []) if isinstance(x, dict) and "id" in x}
    for f in out["profile"]:
        if f["id"] in prof_map:
            tf = prof_map[f["id"]]
            f["label"] = tf.get("label") or f["label"]
            f["why"] = tf.get("why") or f["why"]
            om = {o[0]: o[1] for o in (tf.get("options") or []) if isinstance(o, list) and len(o) >= 2}
            f["options"] = [[o[0], om.get(o[0], o[1])] for o in f["options"]]
    pmap = {x["id"]: x for x in (tr.get("paths") or []) if isinstance(x, dict) and "id" in x}
    for p in out["paths"]:
        if p["id"] in pmap:
            tp = pmap[p["id"]]
            for k in ("title", "summary", "prologue", "best", "costs", "assumptions"):
                if tp.get(k):
                    p[k] = tp[k]
    for eid, ev in out["events"].items():
        te = ev_tr.get(eid) or {}
        for k in ("chapter", "title", "narrative", "prompt"):
            if te.get(k):
                ev[k] = te[k]
        if te.get("caption"):
            ev["scene"]["caption"] = te["caption"]
        if te.get("why"):
            ev["why"]["text"] = te["why"]
        cmap = {c["id"]: c for c in (te.get("choices") or []) if isinstance(c, dict) and "id" in c}
        for c in ev["choices"]:
            tc = cmap.get(c["id"]) or {}
            if tc.get("label"):
                c["label"] = tc["label"]
            if tc.get("tradeoff"):
                c["tradeoff"] = tc["tradeoff"]
            omap = {o["id"]: o for o in (tc.get("outcomes") or []) if isinstance(o, dict) and "id" in o}
            for o in c["outcomes"]:
                to = omap.get(o["id"]) or {}
                if to.get("title"):
                    o["title"] = to["title"]
                if to.get("text"):
                    o["text"] = to["text"]
    emap = {x["id"]: x for x in (tr.get("endings") or []) if isinstance(x, dict) and "id" in x}
    for e in out["endings"]:
        te = emap.get(e["id"]) or {}
        for k in ("title", "summary", "uncertain", "conclusion"):
            if te.get(k):
                e[k] = te[k]
    vmap = {x["id"]: x for x in (tr.get("evidence") or []) if isinstance(x, dict) and "id" in x}
    for e in out["evidence"]:
        tv = vmap.get(e["id"]) or {}
        for k in ("claim", "detail", "context", "limitations"):
            if tv.get(k):
                e[k] = tv[k]
    return deep_clean(out)

# Curated distinct Cover + 3-Road Art Map for ALL 33 scenarios so NO 2 roads in a scenario and NO 2 covers in a category ever match!
DISTINCT_ART = {
    # Spotlights
    "jaycent_elyssa": (["penthouse", {"time": "dusk", "obj": "silicon_wafer"}], [["penthouse", {"time": "love", "obj": "secret_chat"}], ["boardroom", {"time": "day", "obj": "shield_boundary"}], ["senate", {"time": "overcast", "obj": "handshake_split"}]]),
    "sam_board_coup": (["boardroom", {"time": "overcast", "obj": "gavel_subpoena"}], [["boardroom", {"time": "day", "obj": "stage_mic"}], ["office", {"time": "dusk", "obj": "term_sheet"}], ["senate", {"time": "overcast", "obj": "shield_boundary"}]]),
    "elan_split_bet": (["lab", {"time": "night", "obj": "stock_candle"}], [["lab", {"time": "dusk", "obj": "runway_ledger"}], ["harbor", {"time": "dawn", "obj": "compass_node"}], ["apartment", {"time": "overcast", "obj": "split_heart_glass"}]]),
    # Career (5)
    "career":         (["viaduct", {"time": "dawn", "obj": "boarding_pass"}], [["terminal", {"time": "day", "obj": "visa_dossier"}], ["office", {"time": "day", "obj": "offer_letter"}], ["viaduct", {"time": "dusk", "obj": "dual_clock"}]]),
    "ai_pivot":       (["studio", {"time": "day", "obj": "laptop_build"}], [["lab", {"time": "day", "obj": "silicon_wafer"}], ["office", {"time": "dawn", "obj": "offer_letter"}], ["studio", {"time": "dusk", "obj": "stage_mic"}]]),
    "tier1_home":     (["harbor", {"time": "dusk", "obj": "keycard_lease"}], [["penthouse", {"time": "dusk", "obj": "mortgage_house"}], ["harbor", {"time": "dawn", "obj": "family_bridge"}], ["viaduct", {"time": "day", "obj": "backpack_nomad"}]]),
    "toxic_boss":     (["office", {"time": "overcast", "obj": "offer_letter"}], [["office", {"time": "overcast", "obj": "handshake_split"}], ["studio", {"time": "day", "obj": "shield_boundary"}], ["boardroom", {"time": "dawn", "obj": "compass_node"}]]),
    "manager_ic":     (["boardroom", {"time": "day", "obj": "stage_mic"}], [["boardroom", {"time": "day", "obj": "term_sheet"}], ["lab", {"time": "dawn", "obj": "laptop_build"}], ["office", {"time": "dusk", "obj": "dual_clock"}]]),
    # Love (5)
    "love_money":     (["hearth", {"time": "love", "obj": "runway_ledger"}], [["cafe", {"time": "dawn", "obj": "runway_ledger"}], ["apartment", {"time": "day", "obj": "shield_boundary"}], ["hearth", {"time": "overcast", "obj": "split_heart_glass"}]]),
    "ldr_move":       (["terminal", {"time": "dusk", "obj": "boarding_pass"}], [["terminal", {"time": "dawn", "obj": "boarding_pass"}], ["viaduct", {"time": "day", "obj": "dual_clock"}], ["harbor", {"time": "overcast", "obj": "split_heart_glass"}]]),
    "ex_return":      (["cafe", {"time": "dawn", "obj": "secret_chat"}], [["cafe", {"time": "love", "obj": "cafe_espresso"}], ["hearth", {"time": "day", "obj": "shield_boundary"}], ["horizon", {"time": "dawn", "obj": "compass_node"}]]),
    "emotional_gap":  (["apartment", {"time": "dusk", "obj": "split_heart_glass"}], [["hearth", {"time": "dawn", "obj": "wedding_rings"}], ["cafe", {"time": "day", "obj": "cafe_espresso"}], ["apartment", {"time": "overcast", "obj": "keycard_lease"}]]),
    "inlaw_boundary": (["hearth", {"time": "dawn", "obj": "wedding_rings"}], [["hearth", {"time": "day", "obj": "shield_boundary"}], ["apartment", {"time": "dusk", "obj": "family_bridge"}], ["boardroom", {"time": "overcast", "obj": "dual_clock"}]]),
    # Study (5)
    "masters":        (["campus", {"time": "day", "obj": "admission_letter"}], [["campus", {"time": "dawn", "obj": "thesis_volume"}], ["office", {"time": "day", "obj": "offer_letter"}], ["studio", {"time": "dusk", "obj": "runway_ledger"}]]),
    "phd_work":       (["campus", {"time": "dawn", "obj": "thesis_volume"}], [["campus", {"time": "dawn", "obj": "thesis_volume"}], ["office", {"time": "day", "obj": "offer_letter"}], ["lab", {"time": "dusk", "obj": "laptop_build"}]]),
    "civil_exam":     (["archive", {"time": "day", "obj": "gavel_subpoena"}], [["archive", {"time": "day", "obj": "admission_letter"}], ["studio", {"time": "dusk", "obj": "dual_clock"}], ["office", {"time": "dawn", "obj": "shield_boundary"}]]),
    "double_major":   (["studio", {"time": "day", "obj": "compass_node"}], [["campus", {"time": "day", "obj": "thesis_volume"}], ["studio", {"time": "dawn", "obj": "laptop_build"}], ["horizon", {"time": "dusk", "obj": "compass_node"}]]),
    "parttime_mba":   (["boardroom", {"time": "dawn", "obj": "term_sheet"}], [["boardroom", {"time": "dawn", "obj": "admission_letter"}], ["ledger", {"time": "day", "obj": "stock_candle"}], ["office", {"time": "dusk", "obj": "stage_mic"}]]),
    # Money (5)
    "buy_rent":       (["apartment", {"time": "dawn", "obj": "mortgage_house"}], [["apartment", {"time": "dawn", "obj": "mortgage_house"}], ["ledger", {"time": "day", "obj": "stock_candle"}], ["viaduct", {"time": "dusk", "obj": "dual_clock"}]]),
    "family_support": (["hearth", {"time": "dusk", "obj": "family_bridge"}], [["ledger", {"time": "day", "obj": "shield_boundary"}], ["hearth", {"time": "dawn", "obj": "family_bridge"}], ["apartment", {"time": "overcast", "obj": "runway_ledger"}]]),
    "freelance_leap": (["studio", {"time": "day", "obj": "laptop_build"}], [["studio", {"time": "dawn", "obj": "laptop_build"}], ["ledger", {"time": "day", "obj": "runway_ledger"}], ["office", {"time": "dusk", "obj": "term_sheet"}]]),
    "debt_payoff":    (["ledger", {"time": "day", "obj": "runway_ledger"}], [["ledger", {"time": "day", "obj": "shield_boundary"}], ["apartment", {"time": "dawn", "obj": "runway_ledger"}], ["boardroom", {"time": "dusk", "obj": "stock_candle"}]]),
    "roommate_solo":  (["apartment", {"time": "day", "obj": "keycard_lease"}], [["apartment", {"time": "dawn", "obj": "keycard_lease"}], ["viaduct", {"time": "day", "obj": "mortgage_house"}], ["cafe", {"time": "dusk", "obj": "handshake_split"}]]),
    # Startup (5)
    "startup":        (["lab", {"time": "night", "obj": "runway_ledger"}], [["lab", {"time": "night", "obj": "laptop_build"}], ["studio", {"time": "dusk", "obj": "dual_clock"}], ["boardroom", {"time": "day", "obj": "term_sheet"}]]),
    "join_early":     (["boardroom", {"time": "day", "obj": "term_sheet"}], [["boardroom", {"time": "day", "obj": "term_sheet"}], ["office", {"time": "dawn", "obj": "offer_letter"}], ["lab", {"time": "dusk", "obj": "laptop_build"}]]),
    "brick_cafe":     (["cafe", {"time": "dawn", "obj": "cafe_espresso"}], [["cafe", {"time": "dawn", "obj": "cafe_espresso"}], ["harbor", {"time": "day", "obj": "runway_ledger"}], ["studio", {"time": "dusk", "obj": "compass_node"}]]),
    "cofounder_split":(["boardroom", {"time": "overcast", "obj": "handshake_split"}], [["boardroom", {"time": "day", "obj": "term_sheet"}], ["cafe", {"time": "dusk", "obj": "shield_boundary"}], ["senate", {"time": "overcast", "obj": "handshake_split"}]]),
    "bootstrap_vc":   (["ledger", {"time": "dawn", "obj": "stock_candle"}], [["boardroom", {"time": "day", "obj": "stock_candle"}], ["lab", {"time": "dawn", "obj": "shield_boundary"}], ["ledger", {"time": "dusk", "obj": "term_sheet"}]]),
    # Life (5)
    "gap_reset":      (["horizon", {"time": "dawn", "obj": "compass_node"}], [["horizon", {"time": "dawn", "obj": "backpack_nomad"}], ["office", {"time": "day", "obj": "offer_letter"}], ["cafe", {"time": "dusk", "obj": "dual_clock"}]]),
    "aging_parents":  (["hearth", {"time": "dusk", "obj": "family_bridge"}], [["hearth", {"time": "dawn", "obj": "family_bridge"}], ["harbor", {"time": "day", "obj": "boarding_pass"}], ["apartment", {"time": "dusk", "obj": "mortgage_house"}]]),
    "late_bloom":     (["campus", {"time": "dawn", "obj": "stage_mic"}], [["campus", {"time": "dawn", "obj": "admission_letter"}], ["studio", {"time": "day", "obj": "laptop_build"}], ["office", {"time": "dusk", "obj": "compass_node"}]]),
    "childfree_kids": (["hearth", {"time": "dawn", "obj": "baby_crib"}], [["hearth", {"time": "love", "obj": "baby_crib"}], ["ledger", {"time": "day", "obj": "dual_clock"}], ["horizon", {"time": "dawn", "obj": "compass_node"}]]),
    "digital_nomad":  (["terminal", {"time": "dawn", "obj": "backpack_nomad"}], [["terminal", {"time": "dawn", "obj": "backpack_nomad"}], ["harbor", {"time": "day", "obj": "keycard_lease"}], ["hearth", {"time": "dusk", "obj": "boarding_pass"}]]),
}

def process_spotlight(spec):
    cid = spec["id"]
    en_path = DATA / "en" / f"{cid}.json"
    if en_path.exists() and json.loads(en_path.read_text(encoding="utf-8")).get("v10_spotlight") and all((DATA / l / f"{cid}.json").exists() for l in ("zh", "vi")):
        print(f"SKIP spotlight {cid}", flush=True)
        return
    t0 = time.time()
    zh_posts = zhihu_search(spec["query"])
    print(f"zhihu {cid}: {len(zh_posts)} posts", flush=True)
    case_en = author_spotlight_en(spec, zh_posts)
    en_path.write_text(json.dumps(case_en, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    for lang in ("zh", "vi"):
        tr = translate_case(case_en, lang)
        (DATA / lang / f"{cid}.json").write_text(json.dumps(tr, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"DONE spotlight {cid} (EN/ZH/VI) in {time.time()-t0:.1f}s", flush=True)

def deduplicate_all_art_and_catalogs():
    for lang in ("en", "zh", "vi"):
        cat_path = DATA / lang / "catalog.json"
        existing = json.loads(cat_path.read_text(encoding="utf-8")) if cat_path.exists() else []
        by_id = {x["id"]: x for x in existing}
        # Apply distinct cover + distinct 3-road anims to EVERY scenario JSON in this language
        for cid, (cover_anim, road_anims) in DISTINCT_ART.items():
            fp = DATA / lang / f"{cid}.json"
            if not fp.exists():
                continue
            k = json.loads(fp.read_text(encoding="utf-8"))
            k["anim"] = cover_anim
            for pi, p in enumerate(k.get("paths") or []):
                if pi < len(road_anims):
                    p["anim"] = road_anims[pi]
            fp.write_text(json.dumps(k, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
            by_id[cid] = {
                "id": cid, "cat": k.get("cat", by_id.get(cid, {}).get("cat", "career")),
                "category": CAT_LABELS[k.get("cat", by_id.get(cid, {}).get("cat", "career"))][lang],
                "order": k.get("order", by_id.get(cid, {}).get("order", 99)),
                "featured": bool(k.get("featured")),
                "title": k["title"], "blurb": k["blurb"], "minutes": k.get("minutes", 6),
                "nodes": len(k.get("events", {})), "anim": cover_anim, "duo": bool(k.get("duo")),
            }
        # Sort: featured spotlights first (1..3), then existing scenarios cleanly
        ordered = sorted(by_id.values(), key=lambda x: (0 if x.get("featured") else 1, x.get("order", 99), x["id"]))
        cat_path.write_text(json.dumps(ordered, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"updated {lang}/catalog.json ({len(ordered)} scenarios, {sum(1 for x in ordered if x.get('featured'))} featured)", flush=True)

def main():
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
        futs = [ex.submit(process_spotlight, sp) for sp in SPOTLIGHTS]
        for f in futs:
            f.result()
    deduplicate_all_art_and_catalogs()
    print("ALL 3 SPOTLIGHTS AUTHORED & 33 SCENARIOS ART-DEDUPLICATED!")

if __name__ == "__main__":
    main()
