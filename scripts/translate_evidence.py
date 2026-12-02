"""One-off: translate the demo evidence dataset into zh and vi (stored, so runtime needs no LLM for it).

Usage: python scripts/translate_evidence.py
Writes data/evidence_demo.i18n.json. Review the output before relying on it.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv  # noqa: E402

load_dotenv(ROOT / ".env")
from whatif import llm  # noqa: E402

raw = json.loads((ROOT / "data" / "evidence_demo.json").read_text(encoding="utf-8"))
LANGS = {"zh": "Simplified Chinese (简体中文)", "vi": "Vietnamese (Tiếng Việt)"}
out = {}
for code, name in LANGS.items():
    out[code] = {}
    items = raw["items"]
    for i in range(0, len(items), 8):
        batch = [{"source_id": it["source_id"], "title": it["title"], "summary": it["summary"], "claims": it["claims"]}
                 for it in items[i:i + 8]]
        system = f"You are a careful translator. Translate into {name}. Keep meaning exact, natural tone, no additions. Reply with one JSON object only."
        user = ("Translate title, summary and every claim of each item. Keep source_id unchanged and keep the same number of claims.\n"
                'Return {"items":[{"source_id":"...","title":"...","summary":"...","claims":["..."]}]}\n\n'
                + json.dumps(batch, ensure_ascii=False))
        res = llm.chat_json(system, user, max_tokens=6000, temperature=0.2)
        for it in res["items"]:
            src = next(x for x in items if x["source_id"] == it["source_id"])
            assert len(it["claims"]) == len(src["claims"]), it["source_id"]
            out[code][it["source_id"]] = {"title": it["title"], "summary": it["summary"], "claims": it["claims"]}
    missing = {x["source_id"] for x in items} - set(out[code])
    assert not missing, (code, missing)
    print(code, len(out[code]), "items")
(ROOT / "data" / "evidence_demo.i18n.json").write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
