"""Translate the authored case JSON (static/data/en) into zh and vi. Structure, ids, conditions and numbers are copied
unchanged; only reader-facing strings are sent to the LLM, in batches, with placeholder and count checks.

Usage: python scripts/translate_cases.py [zh|vi ...]      (default: both)
Review the output: it is machine translation of illustrative scenarios.
"""
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from dotenv import load_dotenv  # noqa: E402

load_dotenv(ROOT / ".env")
from whatif import llm  # noqa: E402

LANGS = {"zh": "Simplified Chinese (简体中文)", "vi": "Vietnamese (Tiếng Việt)"}
STR_KEYS = {"title", "question", "blurb", "category", "label", "why", "text", "hint", "summary", "narrative", "prompt", "chapter",
            "caption", "tradeoff", "source_title", "excerpt", "claim", "context", "limitations"}
LIST_KEYS = {"best", "costs", "assumptions", "uncertain"}
STYLE = {
    "zh": "Natural, calm, plain Mandarin for young adults. Second person 你. No em dashes.",
    "vi": "Natural, calm, plain Vietnamese for young adults. Second person 'bạn'. No em dashes.",
}


def collect(node, path, out):
    """Collect (path, string) for every translatable leaf."""
    if isinstance(node, dict):
        for k, v in node.items():
            if k == "if":
                continue
            if isinstance(v, str) and k in STR_KEYS:
                out.append((path + [k], v))
            elif isinstance(v, list) and k in LIST_KEYS:
                for i, s in enumerate(v):
                    if isinstance(s, str):
                        out.append((path + [k, i], s))
            elif k == "options" and isinstance(v, list):
                for i, o in enumerate(v):
                    if isinstance(o, list) and len(o) == 2 and isinstance(o[1], str):
                        out.append((path + [k, i, 1], o[1]))
            elif isinstance(v, (dict, list)):
                collect(v, path + [k], out)
    elif isinstance(node, list):
        for i, v in enumerate(node):
            if isinstance(v, (dict, list)):
                collect(v, path + [i], out)


def put(root, path, val):
    for p in path[:-1]:
        root = root[p]
    root[path[-1]] = val


def translate_batch(lang, strings):
    system = (f"You translate UI and story text for a decision-simulation app into {LANGS[lang]}. {STYLE[lang]} "
              "Keep meaning exact, keep placeholders like {home} and {dest} unchanged, keep proper nouns, keep a neutral, "
              "non-promotional tone. Do not add or remove information. Reply with one JSON object only.")
    user = ('Translate each string. Return {"t":[...]} with exactly the same number of items in the same order.\n\n'
            + json.dumps(strings, ensure_ascii=False))
    for _ in range(3):
        res = llm.chat_json(system, user, max_tokens=7000, temperature=0.2)
        t = res.get("t")
        if isinstance(t, list) and len(t) == len(strings) and all(isinstance(x, str) for x in t) and all(
                ("{home}" in a) == ("{home}" in b) and ("{dest}" in a) == ("{dest}" in b) for a, b in zip(strings, t)):
            return t
    raise RuntimeError("translation batch kept failing the checks")


def main(langs):
    for lang in langs:
        outdir = ROOT / "static" / "data" / lang
        outdir.mkdir(parents=True, exist_ok=True)
        for f in sorted((ROOT / "static" / "data" / "en").glob("*.json")):
            case = json.loads(f.read_text(encoding="utf-8"))
            leaves: list = []
            collect(case, [], leaves)
            uniq = list(dict.fromkeys(s for _, s in leaves))
            batches = [uniq[i:i + 30] for i in range(0, len(uniq), 30)]
            with ThreadPoolExecutor(4) as ex:
                results = list(ex.map(lambda b: translate_batch(lang, b), batches))
            mapping = {}
            for b, r in zip(batches, results):
                mapping.update(dict(zip(b, r)))
            for path, s in leaves:
                put(case, path, mapping[s])
            (outdir / f.name).write_text(json.dumps(case, ensure_ascii=False, indent=1), encoding="utf-8")
            print(lang, f.name, len(uniq), "strings", flush=True)


if __name__ == "__main__":
    main(sys.argv[1:] or list(LANGS))
