/* WHAT IF? Probabilistic Simulation Engine v2.0. Pure UMD module, no DOM, no network.
 * Runs identically in the browser and in Node.js (tests & graph validation).
 * Supports seeded 3-layer conditional probability, hard constraints, persistent numeric + categorical state,
 * 4 replay modes (fresh_future, same_world, stress_test, branch_here), and legacy/custom AI 4-step games. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WhatIfEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const MODEL_VERSION = "2.0-illustrative";
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
  const arr = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);

  // ---------- Seeded PRNG (FNV-1a hash + mulberry32) ----------
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomSeed() {
    return ((Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
  }

  function newId() {
    return "r_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  }

  function bandFor(pct) {
    if (pct >= 45) return "high";
    if (pct >= 20) return "moderate";
    return "low";
  }

  // ---------- World Context ----------
  function pickWeighted(rng, pairs) {
    const total = pairs.reduce((s, p) => s + p[1], 0);
    let r = rng() * total;
    for (const [val, w] of pairs) {
      r -= w;
      if (r <= 0) return val;
    }
    return pairs[pairs.length - 1][0];
  }

  function rollWorldContext(worldSeed, mode, kase) {
    if (mode === "stress_test") {
      return Object.assign(
        { market_climate: "tight", funding_climate: "constrained", admin_friction: "delayed", timing_window: "crowded" },
        (kase && kase.worldPresets && kase.worldPresets.stress_test) || {}
      );
    }
    const rng = mulberry32(worldSeed >>> 0);
    return {
      market_climate: pickWeighted(rng, [["expanding", 25], ["steady", 50], ["tight", 25]]),
      funding_climate: pickWeighted(rng, [["open", 25], ["selective", 50], ["constrained", 25]]),
      admin_friction: pickWeighted(rng, [["smooth", 30], ["standard", 45], ["delayed", 25]]),
      timing_window: pickWeighted(rng, [["early", 30], ["normal", 45], ["crowded", 25]]),
    };
  }

  // ---------- Hard Constraints & Conditional Predicates ----------
  function holds(c, run, kase) {
    if (!c) return true;
    if (c.any) return c.any.some((x) => holds(x, run, kase));
    if (c.path && run.pathId !== c.path) return false;
    const flags = run.flags || [];
    for (const f of arr(c.flag)) if (!flags.includes(f)) return false;
    for (const f of arr(c.all)) if (!flags.includes(f)) return false;
    for (const f of arr(c.noflag)) if (flags.includes(f)) return false;
    for (const f of arr(c.none)) if (flags.includes(f)) return false;
    if (c.anyFlag && !arr(c.anyFlag).some((f) => flags.includes(f))) return false;
    if (c.min) for (const k in c.min) if ((run.vars[k] ?? 0) < c.min[k]) return false;
    if (c.max) for (const k in c.max) if ((run.vars[k] ?? 0) > c.max[k]) return false;
    if (c.visited) for (const e of arr(c.visited)) if (!(run.history || []).some((h) => h.eventId === e)) return false;
    if (c.notVisited) for (const e of arr(c.notVisited)) if ((run.history || []).some((h) => h.eventId === e)) return false;
    if (c.status) {
      const sm = run.statusMap || {};
      for (const k in c.status) {
        const want = arr(c.status[k]);
        if (!want.includes(sm[k])) return false;
      }
    }
    if (c.world) {
      const wc = run.worldContext || {};
      for (const k in c.world) {
        const want = arr(c.world[k]);
        if (!want.includes(wc[k])) return false;
      }
    }
    if (c.profile) {
      const prof = run.profile || {};
      for (const k in c.profile) {
        const have = arr(prof[k]);
        if (!arr(c.profile[k]).some((v) => have.includes(v))) return false;
      }
    }
    return true;
  }

  function eventById(kase, id) {
    const e = kase.events[id];
    if (!e) throw new Error("unknown event " + id);
    return e;
  }

  function resolveEvent(kase, id, run) {
    const base = eventById(kase, id);
    let out = base;
    for (const v of base.variants || []) {
      if (holds(v.if, run, kase)) { out = Object.assign({}, base, v); break; }
    }
    return Object.assign({}, out, { id: base.id || id, variantId: out === base ? null : out.id });
  }

  // ---------- Run Lifecycle ----------
  function startRun(kase, pathId, profile, opts) {
    opts = opts || {};
    const path = kase.paths.find((p) => p.id === pathId);
    if (!path) throw new Error("unknown path " + pathId);
    const mode = opts.mode || (opts.stress ? "stress_test" : "standard");
    const stress = mode === "stress_test" || !!opts.stress;
    const seed = (opts.seed !== undefined && opts.seed !== null ? opts.seed : randomSeed()) >>> 0;
    const worldSeed = (opts.worldSeed !== undefined && opts.worldSeed !== null ? opts.worldSeed : hashSeed(seed + "|world")) >>> 0;
    const worldContext = opts.worldContext ? Object.assign({}, opts.worldContext) : rollWorldContext(worldSeed, mode, kase);

    const vars = {};
    for (const ind of kase.indicators) {
      vars[ind.id] = clamp(path.start && path.start[ind.id] !== undefined ? path.start[ind.id] : ind.start);
    }
    const statusMap = Object.assign({}, kase.initialStatus || {}, path.initialStatus || {});
    const flags = arr(path.flags).slice();
    const prof = Object.assign({}, profile || {});

    // Apply baseline profile calibration effects if defined on the case
    const tempRun = { pathId, profile: prof, vars, flags, statusMap, worldContext, history: [] };
    for (const pe of kase.profileEffects || []) {
      if (holds(pe.if, tempRun, kase)) {
        for (const k in pe.deltas || {}) if (k in vars) vars[k] = clamp(vars[k] + pe.deltas[k]);
        for (const f of pe.flags || []) if (!flags.includes(f)) flags.push(f);
        if (pe.setStatus) Object.assign(statusMap, pe.setStatus);
      }
    }

    const now = Date.now();
    return {
      id: newId(),
      caseId: kase.id,
      pathId,
      mode,
      seed,
      worldSeed,
      worldContext,
      probModelVersion: kase.probModelVersion || MODEL_VERSION,
      profile: prof,
      stress,
      status: "active",
      eventId: path.start_event,
      vars,
      startVars: Object.assign({}, vars),
      statusMap,
      flags,
      history: [],
      returnTo: null,
      endingId: null,
      branch: opts.branch || null,
      parentRunId: opts.parentRunId || (opts.branch && opts.branch.parentRunId) || null,
      createdAt: now,
      updatedAt: now,
    };
  }

  function currentEvent(kase, run) {
    return run.status === "active" ? resolveEvent(kase, run.eventId, run) : null;
  }

  function visibleChoices(kase, run) {
    const ev = currentEvent(kase, run);
    return ev ? ev.choices.filter((c) => holds(c.if, run, kase)) : [];
  }

  function applyDeltasObj(run, kase, baseDeltas, profileDeltas) {
    const total = Object.assign({}, baseDeltas || {});
    for (const pd of profileDeltas || []) {
      if (holds(pd.if, run, kase)) {
        for (const k in pd.deltas) total[k] = (total[k] || 0) + pd.deltas[k];
      }
    }
    return total;
  }

  // ---------- Conditional Outcome Evaluation ----------
  function evaluateOutcomes(kase, run, choice) {
    if (!Array.isArray(choice.outcomes) || !choice.outcomes.length) {
      return { eligible: [], distribution: [] };
    }
    const eligible = choice.outcomes.filter((o) => holds(o.if, run, kase));
    const pool = eligible.length ? eligible : [choice.outcomes[choice.outcomes.length - 1]];
    const scored = pool.map((o) => {
      let w = Number(o.baseWeight ?? 25);
      const reasons = [];
      for (const m of o.modifiers || []) {
        if (holds(m.if, run, kase)) {
          w += Number(m.add || 0);
          if (m.reason) reasons.push(m.reason);
        }
      }
      return { outcome: o, weight: Math.max(1, w), reasons };
    });
    const sumW = scored.reduce((s, x) => s + x.weight, 0);
    const distribution = scored.map((x) => {
      const pct = Number(((x.weight / sumW) * 100).toFixed(2));
      return {
        id: x.outcome.id,
        title: x.outcome.title || x.outcome.id,
        pct,
        band: bandFor(pct),
        reasons: x.reasons,
      };
    });
    return { eligible: scored, distribution };
  }

  function pickLegacyNext(kase, run, choice) {
    let target = choice.next;
    if (Array.isArray(target)) {
      const hit = target.find((r) => holds(r.if, run, kase));
      if (!hit) throw new Error("no transition matched for " + choice.id);
      target = hit.next;
    }
    return target;
  }

  /** Apply one choice. Returns a NEW immutable run. Optional opts.forceOutcomeId forces a specific outcome for QA fixtures. */
  function choose(kase, run, choiceId, opts) {
    opts = opts || {};
    if (run.status !== "active") throw new Error("run has ended");
    const ev = currentEvent(kase, run);
    const choice = visibleChoices(kase, run).find((c) => c.id === choiceId);
    if (!choice) throw new Error("choice not allowed here: " + choiceId);

    const next = JSON.parse(JSON.stringify(run));
    next.statusMap = next.statusMap || {};
    const stepIdx = next.history.length;
    const before = Object.assign({}, next.vars);

    // 1. Apply immediate choice deltas, flags, and status updates
    const choiceDeltas = applyDeltasObj(next, kase, choice.deltas, choice.profileDeltas);
    for (const k in choiceDeltas) if (k in next.vars) next.vars[k] = clamp(next.vars[k] + choiceDeltas[k]);
    for (const f of choice.flags || []) if (!next.flags.includes(f)) next.flags.push(f);
    for (const f of choice.clear || []) next.flags = next.flags.filter((x) => x !== f);
    if (choice.setStatus) Object.assign(next.statusMap, choice.setStatus);

    // 2. Resolve probabilistic outcome pool (or deterministic legacy/custom next)
    let outcomeId = null;
    let outcomeTitle = null;
    let outcomeText = null;
    let outcomeBand = null;
    let shock = !!ev.shock || !!ev.stress;
    let outcomeDeltas = {};
    let probabilitySnapshot = null;
    let target;

    if (Array.isArray(choice.outcomes) && choice.outcomes.length) {
      const { eligible, distribution } = evaluateOutcomes(kase, next, choice);
      const stepRng = mulberry32(hashSeed(`${next.seed || 0}|${stepIdx}|${run.eventId}|${choiceId}`));
      const roll = stepRng();
      let picked = null;
      if (opts.forceOutcomeId) {
        const forced = choice.outcomes.find((o) => o.id === opts.forceOutcomeId);
        if (!forced) throw new Error("unknown forceOutcomeId " + opts.forceOutcomeId);
        picked = forced;
      } else {
        const total = eligible.reduce((s, x) => s + x.weight, 0);
        let acc = roll * total;
        for (const item of eligible) {
          acc -= item.weight;
          if (acc <= 0) { picked = item.outcome; break; }
        }
        if (!picked) picked = eligible[eligible.length - 1].outcome;
      }
      const distEntry = distribution.find((d) => d.id === picked.id);
      outcomeId = picked.id;
      outcomeTitle = picked.title || picked.id;
      outcomeText = picked.text || "";
      outcomeBand = distEntry ? distEntry.band : "moderate";
      if (picked.shock) shock = true;
      probabilitySnapshot = {
        modelVersion: next.probModelVersion || MODEL_VERSION,
        roll: Number(roll.toFixed(4)),
        distribution,
      };
      outcomeDeltas = applyDeltasObj(next, kase, picked.deltas, picked.profileDeltas);
      for (const k in outcomeDeltas) if (k in next.vars) next.vars[k] = clamp(next.vars[k] + outcomeDeltas[k]);
      for (const f of picked.flags || []) if (!next.flags.includes(f)) next.flags.push(f);
      for (const f of picked.clear || []) next.flags = next.flags.filter((x) => x !== f);
      if (picked.setStatus) Object.assign(next.statusMap, picked.setStatus);
      target = Array.isArray(picked.next) ? pickLegacyNext(kase, next, picked) : picked.next;
    } else {
      target = pickLegacyNext(kase, next, choice);
    }

    // Combined deltas for HUD / drivers
    const combinedDeltas = Object.assign({}, choiceDeltas);
    for (const k in outcomeDeltas) combinedDeltas[k] = (combinedDeltas[k] || 0) + outcomeDeltas[k];

    const prevWasShock = next.history.length > 0 && !!next.history[next.history.length - 1].shock;

    next.history.push({
      step: stepIdx,
      eventId: run.eventId,
      variantId: ev.variantId,
      choiceId,
      label: choice.label,
      outcomeId,
      outcomeTitle,
      outcomeText,
      outcomeBand,
      shock,
      deltas: combinedDeltas,
      choiceDeltas,
      outcomeDeltas,
      before,
      after: Object.assign({}, next.vars),
      statusAfter: Object.assign({}, next.statusMap),
      probabilitySnapshot,
      stress: !!ev.stress,
    });

    if (target === "@return") {
      target = next.returnTo;
      next.returnTo = null;
    }

    if (target && target !== "@end") {
      let injected = false;
      // Stress Test anchor injection (fires once per anchor)
      if (next.stress) {
        const st = (kase.stress || []).find(
          (s) => s.before === target && !next.history.some((h) => h.eventId === s.event)
        );
        if (st) {
          next.returnTo = target;
          target = st.event;
          injected = true;
        }
      }
      // Shared conditional world event injection (respects anti-streak dampening)
      if (!injected && Array.isArray(kase.sharedEvents) && !next.returnTo) {
        for (const se of kase.sharedEvents) {
          if (se.before && !arr(se.before).includes(target)) continue;
          if (next.history.some((h) => h.eventId === se.eventId)) continue;
          if (se.shock && (shock || prevWasShock)) continue; // anti-streak dampening
          if (!holds(se.if, next, kase)) continue;
          let p = Number(se.baseChance ?? 0.12);
          for (const m of se.modifiers || []) {
            if (holds(m.if, next, kase)) p += Number(m.add || 0);
          }
          p = Math.max(0.02, Math.min(0.45, p));
          const shRng = mulberry32(hashSeed(`${next.worldSeed || 0}|sh|${stepIdx}|${se.id}`));
          if (shRng() < p) {
            next.returnTo = target;
            target = se.eventId;
            break;
          }
        }
      }
      next.eventId = target;
    } else {
      next.status = "ended";
      next.endingId = endingFor(kase, next).id;
      next.eventId = null;
    }

    next.updatedAt = Date.now();
    return next;
  }

  function endingFor(kase, run) {
    return kase.endings.find((e) => holds(e.if, run, kase)) || kase.endings[kase.endings.length - 1];
  }

  function drivers(kase, run, top) {
    const lbl = Object.fromEntries(kase.indicators.map((i) => [i.id, i.label]));
    const scored = run.history.map((h, i) => {
      const ks = Object.keys(h.deltas || {}).filter((k) => h.deltas[k]);
      const mag = ks.reduce((s, k) => s + Math.abs(h.deltas[k]), 0);
      const main = ks.sort((a, b) => Math.abs(h.deltas[b]) - Math.abs(h.deltas[a]))[0];
      return {
        i,
        mag,
        label: h.label,
        outcomeTitle: h.outcomeTitle || null,
        eventId: h.eventId,
        main,
        delta: main ? h.deltas[main] : 0,
        indicator: main ? lbl[main] : "",
      };
    });
    return scored.sort((a, b) => b.mag - a.mag).slice(0, top || 3).sort((a, b) => a.i - b.i);
  }

  /** Four replay modes: fresh_future | same_world | stress_test | branch_here */
  function replayRun(kase, run, mode, opts) {
    opts = opts || {};
    if (mode === "fresh_future") {
      const newSeed = opts.seed !== undefined ? opts.seed : ((run.seed || 1) + 7919 + randomSeed()) >>> 0;
      const newWorldSeed = opts.worldSeed !== undefined ? opts.worldSeed : hashSeed(newSeed + "|fresh|" + Date.now());
      return startRun(kase, run.pathId, run.profile, {
        mode: "fresh_future",
        seed: newSeed,
        worldSeed: newWorldSeed,
        parentRunId: run.id,
      });
    }
    if (mode === "same_world") {
      return startRun(kase, run.pathId, run.profile, {
        mode: "same_world",
        seed: run.seed,
        worldSeed: run.worldSeed,
        worldContext: run.worldContext,
        parentRunId: run.id,
      });
    }
    if (mode === "stress_test") {
      return startRun(kase, run.pathId, run.profile, {
        mode: "stress_test",
        stress: true,
        seed: opts.seed !== undefined ? opts.seed : randomSeed(),
        parentRunId: run.id,
      });
    }
    if (mode === "branch_here") {
      const index = opts.atIndex;
      if (index < 0 || index >= run.history.length) throw new Error("bad branch index");
      let r = startRun(kase, run.pathId, run.profile, {
        mode: run.stress ? "stress_test" : "branch_here",
        stress: run.stress,
        seed: run.seed,
        worldSeed: run.worldSeed,
        worldContext: run.worldContext,
        branch: { parentRunId: run.id, atIndex: index },
        parentRunId: run.id,
      });
      for (let i = 0; i < index; i++) {
        const h = run.history[i];
        r = choose(kase, r, h.choiceId, h.outcomeId ? { forceOutcomeId: h.outcomeId } : undefined);
      }
      r.branch = { parentRunId: run.id, atIndex: index };
      return r;
    }
    throw new Error("unknown replay mode: " + mode);
  }

  function branchFrom(kase, run, index) {
    return replayRun(kase, run, "branch_here", { atIndex: index });
  }

  function series(kase, run) {
    const out = {};
    for (const ind of kase.indicators) out[ind.id] = [run.startVars[ind.id]];
    for (const h of run.history) for (const ind of kase.indicators) out[ind.id].push(h.after[ind.id]);
    return out;
  }

  function choiceTargets(c) {
    if (Array.isArray(c.outcomes) && c.outcomes.length) {
      const out = [];
      for (const o of c.outcomes) {
        if (Array.isArray(o.next)) for (const r of o.next) out.push(r.next);
        else out.push(o.next);
      }
      return out;
    }
    return Array.isArray(c.next) ? c.next.map((r) => r.next) : [c.next];
  }

  function validateCase(kase) {
    const errs = [];
    const inds = new Set(kase.indicators.map((i) => i.id));
    for (const [id, ev] of Object.entries(kase.events)) {
      if (ev.id !== id) errs.push(`${id}: id mismatch`);
      if (!ev.choices || ev.choices.length < 2 || ev.choices.length > 4) errs.push(`${id}: needs 2-4 choices`);
      for (const c of ev.choices || []) {
        for (const t of choiceTargets(c)) {
          if (t !== "@end" && t !== "@return" && !kase.events[t]) errs.push(`${id}/${c.id}: bad target ${t}`);
        }
        for (const k of Object.keys(c.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}: unknown indicator ${k}`);
        if (!c.tradeoff) errs.push(`${id}/${c.id}: missing tradeoff`);
        if (Array.isArray(c.outcomes) && c.outcomes.length) {
          const hasUnconditional = c.outcomes.some((o) => !o.if);
          if (!hasUnconditional) errs.push(`${id}/${c.id}: outcome pool needs at least one unconditional fallback`);
          for (const o of c.outcomes) {
            if (!o.id || !o.title) errs.push(`${id}/${c.id}: outcome missing id/title`);
            if (!(Number(o.baseWeight) > 0)) errs.push(`${id}/${c.id}/${o.id}: baseWeight must be > 0`);
            for (const k of Object.keys(o.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}/${o.id}: unknown indicator ${k}`);
          }
        }
      }
    }
    for (const p of kase.paths) if (!kase.events[p.start_event]) errs.push(`path ${p.id}: bad start`);
    for (const s of kase.stress || []) if (!kase.events[s.event] || !kase.events[s.before]) errs.push(`stress ${s.event}: bad ids`);
    for (const se of kase.sharedEvents || []) if (!kase.events[se.eventId]) errs.push(`sharedEvent ${se.id}: bad eventId ${se.eventId}`);
    return errs;
  }

  function finishAtMilestone(kase, run) {
    const next = JSON.parse(JSON.stringify(run));
    next.status = "ended";
    next.endingId = endingFor(kase, next).id;
    next.eventId = null;
    next.endedAtMilestone = true;
    next.updatedAt = Date.now();
    return next;
  }

  return {
    MODEL_VERSION,
    clamp,
    hashSeed,
    mulberry32,
    rollWorldContext,
    holds,
    resolveEvent,
    startRun,
    currentEvent,
    visibleChoices,
    evaluateOutcomes,
    choose,
    finishAtMilestone,
    endingFor,
    drivers,
    replayRun,
    branchFrom,
    series,
    choiceTargets,
    validateCase,
  };
});
