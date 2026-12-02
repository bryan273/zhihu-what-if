/* WHAT IF? simulation engine. Pure functions, no DOM, no network. Runs in the browser and in node (tests).
 * The authored event graph decides everything: allowed choices, state deltas, transitions, endings.
 * A run is plain JSON: it can be saved, restored, branched and compared. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WhatIfEngine = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
  const arr = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);

  // ---- conditions: every key must hold (AND). {any:[...]} is an OR over sub-conditions.
  function holds(c, run, kase) {
    if (!c) return true;
    if (c.any) return c.any.some((x) => holds(x, run, kase));
    if (c.path && run.pathId !== c.path) return false;
    for (const f of arr(c.flag)) if (!run.flags.includes(f)) return false;
    for (const f of arr(c.noflag)) if (run.flags.includes(f)) return false;
    if (c.min) for (const k in c.min) if ((run.vars[k] ?? 0) < c.min[k]) return false;
    if (c.max) for (const k in c.max) if ((run.vars[k] ?? 0) > c.max[k]) return false;
    if (c.visited) for (const e of arr(c.visited)) if (!run.history.some((h) => h.eventId === e)) return false;
    if (c.profile) {
      for (const k in c.profile) {
        const have = arr(run.profile[k]);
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

  /** The event as this run sees it: the first matching variant is merged over the base event. */
  function resolveEvent(kase, id, run) {
    const base = eventById(kase, id);
    let out = base;
    for (const v of base.variants || []) {
      if (holds(v.if, run, kase)) { out = Object.assign({}, base, v); break; }
    }
    return Object.assign({}, out, { id: base.id || id, variantId: out === base ? null : out.id });
  }

  function newId() { return "r_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); }

  function startRun(kase, pathId, profile, opts) {
    const path = kase.paths.find((p) => p.id === pathId);
    if (!path) throw new Error("unknown path " + pathId);
    const vars = {};
    for (const ind of kase.indicators) vars[ind.id] = clamp(path.start && path.start[ind.id] !== undefined ? path.start[ind.id] : ind.start);
    const now = Date.now();
    return {
      id: newId(), caseId: kase.id, pathId, profile: Object.assign({}, profile || {}),
      stress: !!(opts && opts.stress), status: "active", eventId: path.start_event,
      vars, startVars: Object.assign({}, vars), flags: arr(path.flags).slice(), history: [],
      returnTo: null, endingId: null, branch: (opts && opts.branch) || null, createdAt: now, updatedAt: now,
    };
  }

  function currentEvent(kase, run) { return run.status === "active" ? resolveEvent(kase, run.eventId, run) : null; }

  /** Choices the player can see. A choice may carry its own condition (`if`), e.g. only after earlier steps. */
  function visibleChoices(kase, run) {
    const ev = currentEvent(kase, run);
    return ev ? ev.choices.filter((c) => holds(c.if, run, kase)) : [];
  }

  function applyDeltas(run, choice) {
    const total = Object.assign({}, choice.deltas || {});
    for (const pd of choice.profileDeltas || []) {
      if (holds(pd.if, run)) for (const k in pd.deltas) total[k] = (total[k] || 0) + pd.deltas[k];
    }
    return total;
  }

  function pickNext(kase, run, choice) {
    let target = choice.next;
    if (Array.isArray(target)) {
      const hit = target.find((r) => holds(r.if, run, kase));
      if (!hit) throw new Error("no transition matched for " + choice.id);
      target = hit.next;
    }
    return target;
  }

  /** Apply one choice. Returns a NEW run; the input is never mutated. */
  function choose(kase, run, choiceId) {
    if (run.status !== "active") throw new Error("run has ended");
    const ev = currentEvent(kase, run);
    const choice = visibleChoices(kase, run).find((c) => c.id === choiceId);
    if (!choice) throw new Error("choice not allowed here: " + choiceId);
    const next = JSON.parse(JSON.stringify(run));
    const before = Object.assign({}, next.vars);
    const applied = applyDeltas(next, choice);
    for (const k in applied) if (k in next.vars) next.vars[k] = clamp(next.vars[k] + applied[k]);
    for (const f of choice.flags || []) if (!next.flags.includes(f)) next.flags.push(f);
    for (const f of choice.clear || []) next.flags = next.flags.filter((x) => x !== f);
    next.history.push({
      eventId: run.eventId, variantId: ev.variantId, choiceId, label: choice.label, deltas: applied,
      before, after: Object.assign({}, next.vars), stress: !!ev.stress,
    });
    let target = pickNext(kase, next, choice);
    if (target === "@return") { target = next.returnTo; next.returnTo = null; }
    if (target !== "@end") {
      // Stress Test: an adverse event is inserted once, right before its anchor event.
      if (next.stress) {
        const st = (kase.stress || []).find((s) => s.before === target && !next.history.some((h) => h.eventId === s.event));
        if (st) { next.returnTo = target; target = st.event; }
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

  /** What drove the ending: the decisions that moved indicators most, in plain words (no invented causes). */
  function drivers(kase, run, top) {
    const lbl = Object.fromEntries(kase.indicators.map((i) => [i.id, i.label]));
    const scored = run.history.map((h, i) => {
      const ks = Object.keys(h.deltas).filter((k) => h.deltas[k]);
      const mag = ks.reduce((s, k) => s + Math.abs(h.deltas[k]), 0);
      const main = ks.sort((a, b) => Math.abs(h.deltas[b]) - Math.abs(h.deltas[a]))[0];
      return { i, mag, label: h.label, eventId: h.eventId, main, delta: main ? h.deltas[main] : 0, indicator: main ? lbl[main] : "" };
    });
    return scored.sort((a, b) => b.mag - a.mag).slice(0, top || 3).sort((a, b) => a.i - b.i);
  }

  /** Branch from a past decision: same profile and path, same choices up to index, original run untouched. */
  function branchFrom(kase, run, index) {
    if (index < 0 || index >= run.history.length) throw new Error("bad branch index");
    let r = startRun(kase, run.pathId, run.profile, { stress: run.stress, branch: { parentRunId: run.id, atIndex: index } });
    for (let i = 0; i < index; i++) r = choose(kase, r, run.history[i].choiceId);
    r.branch = { parentRunId: run.id, atIndex: index };
    return r;
  }

  /** Indicator values after each step (index 0 = start) for a simple trend view. */
  function series(kase, run) {
    const out = {};
    for (const ind of kase.indicators) out[ind.id] = [run.startVars[ind.id]];
    for (const h of run.history) for (const ind of kase.indicators) out[ind.id].push(h.after[ind.id]);
    return out;
  }

  /** Authoring checks used by tests: every transition target exists, ids are unique, deltas stay on defined indicators. */
  function validateCase(kase) {
    const errs = [];
    const inds = new Set(kase.indicators.map((i) => i.id));
    const targets = (c) => (Array.isArray(c.next) ? c.next.map((r) => r.next) : [c.next]);
    for (const [id, ev] of Object.entries(kase.events)) {
      if (ev.id !== id) errs.push(`${id}: id mismatch`);
      if (!ev.choices || ev.choices.length < 2 || ev.choices.length > 4) errs.push(`${id}: needs 2-4 choices`);
      for (const c of ev.choices || []) {
        for (const t of targets(c)) if (t !== "@end" && t !== "@return" && !kase.events[t]) errs.push(`${id}/${c.id}: bad target ${t}`);
        for (const k of Object.keys(c.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}: unknown indicator ${k}`);
        if (!c.tradeoff) errs.push(`${id}/${c.id}: missing tradeoff`);
      }
    }
    for (const p of kase.paths) if (!kase.events[p.start_event]) errs.push(`path ${p.id}: bad start`);
    for (const s of kase.stress || []) if (!kase.events[s.event] || !kase.events[s.before]) errs.push(`stress ${s.event}: bad ids`);
    return errs;
  }

  return { clamp, holds, resolveEvent, startRun, currentEvent, visibleChoices, choose, endingFor, drivers, branchFrom, series, validateCase };
});
