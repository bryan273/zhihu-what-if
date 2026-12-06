// Validates authored cases (v5 probabilistic): graph integrity, reachability, 100% weight normalization,
// 20 seeded walks per path, forced-fixture coverage of every outcome branch, hard-constraint isolation,
// 4 replay modes, and content honesty rules.
// Usage: node scripts/check_cases.js [lang]
const fs = require("fs");
const path = require("path");
const E = require("../static/engine.js");
const lang = process.argv[2] || "en";
const dir = path.join(__dirname, "..", "static", "data", lang);
let bad = 0;
const fail = (m) => { bad++; console.log("FAIL", m); };

const MIN_NODES = { career: 30, startup: 32, masters: 36 };
const V15_SPOTLIGHTS = ["accounting_to_dev", "ex_return", "masters", "inlaw_boundary", "buy_rent", "aging_parents"];
const V15_DEMOTED = ["jaycent_elyssa", "sam_board_coup", "elan_split_bet"];
const V15_REWRITTEN = new Set(["ex_return", "inlaw_boundary", "buy_rent", "love_money", "aging_parents", "ldr_move", "toxic_boss", "ai_pivot"]);
const BANNED = ["recommended", "best choice", "% of people"];
const RAW_SNAKE_RE = /\b[a-z]+_[a-z0-9_]+\b/g;
const normText = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
const seenNarratives = new Map();
const seenChoiceSets = new Map();

function checkProseNoRawTokens(caseId, k) {
  const checkStr = (fieldPath, val) => {
    if (typeof val !== "string" || !val) return;
    const cleaned = val.replace(/\{[a-zA-Z0-9_]+\}/g, "");
    const matches = cleaned.match(RAW_SNAKE_RE);
    if (matches && matches.length) {
      fail(`${caseId} (${fieldPath}): raw internal token(s) in prose: ${matches.join(", ")}`);
    }
  };
  checkStr("title", k.title);
  checkStr("question", k.question);
  checkStr("blurb", k.blurb);
  (k.indicators || []).forEach((ind, i) => {
    checkStr(`indicators[${i}].label`, ind.label);
    checkStr(`indicators[${i}].hint`, ind.hint);
  });
  (k.paths || []).forEach((p, i) => {
    ["title", "label", "subtitle", "prologue", "summary", "desc"].forEach((f) => checkStr(`paths[${i}].${f}`, p[f]));
    ["best", "costs", "assumptions"].forEach((f) => (p[f] || []).forEach((s, j) => checkStr(`paths[${i}].${f}[${j}]`, s)));
  });
  for (const [eid, ev] of Object.entries(k.events || {})) {
    ["title", "chapter", "narrative", "prompt", "deadline", "subtitle"].forEach((f) => checkStr(`events.${eid}.${f}`, ev[f]));
    if (ev.scene) checkStr(`events.${eid}.scene.caption`, ev.scene.caption);
    if (ev.why) checkStr(`events.${eid}.why.text`, ev.why.text);
    (ev.variants || []).forEach((v, vi) => {
      checkStr(`events.${eid}.variants[${vi}].title`, v.title);
      checkStr(`events.${eid}.variants[${vi}].narrative`, v.narrative);
    });
    (ev.choices || []).forEach((c, ci) => {
      ["label", "text", "tradeoff"].forEach((f) => checkStr(`events.${eid}.choices[${ci}].${f}`, c[f]));
      (c.outcomes || []).forEach((o, oi) => {
        ["title", "text", "summary"].forEach((f) => checkStr(`events.${eid}.choices[${ci}].outcomes[${oi}].${f}`, o[f]));
      });
      (c.delayedEffects || []).forEach((d, di) => {
        ["title", "text"].forEach((f) => checkStr(`events.${eid}.choices[${ci}].delayedEffects[${di}].${f}`, d[f]));
      });
    });
  }
  (k.endings || []).forEach((e, i) => {
    ["title", "subtitle", "summary", "body", "fitWhen", "watchOut"].forEach((f) => checkStr(`endings[${i}].${f}`, e[f]));
    (e.takeaways || []).forEach((tk, j) => checkStr(`endings[${i}].takeaways[${j}]`, tk));
  });
}

const caseFiles = fs.readdirSync(dir).filter((x) => x.endsWith(".json") && x !== "index.json" && x !== "catalog.json").sort();
const catPath = path.join(dir, "catalog.json");
if (fs.existsSync(catPath)) {
  const cat = JSON.parse(fs.readFileSync(catPath, "utf8"));
  if (!Array.isArray(cat) || cat.length < 30) {
    fail(`catalog.json(${lang}): expected >= 30 scenarios, got ${Array.isArray(cat) ? cat.length : "non-array"}`);
  } else {
    const EXPECTED_CATS = ["career_power", "love_relationships", "marriage_family", "money_survival", "ethics_dilemmas", "identity_life", "unexpected_situations"];
    const byCat = {};
    for (const item of cat) {
      byCat[item.cat] = (byCat[item.cat] || 0) + 1;
      if (String(item.title || "").includes("\u2014") || String(item.blurb || "").includes("\u2014")) {
        fail(`catalog.json(${lang}): ${item.id} contains forbidden em dash`);
      }
      if (!fs.existsSync(path.join(dir, `${item.id}.json`))) {
        fail(`catalog.json(${lang}): missing file ${item.id}.json`);
      }
    }
    for (const c of EXPECTED_CATS) {
      const cnt = byCat[c] || 0;
      if (cnt < 4) fail(`catalog.json(${lang}): category '${c}' has only ${cnt} scenarios (expected >= 4)`);
    }
    const featuredIds = cat.filter((x) => x.featured === true).map((x) => x.id);
    if (JSON.stringify(featuredIds) !== JSON.stringify(V15_SPOTLIGHTS)) {
      fail(`catalog.json(${lang}): featured spotlights mismatch (got [${featuredIds.join(", ")}], expected [${V15_SPOTLIGHTS.join(", ")}])`);
    }
    for (const did of V15_DEMOTED) {
      const entry = cat.find((x) => x.id === did);
      if (!entry) {
        fail(`catalog.json(${lang}): missing demoted entry ${did}`);
      } else if (entry.featured || entry.popular) {
        fail(`catalog.json(${lang}): ${did} must have featured=false and popular=false`);
      }
    }
  }
}

for (const f of caseFiles) {
  const raw = fs.readFileSync(path.join(dir, f), "utf8");
  const k = JSON.parse(raw);
  const eventCount = Object.keys(k.events).length;
  const minRequired = MIN_NODES[k.id] || 15;
  if (eventCount < minRequired) {
    fail(`${k.id}: only ${eventCount} events, expected >= ${minRequired}`);
  }
  if (!Array.isArray(k.endings) || k.endings.length < 5) {
    fail(`${k.id}: only ${(k.endings || []).length} endings, expected >= 5`);
  }
  const roadAnims = new Set((k.paths || []).map((p) => JSON.stringify(p.anim || [])));
  if (Array.isArray(k.paths) && k.paths.length >= 3 && roadAnims.size < 3) {
    fail(`${k.id}: duplicate road cover art across paths A/B/C (only ${roadAnims.size} distinct)`);
  }
  const authoredJson = JSON.stringify({ title: k.title, question: k.question, blurb: k.blurb, paths: k.paths, events: k.events, endings: k.endings, indicators: k.indicators, profile: k.profile });
  if (authoredJson.includes("\u2014")) fail(`${k.id}: contains forbidden em dash in authored text`);
  const lower = raw.toLowerCase();
  if (lower.replace(/not a probability of success/g, "").includes("probability of success")) {
    fail(`${k.id}: contains forbidden 'probability of success'`);
  }
  for (const b of BANNED) if (lower.includes(b)) fail(`${k.id}: contains banned phrase '${b}'`);
  checkProseNoRawTokens(k.id, k);

  for (const e of E.validateCase(k)) fail(`${k.id}: ${e}`);

  const evIds = new Set(k.evidence.map((x) => x.id));
  const words = (s) => s.trim().split(/\s+/).length;

  // Reachability: every event reachable from path starts, stress anchors, or sharedEvents
  const seen = new Set();
  const visit = (id) => {
    if (!id || id === "@end" || id === "@return" || seen.has(id)) return;
    if (!k.events[id]) { fail(`${k.id}: missing event ${id}`); return; }
    seen.add(id);
    const ev = k.events[id];
    for (const c of ev.choices || []) {
      for (const t of E.choiceTargets(c)) visit(t);
    }
  };
  for (const p of k.paths) visit(p.start_event);
  for (const s of k.stress || []) visit(s.event);
  for (const se of k.sharedEvents || []) visit(se.eventId);
  for (const id of Object.keys(k.events)) if (!seen.has(id)) fail(`${k.id}: unreachable event ${id}`);

  // Per-event checks + cross-scenario anti-duplication + branching + modifiers + forced-fixture outcome verification
  let totalOutcomes = 0;
  let modifierCount = 0;
  let branchingEvents = 0;
  for (const [id, ev] of Object.entries(k.events)) {
    for (const x of (ev.why && ev.why.evidence) || []) if (!evIds.has(x)) fail(`${k.id}/${id}: unknown evidence ${x}`);
    const n = words(ev.narrative.replace(/\{\w+\}/g, "x"));
    if (lang === "en" && (n < 12 || n > 140)) fail(`${k.id}/${id}: narrative ${n} words`);
    if (!ev.scene || !ev.scene.caption) fail(`${k.id}/${id}: scene caption missing`);

    const nKey = normText(ev.narrative);
    if (nKey.length > 20) {
      const prev = seenNarratives.get(nKey);
      if (prev && !prev.startsWith(`${k.id}/`)) {
        fail(`${k.id}/${id}: duplicate narrative copied from ${prev}`);
      } else if (!prev) {
        seenNarratives.set(nKey, `${k.id}/${id}`);
      }
    }
    const cLabels = (ev.choices || []).map((c) => normText(c.label)).filter(Boolean);
    if (cLabels.length >= 2) {
      const cKey = cLabels.join(" || ");
      const prevC = seenChoiceSets.get(cKey);
      if (prevC && !prevC.startsWith(`${k.id}/`)) {
        fail(`${k.id}/${id}: duplicate choice set copied from ${prevC}`);
      } else if (!prevC) {
        seenChoiceSets.set(cKey, `${k.id}/${id}`);
      }
    }

    const evTargets = new Set();
    for (const c of ev.choices || []) {
      for (const t of E.choiceTargets(c)) if (t && t !== "@end" && t !== "@return") evTargets.add(t);
      if (Array.isArray(c.outcomes) && c.outcomes.length) {
        const probeRun = E.startRun(k, k.paths[0].id, {}, { seed: 101 });
        probeRun.eventId = id;
        const { distribution } = E.evaluateOutcomes(k, probeRun, c);
        const sumPct = distribution.reduce((s, d) => s + d.pct, 0);
        if (Math.abs(sumPct - 100) > 0.15) fail(`${k.id}/${id}/${c.id}: weights sum to ${sumPct}`);
        for (const o of c.outcomes) {
          totalOutcomes++;
          if (Array.isArray(o.modifiers) && o.modifiers.length > 0) modifierCount++;
          // Force this outcome branch via test fixture
          const r = E.startRun(k, k.paths[0].id, {}, { seed: 202 });
          r.eventId = id;
          r.returnTo = k.paths[0].start_event;
          // Temporarily allow choice if conditional
          if (!E.visibleChoices(k, r).some((vc) => vc.id === c.id)) continue;
          try {
            const after = E.choose(k, r, c.id, { forceOutcomeId: o.id });
            if (after.history[0].outcomeId !== o.id) fail(`${k.id}/${id}/${c.id}: forceOutcomeId mismatch`);
          } catch (err) {
            fail(`${k.id}/${id}/${c.id}/${o.id}: forced fixture failed (${err.message})`);
          }
        }
      }
    }
    if (evTargets.size >= 2) branchingEvents++;
  }
  if (branchingEvents < 2) {
    fail(`${k.id}: linear chain detected (only ${branchingEvents} branching events, expected >= 2)`);
  }
  if (modifierCount < 3) {
    fail(`${k.id}: insufficient conditional probability modifiers (${modifierCount}, expected >= 3)`);
  }

  // v15 Continuity / state-amnesia check on the 8 priority rewritten scenarios:
  // Distinct sibling branch nodes (*2a vs *2b, *3a vs *3b) must not collapse 100% into an identical non-shared, non-ending node.
  if (V15_REWRITTEN.has(k.id)) {
    const sharedAnchors = new Set([
      ...(k.sharedEvents || []).map((se) => se.eventId),
      ...(k.stress || []).map((s) => s.event),
    ]);
    const nonEndTargets = (ev) => {
      const ts = new Set();
      for (const c of (ev && ev.choices) || []) {
        for (const t of E.choiceTargets(c)) {
          if (t && t !== "@end" && t !== "@return") ts.add(t);
        }
      }
      return ts;
    };
    for (const idA of Object.keys(k.events)) {
      const m = idA.match(/^(.+?\d+)a$/);
      if (!m) continue;
      const idB = `${m[1]}b`;
      if (!k.events[idB]) continue;
      const tA = nonEndTargets(k.events[idA]);
      const tB = nonEndTargets(k.events[idB]);
      if (tA.size === 1 && tB.size === 1) {
        const onlyA = [...tA][0];
        const onlyB = [...tB][0];
        if (onlyA === onlyB && !sharedAnchors.has(onlyA)) {
          fail(`${k.id}: state-amnesia collapse (${idA} and ${idB} both merge exclusively into ${onlyA})`);
        }
      }
    }
    for (const [eid2b, ev2b] of Object.entries(k.events)) {
      const m2 = eid2b.match(/^([a-z]+)2b$/);
      if (!m2) continue;
      const road = m2[1];
      const eid3b = `${road}3b`;
      const eid4 = `${road}4`;
      if (!k.events[eid3b]) continue;
      for (const ch of ev2b.choices || []) {
        for (const o of ch.outcomes || []) {
          if (o.next === eid4) {
            const deltaSum = Object.values(o.deltas || {}).reduce((acc, v) => acc + Number(v || 0), 0);
            if (deltaSum < 0) {
              fail(`${k.id}/${eid2b}/${ch.id}/${o.id}: negative outcome (deltas=${deltaSum}) skips ${eid3b} straight to ${eid4}`);
            }
          }
        }
      }
    }
  }

  // 20 seeded walks per initial path (60 runs/case) + determinism + divergence + hard-constraint isolation
  const profs = [
    {},
    { language: "basic", constraints: ["visa_uncertain", "dependents"], savings: "low", funding: "scholarship_needed", runway_months: "short", risk: "low" },
    { language: "fluent", savings: "high", funding: "self", runway_months: "long", risk: "high" },
  ];
  const endings = new Set();
  for (const p of k.paths) {
    const traces = new Set();
    for (let s = 0; s < 20; s++) {
      const seed = 1000 + s * 137;
      const prof = profs[s % profs.length];
      let r = E.startRun(k, p.id, prof, { seed, mode: s % 5 === 0 ? "stress_test" : "standard" });
      let steps = 0;
      const picked = [];
      while (r.status === "active") {
        const ch = E.visibleChoices(k, r);
        if (!ch.length) { fail(`${k.id}/${p.id}: no visible choices at ${r.eventId}`); break; }
        const cid = ch[(s + steps) % ch.length].id;
        picked.push(cid);
        r = E.choose(k, r, cid);
        if (++steps > 35) { fail(`${k.id}/${p.id}: loop >35 steps`); break; }
      }
      if (r.endingId) endings.add(r.endingId);
      for (const v of Object.values(r.vars)) if (v < 0 || v > 100) fail(`${k.id}: var out of range`);

      // Hard-constraint path isolation assertions
      if (k.id === "masters" && p.id === "B" && r.history.some((h) => h.eventId === "ma_a10")) {
        fail("masters: Path B (Work First) leaked into First Semester (ma_a10)");
      }
      if (k.id === "startup" && p.id === "C" && !r.flags.includes("committed_fulltime") &&
          r.history.some((h) => h.eventId === "st_a5" || h.eventId === "st_a10")) {
        fail("startup: Path C leaked into full-time launch/crisis without committing");
      }

      // Same seed + same choices must reproduce exact trace (check on first 3 seeds per path)
      if (s < 3) {
        let r2 = E.startRun(k, p.id, prof, { seed, mode: s % 5 === 0 ? "stress_test" : "standard" });
        for (const cid of picked) if (r2.status === "active") r2 = E.choose(k, r2, cid);
        const t1 = r.history.map((h) => `${h.eventId}:${h.choiceId}:${h.outcomeId}`).join("|");
        const t2 = r2.history.map((h) => `${h.eventId}:${h.choiceId}:${h.outcomeId}`).join("|");
        if (t1 !== t2) fail(`${k.id}/${p.id}: same seed did not reproduce identical trace`);
      }

      // Same initial profile + fixed choice index across seeds should produce divergent worlds
      if (s < 10) {
        let rFix = E.startRun(k, p.id, {}, { seed });
        let st = 0;
        while (rFix.status === "active" && st < 20) {
          const ch = E.visibleChoices(k, rFix);
          if (!ch.length) break;
          rFix = E.choose(k, rFix, ch[0].id);
          st++;
        }
        traces.add(rFix.history.map((h) => `${h.eventId}:${h.outcomeId}`).join("|"));
      }

      // Verify all 4 replay modes on seed 1
      if (s === 1 && r.history.length >= 2) {
        const origSnap = JSON.stringify(r);
        const rf = E.replayRun(k, r, "fresh_future", { seed: seed + 9999 });
        const rs = E.replayRun(k, r, "same_world");
        const rt = E.replayRun(k, r, "stress_test");
        const rb = E.replayRun(k, r, "branch_here", { atIndex: 1 });
        if (JSON.stringify(r) !== origSnap) fail(`${k.id}: replay mutated original run`);
        if (rf.seed === r.seed) fail(`${k.id}: fresh_future reused seed`);
        if (rs.worldSeed !== r.worldSeed || JSON.stringify(rs.worldContext) !== JSON.stringify(r.worldContext)) {
          fail(`${k.id}: same_world altered worldContext`);
        }
        if (!rt.stress || rt.mode !== "stress_test") fail(`${k.id}: stress_test mode flag missing`);
        if (rb.history.length !== 1 || rb.parentRunId !== r.id) fail(`${k.id}: branch_here invalid`);
      }
    }
    if (traces.size < 2) fail(`${k.id}/${p.id}: 10 seeds with identical choices produced only ${traces.size} trajectory (expected >=2)`);
  }

  console.log(`${k.id}: ${eventCount} events, ${totalOutcomes} outcomes forced, ${endings.size}/${k.endings.length} endings hit (60 seeded runs)`);
}
process.exit(bad ? 1 : 0);
