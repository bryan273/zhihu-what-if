// Validates authored cases: graph integrity, evidence ids, reachability, random walks always end.
// usage: node scripts/check_cases.js [lang]
const fs = require("fs");
const path = require("path");
const E = require("../static/engine.js");
const lang = process.argv[2] || "en";
const dir = path.join(__dirname, "..", "static", "data", lang);
let bad = 0;
const fail = (m) => { bad++; console.log("FAIL", m); };

for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json") && x !== "index.json")) {
  const k = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const e of E.validateCase(k)) fail(`${k.id}: ${e}`);
  const evIds = new Set(k.evidence.map((x) => x.id));
  const words = (s) => s.trim().split(/\s+/).length;
  // reachability: every event reachable from some path start (or stress)
  const seen = new Set();
  const visit = (id) => {
    if (!id || id === "@end" || id === "@return" || seen.has(id)) return;
    seen.add(id);
    const ev = k.events[id];
    for (const c of ev.choices) for (const t of Array.isArray(c.next) ? c.next.map((r) => r.next) : [c.next]) visit(t);
    for (const v of ev.variants || []) { /* variants only override text/choices */ }
  };
  for (const p of k.paths) visit(p.start_event);
  for (const s of k.stress || []) visit(s.event);
  for (const id of Object.keys(k.events)) if (!seen.has(id)) fail(`${k.id}: unreachable event ${id}`);
  for (const [id, ev] of Object.entries(k.events)) {
    for (const x of (ev.why && ev.why.evidence) || []) if (!evIds.has(x)) fail(`${k.id}/${id}: unknown evidence ${x}`);
    const n = words(ev.narrative.replace(/\{\w+\}/g, "x"));
    if (lang === "en" && (n < 40 || n > 120)) fail(`${k.id}/${id}: narrative ${n} words`);
    if (!ev.scene || !ev.scene.caption) fail(`${k.id}/${id}: scene caption missing`);
  }
  // random walks, with and without stress, with varied profiles
  const profs = [{}, { language: ["none"], constraints: ["visa_uncertain", "dependents"], savings: "low", risk: "low" }];
  const endings = new Set();
  for (let i = 0; i < 600; i++) {
    const p = k.paths[i % k.paths.length];
    let r = E.startRun(k, p.id, profs[i % 2], { stress: i % 3 === 0 });
    let steps = 0;
    while (r.status === "active") {
      const ch = E.visibleChoices(k, r);
      if (!ch.length) { fail(`${k.id}: no visible choices at ${r.eventId}`); break; }
      r = E.choose(k, r, ch[Math.floor(Math.random() * ch.length)].id);
      if (++steps > 30) { fail(`${k.id}: loop >30 steps`); break; }
    }
    if (r.endingId) endings.add(r.endingId);
    for (const v of Object.values(r.vars)) if (v < 0 || v > 100) fail(`${k.id}: var out of range`);
    // branch replay works
    if (r.history.length > 1 && i % 50 === 0) {
      const b = E.branchFrom(k, r, 1);
      if (b.history.length !== 1) fail(`${k.id}: branch length`);
    }
  }
  for (const e of k.endings) if (!endings.has(e.id)) console.log(`note ${k.id}: ending ${e.id} not hit in 600 walks`);
  console.log(`${k.id}: ${Object.keys(k.events).length} events, ${endings.size}/${k.endings.length} endings hit`);
}
process.exit(bad ? 1 : 0);
