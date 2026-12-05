"""Authored cases: graph integrity (via the JS engine, the same code the browser runs) and translation parity."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
FLAGSHIP_CASES = ["career", "startup", "masters"]


def _all_cases(lang="en"):
    cat = DATA / lang / "catalog.json"
    if cat.exists():
        return [x["id"] for x in json.loads(cat.read_text(encoding="utf-8"))]
    return FLAGSHIP_CASES


def _case(lang, cid):
    return json.loads((DATA / lang / f"{cid}.json").read_text(encoding="utf-8"))


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
@pytest.mark.parametrize("lang", ["en", "zh", "vi"])
def test_engine_graph_walks(lang):
    if not (DATA / lang / "career.json").exists():
        pytest.skip(f"{lang} not generated yet")
    r = subprocess.run(["node", str(ROOT / "scripts" / "check_cases.js"), lang], capture_output=True, text=True, timeout=180)
    assert r.returncode == 0, r.stdout + r.stderr
    for cid in _all_cases(lang):
        assert f"{cid}:" in r.stdout


def test_cases_have_required_shape():
    cases = _all_cases("en")
    assert len(cases) >= 30, f"expected >= 30 built-in scenarios, got {len(cases)}"
    for cid in cases:
        k = _case("en", cid)
        assert 4 <= len(k["indicators"]) <= 6
        assert 3 <= len(k["paths"]) <= 4
        min_endings = 8 if cid in FLAGSHIP_CASES else 5
        assert len(k["endings"]) >= min_endings
        assert k["endings"][-1]["if"] == {}  # default fallback ending always exists
        for e in k["evidence"]:
            assert e["limitations"]
            assert e["provenance"] == "zhihu_official_api"  # every card is a real Zhihu post
            assert e["source_url"].startswith("https://") and "zhihu.com/" in e["source_url"]
            assert e["excerpt"] and e["source_title"]
        authored = json.dumps({x: k.get(x) for x in ("title", "question", "blurb", "paths", "events", "endings", "indicators", "profile")}, ensure_ascii=False)
        assert "\u2014" not in authored
        text = json.dumps(k, ensure_ascii=False)
        low = text.lower()
        assert "probability of success" not in low.replace("not a probability of success", "")
        for banned in ("recommended", "best choice", "% of people"):
            assert banned not in low


@pytest.mark.parametrize("lang", ["zh", "vi"])
def test_translations_keep_structure(lang):
    if not (DATA / lang / "career.json").exists():
        pytest.skip("translation not generated yet")
    en_cases = _all_cases("en")
    assert _all_cases(lang) == en_cases
    for cid in en_cases:
        en, tr = _case("en", cid), _case(lang, cid)
        assert [e["source_url"] for e in en["evidence"]] == [e["source_url"] for e in tr["evidence"]]
        assert set(en["events"]) == set(tr["events"])
        for eid, ev in en["events"].items():
            tev = tr["events"][eid]
            assert [c["id"] for c in ev["choices"]] == [c["id"] for c in tev["choices"]]
            assert [c.get("deltas") for c in ev["choices"]] == [c.get("deltas") for c in tev["choices"]]
            assert ev["why"]["evidence"] == tev["why"]["evidence"]
            for ec, tc in zip(ev["choices"], tev["choices"]):
                e_outs = ec.get("outcomes") or []
                t_outs = tc.get("outcomes") or []
                assert [o["id"] for o in e_outs] == [o["id"] for o in t_outs]
                assert [o.get("next") for o in e_outs] == [o.get("next") for o in t_outs]
                assert [o.get("baseWeight") for o in e_outs] == [o.get("baseWeight") for o in t_outs]
        assert [e["id"] for e in en["evidence"]] == [e["id"] for e in tr["evidence"]]
        assert [e["if"] for e in en["endings"]] == [e["if"] for e in tr["endings"]]
        assert "{home}" in json.dumps(tr, ensure_ascii=False) or cid != "career"
        authored_tr = json.dumps({x: tr.get(x) for x in ("title", "question", "blurb", "paths", "events", "endings", "indicators", "profile")}, ensure_ascii=False)
        assert "\u2014" not in authored_tr
