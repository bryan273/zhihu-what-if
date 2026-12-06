"""End-to-end API flow with a fake LLM (no network, no cost)."""
import copy
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from whatif import llm  # noqa: E402


def _event(stage, n_choices=3):
    return {
        "event_id": "x", "stage": stage, "title": f"Event {stage}", "narrative": "You face something.",
        "provenance": "evidence_based", "evidence_ids": ["demo_cn_02", "NOT_A_SOURCE"],
        "assumptions": ["assumed"],
        "choices": [{"id": f"zz{i}", "label": f"Choice {i}", "description": "d"} for i in range(n_choices)],
    }


def _scenarios(n=3):
    return {"scenarios": [{
        "scenario_id": "weird", "title": f"Path {i}", "summary": "s", "initial_decision": "d",
        "starting_conditions": ["c"],
        "timeline": [{"when": "M1", "what": "a"}, {"when": "M2", "what": "b"}, {"when": "M3", "what": "c"}],
        "key_events": ["e"], "challenges": ["c"], "opportunities": ["o"], "risks": ["r"],
        "decision_points": ["p"], "evidence_ids": ["demo_cn_01", "FAKE_ID"],
        "assumptions": ["a1", "a2"]} for i in range(n)]}


class Fake:
    def __init__(self):
        self.calls = []
        self.eval_verdict = "pass"
        self.scenario_count = 3

    def __call__(self, system, user, **kw):
        self.calls.append(system[:40])
        if "Decision Analyst" in system:
            return {"decision_statement": "Stay or go?", "topic_hint": "stay_in_china",
                    "options": [{"id": "a", "label": "Stay"}, {"id": "b", "label": "Go"}],
                    "uncertainties": ["visa"], "dimensions": ["money", "growth"],
                    "questions": [{"id": "x", "question": "Savings?", "type": "choice", "options": ["low", "high"]},
                                  {"id": "y", "question": "Language?", "type": "choice", "options": ["only-one"]}]}
        if "Knowledge Researcher" in system:
            return {"relevant_ids": ["demo_cn_01", "demo_cn_02", "BOGUS"],
                    "perspectives": [{"stance": "negative", "claim": "permit is hard", "kind": "experience",
                                      "source_ids": ["demo_cn_02"]},
                                     {"stance": "positive", "claim": "invented", "kind": "opinion",
                                      "source_ids": ["BOGUS"]}],
                    "key_risks": ["permit"], "key_opportunities": ["network"], "contradictions": [], "gaps": ["g"]}
        if "Scenario Architect" in system:
            return _scenarios(self.scenario_count)
        if "Critical Evaluator" in system:
            return {"verdict": self.eval_verdict, "issues": ["too generic"] if self.eval_verdict == "fail" else []}
        if "Simulation Engine" in system:
            stage = int(__import__("re").search(r"stage (\d+)\)", user).group(1)) if "Current event (stage" in user else 0
            if stage == 0:
                return _event(1)
            last = stage >= 4
            return {"consequence": {"text": "Result", "causal_link": "because", "provenance": "evidence_based",
                                    "evidence_ids": []},
                    "state_update": {"world_state": [f"after {stage}"], "open_risks": ["r"]},
                    "next_event": None if last else _event(stage + 1),
                    "ending_summary": "The end." if last else ""}
        if "Decision Strategist" in system:
            return {"comparison": [{"dimension": "Money", "cells": {"scenario_a": "x", "scenario_b": "y", "ghost": "z"}}],
                    "blueprint": {"decision_summary": "sum", "paths_summary": ["p"], "critical_risks": ["r"],
                                  "key_assumptions": ["a"], "information_gaps": ["g"], "experiments": ["e"],
                                  "action_plan": [{"horizon": "7_days", "actions": ["do"]}], "checkpoint": "c",
                                  "irreversible_points": [], "disclaimer": ""}}
        raise AssertionError("unknown agent: " + system[:60])


@pytest.fixture()
def fake(monkeypatch):
    f = Fake()
    monkeypatch.setattr(llm, "chat_json", f)
    return f


@pytest.fixture()
def client(monkeypatch):
    import app as appmod
    monkeypatch.setattr(appmod, "PER_IP_HOURLY", 10_000)
    appmod.app.config["TESTING"] = True
    appmod._HITS.clear()
    return appmod.app.test_client()


def post(c, path, body, code=200):
    r = c.post(path, json=body)
    assert r.status_code == code, (path, r.status_code, r.get_json())
    return r.get_json()


def run_to_scenarios(c):
    d = post(c, "/api/analyze", {"question": "Stay in China?", "category": "career", "lang": "en"})["decision"]
    ans = {"q1": "low", "q2": "Chinese B1"}
    ev = post(c, "/api/research", {"decision": d, "answers": ans, "lang": "en"})["evidence"]
    sc = post(c, "/api/scenarios", {"decision": d, "answers": ans, "evidence": ev, "lang": "en"})
    return d, ans, ev, sc


def test_health(client):
    j = client.get("/api/health").get_json()
    assert j["ok"] and j["demo_data"] is True


def test_analyze_normalises(fake, client):
    d = post(client, "/api/analyze", {"question": "Stay in China?", "category": "career"})["decision"]
    assert [q["id"] for q in d["questions"]] == ["q1", "q2"]
    assert d["questions"][1]["type"] == "text"      # one option only -> downgraded to text
    assert [o["id"] for o in d["options"]] == ["opt_1", "opt_2"]


def test_research_drops_invalid_sources(fake, client):
    d = post(client, "/api/analyze", {"question": "q"})["decision"]
    ev = post(client, "/api/research", {"decision": d, "answers": {}})["evidence"]
    ids = {i["source_id"] for i in ev["items"]}
    assert ids == {"demo_cn_01", "demo_cn_02"}
    assert len(ev["perspectives"]) == 1            # the one citing BOGUS is dropped
    assert ev["is_demo_data"] is True and ev["items"][0]["url"] is None


def test_research_no_topic_means_no_evidence(fake, client, monkeypatch):
    d = post(client, "/api/analyze", {"question": "q"})["decision"]
    d["topic_hint"] = "other"
    ev = post(client, "/api/research", {"decision": d, "answers": {}})["evidence"]
    assert ev["items"] == [] and ev["note"] == "NO_EVIDENCE" and ev["gaps"]


def test_scenarios_sanitised(fake, client):
    _, _, _, sc = run_to_scenarios(client)
    assert [s["scenario_id"] for s in sc["scenarios"]] == ["scenario_a", "scenario_b", "scenario_c"]
    assert all(s["evidence_ids"] == ["demo_cn_01"] for s in sc["scenarios"])  # FAKE_ID removed
    assert sc["evaluation"]["verdict"] == "pass"


def test_scenarios_regenerated_when_evaluator_fails(fake, client):
    fake.eval_verdict = "fail"
    _, _, _, sc = run_to_scenarios(client)
    assert sc["evaluation"]["verdict"] == "fail" and sc["evaluation"]["issues"]
    assert sum(1 for c in fake.calls if c.startswith("You are the Scenario Architect")) == 2


def test_scenarios_wrong_count_is_an_error(fake, client):
    fake.scenario_count = 2
    d = post(client, "/api/analyze", {"question": "q"})["decision"]
    ev = post(client, "/api/research", {"decision": d, "answers": {}})["evidence"]
    post(client, "/api/scenarios", {"decision": d, "answers": {}, "evidence": ev}, code=502)


def test_full_simulation_and_blueprint(fake, client):
    d, ans, ev, sc = run_to_scenarios(client)
    scen = sc["scenarios"][0]
    base = {"decision": d, "answers": ans, "evidence": ev, "scenario": scen, "lang": "en"}
    s = post(client, "/api/sim/start", base)
    state, event = s["state"], s["event"]
    assert event["event_id"] == "scenario_a_e1" and [c["id"] for c in event["choices"]] == ["c1", "c2", "c3"]
    assert event["evidence_ids"] == ["demo_cn_02"] and event["provenance"] == "evidence_based"

    for stage in range(1, 5):
        r = post(client, "/api/sim/choice", {**base, "state": state, "event": event, "choice_id": "c2"})
        state = r["state"]
        assert len(state["history"]) == stage
        assert r["step"]["consequence"]["provenance"] == "hypothetical"  # evidence_based without ids is demoted
        if stage < 4:
            assert state["stage"] == stage + 1 and r["step"]["next_event"]["stage"] == stage + 1
            event = r["step"]["next_event"]
        else:
            assert state["status"] == "finished" and r["step"]["next_event"] is None and r["step"]["ending_summary"]

    bp = post(client, "/api/blueprint", {"decision": d, "answers": ans, "evidence": ev,
                                         "scenarios": sc["scenarios"], "simulations": [state], "lang": "vi"})
    assert set(bp["comparison"][0]["cells"]) == {"scenario_a", "scenario_b"}  # 'ghost' removed
    assert "Đây" in bp["blueprint"]["disclaimer"]                           # default disclaimer in the chosen language


def test_choice_guards(fake, client):
    d, ans, ev, sc = run_to_scenarios(client)
    scen = sc["scenarios"][0]
    base = {"decision": d, "answers": ans, "evidence": ev, "scenario": scen}
    s = post(client, "/api/sim/start", base)
    st, evn = s["state"], s["event"]
    post(client, "/api/sim/choice", {**base, "state": st, "event": evn, "choice_id": "nope"}, code=409)
    r = post(client, "/api/sim/choice", {**base, "state": st, "event": evn, "choice_id": "c1"})
    # replaying the old event against the new state = duplicate / stale submission
    post(client, "/api/sim/choice", {**base, "state": r["state"], "event": evn, "choice_id": "c1"}, code=409)
    # state of another scenario
    other = copy.deepcopy(r["state"]); other["scenario_id"] = "scenario_b"
    post(client, "/api/sim/choice", {**base, "state": other, "event": r["step"]["next_event"], "choice_id": "c1"}, code=409)


def test_input_validation(client):
    post(client, "/api/analyze", {"question": ""}, code=400)
    post(client, "/api/analyze", {}, code=400)
    post(client, "/api/analyze", {"question": "x" * 1001}, code=400)
    post(client, "/api/scenarios", {"decision": {}}, code=400)


def test_llm_failure_is_a_clean_502(client, monkeypatch):
    def boom(*a, **k):
        raise llm.LLMError("down")
    monkeypatch.setattr(llm, "chat_json", boom)
    j = post(client, "/api/analyze", {"question": "q"}, code=502)
    assert j["error"]["code"] == "llm_unavailable"


def test_rate_limit(client, monkeypatch):
    import app as appmod
    monkeypatch.setattr(appmod, "PER_IP_HOURLY", 2)
    appmod._HITS.clear()
    for _ in range(2):
        client.post("/api/analyze", json={})
    assert client.post("/api/analyze", json={}).status_code == 429


def test_parse_json_tolerates_fences():
    assert llm.parse_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert llm.parse_json('Sure! {"a": 1} hope that helps') == {"a": 1}
    with pytest.raises(llm.LLMError):
        llm.parse_json("no json here")


def test_demo_provider_serves_translations():
    from whatif.providers import DemoProvider
    p = DemoProvider()
    en = {i.source_id: i for i in p.search("stay_in_china", "en")}
    for lang in ("zh", "vi"):
        tr = {i.source_id: i for i in p.search("stay_in_china", lang)}
        assert tr.keys() == en.keys() and len(tr) == 10
        assert all(tr[k].title != en[k].title and len(tr[k].claims) == len(en[k].claims) for k in en)
    assert p.search("nonexistent", "en") == []


class _Resp:
    def __init__(self, status, body):
        self.status_code, self._b = status, body

    def json(self):
        return self._b


class _Http:
    def __init__(self, status=200, body=None):
        self.calls, self.status = [], status
        self.body = body if body is not None else {"Code": 0, "Data": {"Items": [
            {"ContentID": "1", "Title": "t1", "ContentText": "answer one", "Url": "https://www.zhihu.com/answer/1?utm_source=x",
             "VoteUpCount": 5, "AuthorName": "a", "AuthorityLevel": "2"},
            {"ContentID": "2", "Title": "t2", "ContentText": "answer two", "Url": "https://zhuanlan.zhihu.com/p/2?utm_source=x",
             "VoteUpCount": 50, "AuthorName": "b"},
            {"ContentID": "", "Title": "bad", "ContentText": "no id"}]}}

    def get(self, url, params=None, headers=None, timeout=None):
        self.calls.append((url, params, headers))
        return _Resp(self.status, self.body)


def test_zhihu_provider_maps_caches_and_cleans():
    from whatif.providers import ZhihuProvider
    h = _Http()
    p = ZhihuProvider("SECRET", http=h)
    items = p.search("x", "en", ["q1", "q2"])
    assert [i.source_id for i in items] == ["zh_2", "zh_1"]          # de-duplicated, most upvoted first
    assert items[0].url == "https://zhuanlan.zhihu.com/p/2" and items[0].is_demo is False and items[0].platform == "zhihu"
    assert h.calls[0][2]["Authorization"] == "Bearer SECRET" and "X-Request-Timestamp" in h.calls[0][2]
    n = len(h.calls)
    p.search("x", "en", ["q1"])
    assert len(h.calls) == n                                          # served from cache


def test_zhihu_provider_errors_are_provider_errors():
    from whatif.providers import ProviderError, ZhihuProvider
    for h in (_Http(status=500), _Http(body={"Code": 30001, "Message": "rate"})):
        with pytest.raises(ProviderError):
            ZhihuProvider("S", http=h).search("x", "en", ["q"])
    with pytest.raises(ProviderError):
        ZhihuProvider("S", daily_budget=0, http=_Http()).search("x", "en", ["q"])


def test_research_falls_back_to_labelled_demo_when_zhihu_fails(fake, client, monkeypatch):
    from whatif import providers
    monkeypatch.setattr(providers, "_ZH", providers.ZhihuProvider("S", http=_Http(status=503)))
    monkeypatch.setenv("ZHIHU_ACCESS_SECRET", "S")
    d = post(client, "/api/analyze", {"question": "q"})["decision"]
    d["topic_hint"] = "stay_in_china"
    ev = post(client, "/api/research", {"decision": d, "answers": {}})["evidence"]
    assert ev["is_demo_data"] is True and ev["note"] == "ZHIHU_UNAVAILABLE" and ev["items"]


def test_nine_languages_accepted_by_backend(fake, client):
    from whatif import agents
    import app as appmod
    expected = ("en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de")
    assert set(expected).issubset(set(agents.LANG_NAME.keys()))
    for code in expected:
        assert appmod._Req(lang=code).norm_lang() == code
        assert appmod._Req(lang=f"{code}-XX").norm_lang() == code
    assert appmod._Req(lang="in-ID").norm_lang() == "id"
    assert appmod._Req(lang="zz").norm_lang() == "en"
    for code in ("id", "ja", "ko", "es", "fr", "de"):
        d = post(client, "/api/analyze", {"question": "Switch jobs?", "category": "career", "lang": code})["decision"]
        assert d["decision_statement"]
        assert any(agents.LANG_NAME[code] in call or "Decision Analyst" in call for call in fake.calls)

