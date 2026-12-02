"""Live end-to-end run against a running server. Usage: python scripts/live_e2e.py [base_url] [lang]"""
import json, sys, time
import requests

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5055"
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
S = requests.Session(); S.trust_env = False


def post(path, body):
    t = time.time()
    r = S.post(BASE + path, json={**body, "lang": LANG}, timeout=180)
    dt = time.time() - t
    if r.status_code != 200:
        print("FAIL", path, r.status_code, r.text[:300]); sys.exit(1)
    print(f"{path:18s} {dt:5.1f}s")
    return r.json()


d = post("/api/analyze", {"question": "Should I stay in China after graduation or return to Vietnam?", "category": "career"})["decision"]
print(" topic:", d["topic_hint"], "| options:", [o["label"] for o in d["options"]], "| questions:", len(d["questions"]))
ans = {q["id"]: (q["options"][0] if q["type"] == "choice" and q["options"] else "Vietnamese master's student in Shenzhen, limited savings, medium risk, goal long-term career growth") for q in d["questions"]}
ev = post("/api/research", {"decision": d, "answers": ans})["evidence"]
print(" evidence items:", len(ev["items"]), "perspectives:", len(ev["perspectives"]), "demo:", ev["is_demo_data"])
sc = post("/api/scenarios", {"decision": d, "answers": ans, "evidence": ev})
print(" scenarios:", [s["title"] for s in sc["scenarios"]], "| eval:", sc["evaluation"])
scen = sc["scenarios"][0]
base = {"decision": d, "answers": ans, "evidence": ev, "scenario": scen}
s = post("/api/sim/start", base); state, event = s["state"], s["event"]
print(" E1:", event["title"], "|", event["provenance"], event["evidence_ids"])
for k in range(4):
    pick = event["choices"][k % len(event["choices"])]
    r = post("/api/sim/choice", {**base, "state": state, "event": event, "choice_id": pick["id"]})
    state = r["state"]; st = r["step"]
    print(f"  chose '{pick['label']}' -> {st['consequence']['text'][:110]}")
    if st["next_event"]:
        event = st["next_event"]; print("  next:", event["title"])
    else:
        print("  ending:", st["ending_summary"][:150])
bp = post("/api/blueprint", {"decision": d, "answers": ans, "evidence": ev, "scenarios": sc["scenarios"], "simulations": [state]})
print(" comparison rows:", len(bp["comparison"]), "| experiments:", len(bp["blueprint"]["experiments"]), "| plan:", [p["horizon"] for p in bp["blueprint"]["action_plan"]])
json.dump({"decision": d, "evidence": ev, "scenarios": sc, "state": state, "blueprint": bp}, open(f"scripts/last_run_{LANG}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("OK")
