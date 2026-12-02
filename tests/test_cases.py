"""Authored cases: graph integrity (via the JS engine, the same code the browser runs) and translation parity."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "static" / "data"
CASES = ["career", "startup", "masters"]


def _case(lang, cid):
    return json.loads((DATA / lang / f"{cid}.json").read_text(encoding="utf-8"))


@pytest.mark.skipif(shutil.which("node") is None, reason="node not installed")
def test_engine_graph_walks():
    r = subprocess.run(["node", str(ROOT / "scripts" / "check_cases.js"), "en"], capture_output=True, text=True, timeout=120)
    assert r.returncode == 0, r.stdout + r.stderr
    for cid in CASES:
        assert f"{cid}:" in r.stdout


def test_cases_have_required_shape():
    for cid in CASES:
        k = _case("en", cid)
        assert 4 <= len(k["indicators"]) <= 6
        assert len(k["paths"]) == 3
        assert len(k["endings"]) >= 5
        assert k["endings"][-1]["if"] == {}              # a default ending always exists
        for e in k["evidence"]:
            assert e["provenance"] in {"zhihu_official_api", "curated_zhihu", "external", "illustrative_demo"}
            assert e["limitations"]
            if e["provenance"] == "illustrative_demo":
                assert e["source_url"] is None            # fiction never carries a URL
        text = json.dumps(k, ensure_ascii=False).lower()
        assert "probability of success" not in text.replace("not a probability of success", "")
        for banned in ("recommended", "best choice", "% of people"):
            assert banned not in text


@pytest.mark.parametrize("lang", ["zh", "vi"])
def test_translations_keep_structure(lang):
    if not (DATA / lang / "career.json").exists():
        pytest.skip("translation not generated yet")
    for cid in CASES:
        en, tr = _case("en", cid), _case(lang, cid)
        assert set(en["events"]) == set(tr["events"])
        for eid, ev in en["events"].items():
            assert [c["id"] for c in ev["choices"]] == [c["id"] for c in tr["events"][eid]["choices"]]
            assert [c.get("next") for c in ev["choices"]] == [c.get("next") for c in tr["events"][eid]["choices"]]
            assert [c.get("deltas") for c in ev["choices"]] == [c.get("deltas") for c in tr["events"][eid]["choices"]]
            assert ev["why"]["evidence"] == tr["events"][eid]["why"]["evidence"]
        assert [e["id"] for e in en["evidence"]] == [e["id"] for e in tr["evidence"]]
        assert [e["if"] for e in en["endings"]] == [e["if"] for e in tr["endings"]]
        assert "{home}" in json.dumps(tr, ensure_ascii=False) or cid != "career"
