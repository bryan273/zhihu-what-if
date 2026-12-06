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

  // ---------- Slice 2: Profile Normalization, Gating, Scaling & Non-Negotiables ----------
  function asArr(v) {
    return Array.isArray(v) ? v.filter(Boolean) : (v ? [v] : []);
  }

  function normalizeProfile(profile, kase) {
    if (!profile || typeof profile !== "object" || Object.keys(profile).length === 0) return {};
    if (profile._meta && profile._meta.skipped) {
      return { _meta: Object.assign({}, profile._meta) };
    }
    const out = JSON.parse(JSON.stringify(profile));
    const have = (out.have && typeof out.have === "object") ? Object.assign({}, out.have) : {};
    const protect = (out.protect && typeof out.protect === "object") ? Object.assign({}, out.protect) : {};
    const trade = (out.trade && typeof out.trade === "object") ? Object.assign({}, out.trade) : {};
    const gain = (out.gain && typeof out.gain === "object") ? Object.assign({}, out.gain) : {};

    have.obligations = asArr(have.obligations);
    protect.stakes = asArr(protect.stakes);
    protect.nonNegotiables = asArr(protect.nonNegotiables);
    trade.acceptableSacrifices = asArr(trade.acceptableSacrifices);

    // Map legacy flat fields into canonical 4-pillar fields when not explicitly provided
    const rw = out.runway_months || out.savings || out.savings_buffer || out.current_buffer || out.financial_buffer || out.savings_band || out.runway_band;
    if (!have.runwayBand && rw) {
      if (["low", "short", "thin", "small", "under_3", "less_than_3"].includes(rw)) have.runwayBand = "short";
      else if (["medium", "moderate", "mid", "3_to_6", "3_to_8"].includes(rw)) have.runwayBand = "medium";
      else if (["high", "long", "deep", "thick", "large", "over_6", "over_8", "more_than_6"].includes(rw)) have.runwayBand = "long";
    }
    if (!have.runwayBand && out.income_trajectory === "uncertain") have.runwayBand = "short";

    if (!have.networkStrength) {
      if (out.cofounder === "aligned" || out.family_support === "generous" || out.leverage === "investors" || out.leverage === "employees") {
        have.networkStrength = "strong";
      } else if (out.cofounder === "looking" || out.family_support === "loan" || out.leverage === "cofounder") {
        have.networkStrength = "moderate";
      } else if (out.cofounder === "solo" || out.family_support === "none") {
        have.networkStrength = "limited";
      }
    }

    const legacyCons = asArr(out.constraints);
    if (legacyCons.includes("dependents")) {
      if (!have.obligations.includes("dependents")) have.obligations.push("dependents");
      if (!protect.stakes.includes("family_duty")) protect.stakes.push("family_duty");
    }
    if (legacyCons.includes("debt") && !have.obligations.includes("debt")) have.obligations.push("debt");

    if (out.risk_floor === "family") {
      if (!protect.nonNegotiables.includes("family_time")) protect.nonNegotiables.push("family_time");
      if (!protect.nonNegotiables.includes("financial_floor")) protect.nonNegotiables.push("financial_floor");
    } else if (out.risk_floor === "name") {
      if (!protect.nonNegotiables.includes("integrity_ethics")) protect.nonNegotiables.push("integrity_ethics");
    }

    const rTol = out.risk || out.risk_tolerance;
    if (!trade.riskTolerance && rTol) {
      if (rTol === "low" || rTol === "unacceptable") trade.riskTolerance = "low";
      else if (rTol === "high" || rTol === "acceptable") trade.riskTolerance = "high";
      else if (rTol === "medium" || rTol === "tolerable") trade.riskTolerance = "medium";
    }

    out.have = have;
    out.protect = protect;
    out.trade = trade;
    out.gain = gain;
    return out;
  }

  function hasMeaningfulProfile(prof) {
    if (!prof || typeof prof !== "object") return false;
    if (prof._meta && prof._meta.skipped) return false;
    for (const [k, v] of Object.entries(prof)) {
      if (k === "_meta") continue;
      if (v && typeof v === "object" && !Array.isArray(v)) {
        for (const sub of Object.values(v)) {
          if (Array.isArray(sub) && sub.length) return true;
          if (typeof sub === "string" && sub.trim() && sub !== "prefer_not") return true;
        }
      } else if (Array.isArray(v) && v.length) {
        return true;
      } else if (typeof v === "string" && v.trim() && v !== "prefer_not") {
        return true;
      }
    }
    return false;
  }

  function mergeProfileSummaryBlock(structured, note) {
    const out = [];
    const seen = new Set();
    for (const item of structured) {
      const val = String(item || "").trim();
      if (!val || val === "prefer_not") continue;
      const key = val.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        out.push(val);
      }
    }
    const n = String(note || "").trim();
    if (n && !seen.has(n.toLowerCase())) {
      seen.add(n.toLowerCase());
      out.push(n);
    }
    return out;
  }

  function buildProfileSummary(prof) {
    if (!prof || !hasMeaningfulProfile(prof)) {
      return { currentPosition: [], matters: [], willingToTrade: [], nonNegotiables: [] };
    }
    const notes = prof.profileNotes || {};
    return {
      currentPosition: mergeProfileSummaryBlock(
        [prof.have?.runwayBand, prof.have?.runwayMonthsExact, ...(prof.have?.obligations || []), prof.have?.networkStrength],
        notes.position
      ),
      matters: mergeProfileSummaryBlock(
        [prof.gain?.desiredOutcome, ...(prof.protect?.stakes || []), prof.gain?.horizon, prof.gain?.regretAvoidance, prof.gain?.successDefinition],
        notes.matters
      ),
      willingToTrade: mergeProfileSummaryBlock(
        [...(prof.trade?.acceptableSacrifices || []), prof.trade?.lossBoundary, prof.trade?.riskTolerance, prof.trade?.acceptablePayCut],
        notes.trade
      ),
      nonNegotiables: mergeProfileSummaryBlock(
        prof.protect?.nonNegotiables || [],
        notes.refuse
      ),
    };
  }

  function resolveProfileField(prof, k) {
    if (!prof) return [];
    if (prof[k] !== undefined) return arr(prof[k]);
    for (const pillar of ["have", "protect", "trade", "gain"]) {
      if (prof[pillar] && prof[pillar][k] !== undefined) return arr(prof[pillar][k]);
    }
    return [];
  }

  function isProfileCondition(cond) {
    if (!cond || typeof cond !== "object") return false;
    if (cond.profile || cond.nonNegotiable) return true;
    const pFlags = asArr(cond.flag).concat(asArr(cond.all)).concat(asArr(cond.anyFlag));
    if (pFlags.some((f) => String(f).startsWith("p_") || String(f).startsWith("thin_") || String(f).startsWith("strong_") || String(f).startsWith("has_") || String(f).startsWith("lang_"))) return true;
    if (Array.isArray(cond.any)) return cond.any.some(isProfileCondition);
    return false;
  }

  function inferLockReason(cond, kase) {
    if (!cond) return null;
    if (cond.any && Array.isArray(cond.any) && cond.any.length) {
      return inferLockReason(cond.any[0], kase);
    }
    const flags = asArr(cond.flag).concat(asArr(cond.all));
    const noneFlags = asArr(cond.noflag).concat(asArr(cond.none));
    if (flags.includes("p_runway_strong") && noneFlags.includes("p_has_dependents")) {
      return { code: "need_runway_no_dep", minVal: 0 };
    }
    if (flags.includes("p_runway_strong") || flags.includes("strong_savings") || flags.includes("strong_starting_runway") || (cond.profile && (cond.profile.runwayBand === "long" || cond.profile.savings === "high" || cond.profile.runway_months === "long"))) {
      return { code: "need_runway", minVal: 0 };
    }
    if (noneFlags.includes("p_has_dependents") || noneFlags.includes("p_runway_tight")) {
      return { code: "need_low_obligations", minVal: 0 };
    }
    if (flags.includes("p_network_strong") || flags.includes("has_cofounder") || (cond.profile && (cond.profile.networkStrength === "strong" || cond.profile.cofounder === "aligned"))) {
      return { code: "need_network", minVal: 0 };
    }
    if (cond.min) {
      const indId = Object.keys(cond.min)[0];
      const ind = (kase && kase.indicators || []).find((x) => x.id === indId);
      return { code: "need_min", indId, indLabel: ind ? ind.label : indId, minVal: cond.min[indId] };
    }
    return { code: "need_condition", minVal: 0 };
  }

  function classifyIndicator(ind) {
    const id = String((ind && ind.id) || "");
    const icon = String((ind && ind.icon) || "");
    if (icon === "wallet" || /cash|runway|savings|money|buffer|funding|cashflow|revenue|fortress|debt|income/i.test(id)) return "financial";
    if (icon === "heart" || icon === "clock" || /wellbeing|health|time|capacity|pressure|harmony|marriage|family|care|freedom|sleep/i.test(id)) return "wellbeing";
    if (icon === "briefcase" || icon === "trending" || /career|momentum|stability|board|reputation|leverage|control|skill|readiness|validation|network/i.test(id)) return "career";
    return "other";
  }

  function scaleDeltasWithProfile(run, kase, rawDeltas) {
    const out = Object.assign({}, rawDeltas || {});
    const adjustments = [];
    const flags = run.flags || [];
    if (!flags.some((f) => f.startsWith("p_"))) return { deltas: out, adjustments };

    const indMap = Object.fromEntries(((kase && kase.indicators) || []).map((i) => [i.id, i]));
    const tightRunway = flags.includes("p_runway_tight") || flags.includes("p_has_debt");
    const strongRunway = flags.includes("p_runway_strong");
    const hasDeps = flags.includes("p_has_dependents");
    const lowRisk = flags.includes("p_risk_low");

    for (const [indId, rawVal] of Object.entries(out)) {
      const v = Number(rawVal || 0);
      if (v >= 0) continue;
      const cls = classifyIndicator(indMap[indId] || { id: indId });
      let adj = v;
      let reasonCode = null;
      if (cls === "financial" && tightRunway && v <= -3) {
        adj = Math.round(v * 1.35);
        reasonCode = "tight_runway_hit";
      } else if (cls === "financial" && strongRunway && !tightRunway) {
        adj = Math.min(-1, Math.round(v * 0.75));
        reasonCode = "strong_runway_cushion";
      } else if (cls === "wellbeing" && hasDeps && v <= -3) {
        adj = Math.round(v * 1.25);
        reasonCode = "dependents_strain";
      } else if ((cls === "career" || cls === "wellbeing") && lowRisk && v <= -4) {
        adj = Math.round(v * 1.2);
        reasonCode = "low_risk_sensitivity";
      }
      if (reasonCode && adj !== v) {
        out[indId] = adj;
        adjustments.push({ indId, base: v, adjusted: adj, reasonCode });
      }
    }
    return { deltas: out, adjustments };
  }

  function nnMatchesIndicator(nnId, indId, cls) {
    if (nnId === "financial_floor") return cls === "financial";
    if (nnId === "health_sleep") return cls === "wellbeing" || /health|wellbeing|sleep|energy/i.test(indId);
    if (nnId === "family_time") return /family|care|time|marriage|harmony|parent/i.test(indId);
    if (nnId === "relationship_trust") return /marriage|relation|partner|harmony|trust/i.test(indId);
    if (nnId === "integrity_ethics") return /compliance|safety|ethics|integrity|trust|reputation|board/i.test(indId);
    if (nnId === "autonomy") return /freedom|options|autonomy|control|leverage/i.test(indId);
    return false;
  }

  const CANONICAL_NN_IDS = ["family_time", "health_sleep", "integrity_ethics", "financial_floor", "autonomy", "relationship_trust"];

  function mapBoundaryToNnIds(text, candidateNns) {
    const raw = String(text || "").trim();
    if (!raw) return [];
    if (CANONICAL_NN_IDS.includes(raw)) return [raw];
    const hits = [];
    const add = (id) => { if (!hits.includes(id)) hits.push(id); };
    if (/family|loved ones|marriage|spouse|parent|child|home|家人|陪伴|婚姻|家庭|配偶|父母|người thân|gia đình|hôn nhân/i.test(raw)) add("family_time");
    if (/trust|relationship|partner|loyal|betray|honest|secret|信任|关系|伴侣|坦诚|背叛|niềm tin|quan hệ|bạn đời/i.test(raw)) add("relationship_trust");
    if (/integrity|ethic|moral|audit|compliance|principle|truth|原则|诚信|道德|审计|合规|nguyên tắc|đạo đức|chính trực/i.test(raw)) add("integrity_ethics");
    if (/financial|money|savings|floor|runway|cash|bankrupt|debt|财务|资金|储蓄|现金|破产|tài chính|tiền|tiết kiệm/i.test(raw)) add("financial_floor");
    if (/health|sleep|burnout|rest|mental|wellbeing|健康|睡眠|熬夜|身心|sức khỏe|giấc ngủ/i.test(raw)) add("health_sleep");
    if (/autonomy|freedom|control|independent|agency|自主|自由|控制权|独立|tự quyết|tự do|kiểm soát/i.test(raw)) add("autonomy");
    const cands = asArr(candidateNns);
    if (cands.length) {
      const shared = hits.filter((id) => cands.includes(id));
      if (shared.length) return shared;
    }
    return hits;
  }

  function precheckChoiceConflict(kase, run, choice) {
    const nns = (run && run.profile && run.profile.protect && run.profile.protect.nonNegotiables) || [];
    if (!choice) return [];
    const hits = new Set();
    for (const t of asArr(choice.threatens)) {
      if (nns.includes(t)) hits.add(t);
    }
    if (choice.testsBoundary) {
      for (const bId of mapBoundaryToNnIds(choice.testsBoundary, nns)) {
        if (!nns.length || nns.includes(bId)) hits.add(bId);
      }
    }
    if (!nns.length) return [...hits];
    const indMap = Object.fromEntries(((kase && kase.indicators) || []).map((i) => [i.id, i]));
    const hasDeps = (run.flags || []).includes("p_has_dependents");
    const pools = [choice.deltas || {}].concat((choice.outcomes || []).map((o) => o.deltas || {}));
    for (const dObj of pools) {
      for (const [indId, val] of Object.entries(dObj)) {
        const v = Number(val || 0);
        if (v >= 0) continue;
        const cls = classifyIndicator(indMap[indId] || { id: indId });
        for (const nnId of nns) {
          const thresh = (nnId === "family_time" && hasDeps && /time|care|family/i.test(indId)) ? -6 : -8;
          if (v <= thresh && nnMatchesIndicator(nnId, indId, cls)) hits.add(nnId);
        }
      }
    }
    return [...hits];
  }

  function detectNonNegotiableConflicts(kase, next, ev, choice, pickedOutcome, combinedDeltas, adjustments) {
    const nns = (next && next.profile && next.profile.protect && next.profile.protect.nonNegotiables) || [];
    const boundaryText = String((choice && choice.testsBoundary) || "").trim();
    if (!nns.length && !boundaryText) return [];
    const stepIdx = next.history.length;
    const indMap = Object.fromEntries(((kase && kase.indicators) || []).map((i) => [i.id, i]));
    const hasDeps = (next.flags || []).includes("p_has_dependents");
    const boundaryIds = boundaryText ? mapBoundaryToNnIds(boundaryText, nns) : [];
    const explicit = new Set(asArr(choice.threatens).concat(asArr(pickedOutcome && pickedOutcome.threatens)).concat(boundaryIds));
    const found = new Map();

    for (const nnId of nns) {
      let triggered = explicit.has(nnId);
      let crossed = false;
      for (const [indId, ind] of Object.entries(indMap)) {
        if (!nnMatchesIndicator(nnId, indId, classifyIndicator(ind))) continue;
        const d = Number(combinedDeltas[indId] || 0);
        const postVal = Number(next.vars[indId] ?? 50);
        const thresh = (nnId === "family_time" && hasDeps && /time|care|family/i.test(indId)) ? -6 : -8;
        if (d <= thresh || (d < 0 && postVal < 35)) {
          triggered = true;
          if (postVal < 35 || d <= -10) crossed = true;
        }
      }
      if (triggered) {
        found.set(nnId, {
          step: stepIdx,
          eventId: next.eventId,
          choiceId: choice.id,
          choiceLabel: choice.label,
          nnId,
          severity: crossed ? "crossed" : "strained",
        });
      }
    }

    if (boundaryText) {
      if (boundaryIds.length) {
        for (const bId of boundaryIds) {
          if (!found.has(bId)) {
            found.set(bId, {
              step: stepIdx,
              eventId: next.eventId,
              choiceId: choice.id,
              choiceLabel: choice.label,
              nnId: bId,
              severity: "strained",
            });
          }
        }
      } else if (found.size === 0) {
        found.set(boundaryText, {
          step: stepIdx,
          eventId: next.eventId,
          choiceId: choice.id,
          choiceLabel: choice.label,
          nnId: boundaryText,
          label: boundaryText,
          severity: "strained",
        });
      }
    }

    const list = [...found.values()];
    if (list.length) {
      next.nonNegotiableConflicts = next.nonNegotiableConflicts || [];
      if (!next.flags.includes("nn_conflict_occurred")) next.flags.push("nn_conflict_occurred");
      for (const c of list) {
        next.nonNegotiableConflicts.push(c);
        if (c.severity === "crossed" && !next.flags.includes("nn_crossed_" + c.nnId)) {
          next.flags.push("nn_crossed_" + c.nnId);
        }
      }
      const wInd = ((kase && kase.indicators) || []).find((i) => classifyIndicator(i) === "wellbeing");
      if (wInd && wInd.id in next.vars) {
        const beforeW = Number(combinedDeltas[wInd.id] || 0);
        next.vars[wInd.id] = clamp(next.vars[wInd.id] - 3);
        combinedDeltas[wInd.id] = beforeW - 3;
        adjustments.push({ indId: wInd.id, base: beforeW, adjusted: beforeW - 3, reasonCode: "non_negotiable_tension" });
      }
    }
    return list;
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
        const have = resolveProfileField(prof, k);
        if (!arr(c.profile[k]).some((v) => have.includes(v))) return false;
      }
    }
    if (c.nonNegotiable) {
      const nns = (run.profile && run.profile.protect && run.profile.protect.nonNegotiables) || [];
      if (!arr(c.nonNegotiable).some((v) => nns.includes(v))) return false;
    }
    return true;
  }

  function eventById(kase, id) {
    const e = kase.events[id];
    if (!e) throw new Error("unknown event " + id);
    return e;
  }

  const SUPPORTED_ENGINE_LANGS = ["en", "zh", "vi", "id", "ja", "ko", "es", "fr", "de"];
  function inferCaseLang(kase, overrideLang) {
    const ov = String(overrideLang || "").trim().toLowerCase().split("-")[0];
    if (ov && SUPPORTED_ENGINE_LANGS.includes(ov)) return ov;
    const kl = kase && String(kase.lang || "").trim().toLowerCase().split("-")[0];
    if (kl && SUPPORTED_ENGINE_LANGS.includes(kl)) return kl;
    const sample = String((kase && (kase.title || "")) + " " + (kase && (kase.blurb || "")));
    if (/[\u3040-\u30ff]/.test(sample)) return "ja";
    if (/[\uac00-\ud7af]/.test(sample)) return "ko";
    if (/[\u4e00-\u9fff]/.test(sample)) return "zh";
    if (/[ăâđêôơưĂÂĐÊÔƠƯảẩẫậắằẳẵặẻểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỷỹỵ]/.test(sample)) return "vi";
    return "en";
  }

  function isRealScenarioForCalibration(kase) {
    if (!kase || typeof kase !== "object") return false;
    return Boolean(
      (Array.isArray(kase.profile) && kase.profile.length > 0) ||
      kase.stakesProfile ||
      kase.cat ||
      kase.v10_spotlight ||
      kase.v9_bespoke
    );
  }

  function applyBaselineProfilePressure(kase, prof, vars, flags) {
    const calibration = [];
    if (!hasMeaningfulProfile(prof) || !isRealScenarioForCalibration(kase)) return calibration;
    if (Array.isArray(kase.profileEffects) && kase.profileEffects.length > 0) return calibration;

    const inds = (kase && Array.isArray(kase.indicators)) ? kase.indicators : [];
    if (!inds.length) return calibration;
    const finInds = inds.filter((i) => classifyIndicator(i) === "financial");
    const wellInds = inds.filter((i) => classifyIndicator(i) === "wellbeing");
    const carInds = inds.filter((i) => classifyIndicator(i) === "career");
    const otherInds = inds.filter((i) => classifyIndicator(i) === "other");

    const shift = (list, delta, reasonCode, capCount) => {
      const targets = (list && list.length ? list : [inds[0]]).slice(0, capCount || 2);
      for (const ind of targets) {
        if (!ind || !(ind.id in vars) || !delta) continue;
        const prev = vars[ind.id];
        const nextVal = Math.max(18, Math.min(86, Math.round(prev + delta)));
        if (nextVal !== prev) {
          vars[ind.id] = nextVal;
          calibration.push({ indId: ind.id, delta: nextVal - prev, reasonCode });
        }
      }
    };

    if (flags.includes("p_runway_tight")) {
      shift(finInds, -12, "tight_runway_start", 2);
      shift(wellInds, -4, "tight_runway_start", 1);
    } else if (flags.includes("p_runway_strong")) {
      shift(finInds, 12, "strong_runway_start", 2);
      shift(wellInds, 4, "strong_runway_start", 1);
    }

    if (flags.includes("p_has_dependents")) {
      shift(wellInds, -8, "dependents_start", 2);
      shift(finInds, -5, "dependents_start", 1);
    }
    if (flags.includes("p_has_debt")) {
      shift(finInds, -7, "debt_start", 1);
    }
    if (flags.includes("p_network_strong")) {
      shift(carInds.length ? carInds : otherInds, 8, "strong_network_start", 2);
    } else if (prof.have && prof.have.networkStrength === "limited") {
      shift(carInds.length ? carInds : otherInds, -6, "limited_network_start", 1);
    }

    if (flags.includes("p_risk_high")) {
      shift(carInds, 5, "high_risk_posture", 1);
      shift(otherInds, -3, "high_risk_posture", 1);
    } else if (flags.includes("p_risk_low")) {
      shift(wellInds.length ? wellInds : otherInds, 4, "cautious_posture", 1);
      shift(carInds, -3, "cautious_posture", 1);
    }

    // Calibrate scenario-specific select answers when present
    for (const fl of kase.profile || []) {
      if (!fl || fl.type !== "select" || !Array.isArray(fl.options) || fl.options.length < 2) continue;
      if (["savings", "runway_months", "savings_band", "risk", "risk_tolerance"].includes(fl.id)) continue;
      const ans = prof[fl.id];
      if (!ans || ans === "prefer_not") continue;
      const idx = fl.options.findIndex((o) => o && o[0] === ans);
      if (idx === 0) {
        shift(otherInds.length ? otherInds : carInds, 5, "scenario_dossier_stance", 1);
      } else if (idx === fl.options.length - 1) {
        shift(otherInds.length ? otherInds : carInds, -5, "scenario_dossier_stance", 1);
      }
    }
    return calibration;
  }

  function buildProfileCushionChoice(kase, baseChoices, stepIdx) {
    const L = inferCaseLang(kase);
    const inds = (kase && Array.isArray(kase.indicators)) ? kase.indicators : [];
    const finInd = inds.find((i) => classifyIndicator(i) === "financial") || inds[0];
    const carInd = inds.find((i) => classifyIndicator(i) === "career") || inds[inds.length - 1] || inds[0];
    const wellInd = inds.find((i) => classifyIndicator(i) === "wellbeing") || inds[1] || inds[0];
    const templateChoice = baseChoices[baseChoices.length - 1] || baseChoices[0];
    const deltas = {};
    if (finInd) deltas[finInd.id] = -3;
    if (carInd && carInd.id !== (finInd && finInd.id)) deltas[carInd.id] = 6;
    if (wellInd && wellInd.id !== (finInd && finInd.id) && wellInd.id !== (carInd && carInd.id)) deltas[wellInd.id] = 4;

    const copy = L === "zh" ? {
      label: "动用充裕储备设立可撤回的隔离试点",
      tradeoff: "消耗少量资金储备，在锁死长期承诺前换取安全验证窗口。",
      outTitle: "缓冲试点稳住了主动权",
      outText: "充裕的储备与较低的家庭牵绊让你得以先行小范围试探，不必在第一轮压力下仓促押上全部退路。",
    } : L === "vi" ? {
      label: "Dùng quỹ dự phòng vững mở bước thử nghiệm có rào chắn",
      tradeoff: "Chi một phần đệm tài chính để kiểm chứng điều khoản trước khi khóa cam kết.",
      outTitle: "Gói thử nghiệm giữ vững thế chủ động",
      outText: "Nhờ quỹ dự phòng dày và ít gánh nặng phụ thuộc, bạn mở được giai đoạn kiểm chứng an toàn trước khi đặt cược toàn bộ.",
    } : {
      label: "Deploy reserve cushion for a ring-fenced trial",
      tradeoff: "Spends a small slice of personal buffer to test terms before irreversible lock-in.",
      outTitle: "Ring-fenced trial preserves leverage",
      outText: "Your strong savings cushion and unencumbered bandwidth let you structure a reversible milestone instead of gambling blind.",
    };

    const nextTarget = Array.isArray(templateChoice.outcomes) && templateChoice.outcomes.length
      ? templateChoice.outcomes[0].next
      : templateChoice.next;

    return {
      id: "c_prof_cushion",
      label: copy.label,
      tradeoff: copy.tradeoff,
      if: {
        any: [
          { all: ["p_runway_strong"], none: ["p_has_dependents"] },
          { all: ["p_runway_strong", "p_network_strong"] },
        ],
      },
      lockReason: { code: "need_runway_no_dep", minVal: 0 },
      deltas,
      zone: templateChoice.zone || "office_tower",
      action: templateChoice.action || "read_contract",
      mood: templateChoice.mood || "day",
      actorMode: templateChoice.actorMode || "solo",
      prop: templateChoice.prop || "contract",
      artEnv: templateChoice.artEnv || "",
      artObj: templateChoice.artObj || "",
      outcomes: [
        {
          id: `prof_cush_${stepIdx}_o1`,
          title: copy.outTitle,
          text: copy.outText,
          baseWeight: 100,
          band: "high",
          provenanceLevel: 4,
          deltas: {},
          modifiers: [],
          next: nextTarget,
        },
      ],
      next: nextTarget,
    };
  }

  function resolveEvent(kase, id, run) {
    const base = eventById(kase, id);
    let out = base;
    for (const v of base.variants || []) {
      if (holds(v.if, run, kase)) { out = Object.assign({}, base, v); break; }
    }
    const resolved = Object.assign({}, out, {
      id: base.id || id,
      variantId: out === base ? null : out.id,
      choices: Array.isArray(out.choices) ? out.choices.map((c) => Object.assign({}, c)) : [],
    });

    if (run && hasMeaningfulProfile(run.profile) && isRealScenarioForCalibration(kase)) {
      const stepIdx = Array.isArray(run.history) ? run.history.length : 0;
      const isCustomBranchEv = String(id || "").startsWith("CP");

      // 1. Expose profile-gated strategic cushion option on opening/pivotal scenes without authored c.if
      if (
        !isCustomBranchEv &&
        (stepIdx === 0 || stepIdx === 2) &&
        resolved.choices.length >= 2 &&
        resolved.choices.length <= 3 &&
        !resolved.choices.some((c) => c && c.if)
      ) {
        resolved.choices.push(buildProfileCushionChoice(kase, resolved.choices, stepIdx));
      }

      // 2. Ensure mid-game scenes actively test stated Non-Negotiables even when indicator IDs are domain-specific
      const nns = (run.profile && run.profile.protect && Array.isArray(run.profile.protect.nonNegotiables))
        ? run.profile.protect.nonNegotiables
        : [];
      if (stepIdx >= 1 && nns.length > 0 && resolved.choices.length >= 2) {
        const anyExistingConflict = resolved.choices.some((c) => precheckChoiceConflict(kase, run, c).length > 0);
        if (!anyExistingConflict) {
          const targetNn = nns[(stepIdx - 1) % nns.length];
          const L = inferCaseLang(kase);
          const LPack = resolveReceiptLangPack(kase, { lang: L });
          const nnHuman = localizedNnName(LPack, targetNn, "");
          let pickIdx = 0;
          let worstScore = Infinity;
          resolved.choices.forEach((c, ci) => {
            if (c.id === "c_prof_cushion") return;
            const negSum = Object.values(c.deltas || {}).reduce((s, v) => s + (Number(v) < 0 ? Number(v) : 0), 0);
            if (negSum < worstScore) { worstScore = negSum; pickIdx = ci; }
          });
          const ch = Object.assign({}, resolved.choices[pickIdx]);
          ch.threatens = [...asArr(ch.threatens), targetNn];
          ch.testsBoundary = targetNn;
          if (!ch.severityNote) {
            ch.severityNote = L === "zh"
              ? `该高压推进会直接挤压你设定的底线：${nnHuman}`
              : L === "vi"
              ? `Bước đi dồn ép này chạm trực tiếp vào giới hạn của bạn: ${nnHuman}`
              : `Pushing this high-commitment move squeezes your stated boundary: ${nnHuman}`;
          }
          resolved.choices[pickIdx] = ch;
        }
      }
    }
    return resolved;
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
    const prof = normalizeProfile(profile, kase);

    if (hasMeaningfulProfile(prof)) {
      const addF = (f) => { if (f && !flags.includes(f)) flags.push(f); };
      const rw = prof.have && prof.have.runwayBand;
      const rwx = prof.have && prof.have.runwayMonthsExact;
      if (rw === "short" || rwx === "lt1" || rwx === "1_3") addF("p_runway_tight");
      if (rw === "long" || rwx === "12_plus") addF("p_runway_strong");
      const obls = (prof.have && prof.have.obligations) || [];
      const stakes = (prof.protect && prof.protect.stakes) || [];
      if (obls.includes("dependents") || obls.includes("caregiving") || stakes.includes("family_duty")) addF("p_has_dependents");
      if (obls.includes("debt")) addF("p_has_debt");
      if (obls.includes("contract_lock")) addF("p_has_contract_lock");
      if (prof.have && prof.have.networkStrength === "strong") addF("p_network_strong");
      if (prof.have && prof.have.networkStrength === "limited") addF("p_network_limited");
      if (prof.trade && prof.trade.riskTolerance === "low") addF("p_risk_low");
      if (prof.trade && prof.trade.riskTolerance === "high") addF("p_risk_high");
      for (const nn of (prof.protect && prof.protect.nonNegotiables) || []) addF("p_nn_" + nn);
      if (prof.gain && prof.gain.horizon === "immediate") addF("p_horizon_immediate");
      if (prof.gain && prof.gain.horizon === "long_term") addF("p_horizon_long");
    }

    // Apply baseline profile calibration effects if defined on the case
    const tempRun = { pathId, profile: prof, vars, flags, statusMap, worldContext, history: [] };
    for (const pe of kase.profileEffects || []) {
      if (holds(pe.if, tempRun, kase)) {
        for (const k in pe.deltas || {}) if (k in vars) vars[k] = clamp(vars[k] + pe.deltas[k]);
        for (const f of pe.flags || []) if (!flags.includes(f)) flags.push(f);
        if (pe.setStatus) Object.assign(statusMap, pe.setStatus);
      }
    }

    // Universal starting pressure calibration for scenarios without explicit profileEffects
    const profileCalibration = applyBaselineProfilePressure(kase, prof, vars, flags);

    const now = Date.now();
    const runObj = {
      id: newId(),
      caseId: kase.id,
      pathId,
      mode,
      seed,
      worldSeed,
      worldContext,
      probModelVersion: kase.probModelVersion || MODEL_VERSION,
      profile: prof,
      profileSummary: buildProfileSummary(prof),
      profileCalibration,
      illustrativeDefaults: !hasMeaningfulProfile(prof),
      nonNegotiableConflicts: [],
      stress,
      status: "active",
      eventId: path.start_event,
      vars,
      startVars: Object.assign({}, vars),
      statusMap,
      flags,
      delayedQueue: [],
      history: [],
      returnTo: null,
      endingId: null,
      branch: opts.branch || null,
      parentRunId: opts.parentRunId || (opts.branch && opts.branch.parentRunId) || null,
      createdAt: now,
      updatedAt: now,
    };
    runObj.memoryState = buildInitialMemoryState(kase, path, prof, worldContext, vars);
    return runObj;
  }

  // ---------- Slice 3: Deterministic Memory & Consistency Tracker ----------
  function normMemText(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function pushUniqueFact(list, entry, cap) {
    const txt = String(entry && entry.text || "").trim();
    if (!txt) return;
    const key = normMemText(txt);
    if (list.some((x) => normMemText(x && x.text) === key)) return;
    list.push(entry);
    if (cap && list.length > cap) list.splice(0, list.length - cap);
  }

  function computeRemainingBufferLabel(kase, vars, prof) {
    const inds = (kase && kase.indicators) || [];
    const fin = inds.find((i) => classifyIndicator(i) === "financial") || inds[0];
    const finPart = fin && vars && vars[fin.id] !== undefined ? `${fin.label || fin.id}: ${vars[fin.id]}/100` : "";
    const rw = prof && prof.have && prof.have.runwayBand;
    const rwPart = rw && rw !== "prefer_not" ? `runway=${rw}` : "";
    return [rwPart, finPart].filter(Boolean).join(", ");
  }

  function buildInitialMemoryState(kase, path, prof, worldContext, vars) {
    const initVars = Object.assign({}, vars || {});
    const netDelta = {};
    for (const k of Object.keys(initVars)) netDelta[k] = 0;

    const revealedFacts = [];
    const expFacts = (kase && kase.stakesProfile && Array.isArray(kase.stakesProfile.explicitFacts))
      ? kase.stakesProfile.explicitFacts
      : [];
    expFacts.forEach((f, idx) => {
      pushUniqueFact(revealedFacts, { id: "f_init_" + idx, step: -1, source: "intake", level: 1, text: String(f) }, 24);
    });
    if (prof && prof.have && prof.have.runwayBand && prof.have.runwayBand !== "prefer_not") {
      pushUniqueFact(revealedFacts, { id: "f_rw", step: -1, source: "profile", level: 1, text: "Runway: " + prof.have.runwayBand }, 24);
    }
    for (const ob of asArr(prof && prof.have && prof.have.obligations)) {
      if (ob !== "prefer_not") {
        pushUniqueFact(revealedFacts, { id: "f_obl_" + ob, step: -1, source: "profile", level: 1, text: "Obligation: " + ob.replace(/_/g, " ") }, 24);
      }
    }

    return {
      version: 1,
      initialSnapshot: {
        pathId: path ? path.id : "",
        pathTitle: (path && path.title) || (path && path.id) || "",
        runwayBand: (prof && prof.have && prof.have.runwayBand) || "",
        obligations: asArr(prof && prof.have && prof.have.obligations).slice(),
        nonNegotiables: asArr(prof && prof.protect && prof.protect.nonNegotiables).slice(),
        worldContext: Object.assign({}, worldContext || {}),
        vars: Object.assign({}, initVars),
      },
      remainingBuffer: computeRemainingBufferLabel(kase, initVars, prof),
      revealedFacts,
      commitments: [],
      characterStances: {},
      blindSpots: [],
      turningPoints: [],
      resourceLedger: {
        initial: Object.assign({}, initVars),
        current: Object.assign({}, initVars),
        netDelta,
        majorShifts: [],
      },
      priorTurnsSummary: "",
    };
  }

  function applyStepToMemory(ms, kase, runState, stepIdx, ev, choice, pickedOutcome, combinedDeltas, triggeredDelayed, stepConflicts, shock) {
    if (!ms || !choice) return ms;
    const evId = (ev && ev.id) || runState.eventId || ("s" + stepIdx);

    // 1. Commitments (deterministic, deduplicated by step)
    ms.commitments = (ms.commitments || []).filter((c) => c.step !== stepIdx);
    ms.commitments.push({
      step: stepIdx,
      eventId: evId,
      choiceId: choice.id,
      label: choice.label,
      status: "active",
    });

    // 2. Revealed facts
    if (pickedOutcome && (pickedOutcome.text || pickedOutcome.title)) {
      pushUniqueFact(ms.revealedFacts, {
        id: `f_s${stepIdx}_${choice.id}`,
        step: stepIdx,
        source: "outcome",
        level: Number(pickedOutcome.provenanceLevel) || 4,
        text: pickedOutcome.text ? `${pickedOutcome.title || ""}: ${pickedOutcome.text}`.replace(/^:\s*/, "") : String(pickedOutcome.title),
      }, 24);
    }
    for (const td of triggeredDelayed || []) {
      if (td && (td.title || td.text)) {
        pushUniqueFact(ms.revealedFacts, {
          id: `f_del_s${stepIdx}_${td.sourceEventId || "x"}`,
          step: stepIdx,
          source: "delayed",
          level: 4,
          text: td.text || td.title,
        }, 24);
      }
    }
    if (ev && ev.why && ev.why.text) {
      pushUniqueFact(ms.revealedFacts, {
        id: `f_why_${evId}`,
        step: stepIdx,
        source: "evidence",
        level: 2,
        text: String(ev.why.text),
      }, 24);
    }

    // 3. Resource Ledger (always locked to numeric vars)
    const initVars = (ms.resourceLedger && ms.resourceLedger.initial) || runState.startVars || {};
    const curVars = Object.assign({}, runState.vars || {});
    const netDelta = {};
    for (const k of Object.keys(curVars)) {
      netDelta[k] = Number(curVars[k] || 0) - Number(initVars[k] ?? curVars[k] ?? 0);
    }
    ms.resourceLedger = ms.resourceLedger || { initial: Object.assign({}, initVars), current: curVars, netDelta, majorShifts: [] };
    ms.resourceLedger.current = curVars;
    ms.resourceLedger.netDelta = netDelta;
    ms.resourceLedger.majorShifts = ms.resourceLedger.majorShifts || [];
    for (const [indId, dv] of Object.entries(combinedDeltas || {})) {
      const n = Number(dv || 0);
      if (Math.abs(n) >= 6) {
        ms.resourceLedger.majorShifts.push({
          step: stepIdx,
          indId,
          delta: n,
          cause: (pickedOutcome && pickedOutcome.title) || choice.label,
        });
      }
    }
    if (ms.resourceLedger.majorShifts.length > 20) {
      ms.resourceLedger.majorShifts = ms.resourceLedger.majorShifts.slice(-20);
    }
    ms.remainingBuffer = computeRemainingBufferLabel(kase, curVars, runState.profile);

    // 4. Turning Points
    const totalMag = Object.values(combinedDeltas || {}).reduce((s, v) => s + Math.abs(Number(v || 0)), 0);
    const netImpact = Object.values(combinedDeltas || {}).reduce((s, v) => s + Number(v || 0), 0);
    const aiTp = !!(ev && ev.causalNode && ev.causalNode.stage === "turning_point");
    if (shock || (stepConflicts && stepConflicts.length > 0) || totalMag >= 15 || (ev && ev.turningPoint) || (pickedOutcome && pickedOutcome.turningPoint) || aiTp) {
      const kind = shock ? "shock" : (stepConflicts && stepConflicts.length) ? "boundary_crossed" : aiTp ? "ai_turning_point" : "major_shift";
      if (!(ms.turningPoints || []).some((tp) => tp.step === stepIdx)) {
        ms.turningPoints.push({
          step: stepIdx,
          eventId: evId,
          title: (ev && ev.title) || evId,
          choiceLabel: choice.label,
          kind,
          irreversible: !!(ev && ev.causalNode && ev.causalNode.irreversible) || (stepConflicts || []).some((c) => c.severity === "crossed"),
          warningSign: (ev && ev.causalNode && ev.causalNode.warningSign) || "",
          netImpact,
        });
      }
    }

    // 5. Blind Spots
    const rawBs = (pickedOutcome && (pickedOutcome.blindSpotRevealed || pickedOutcome.blindSpot))
      || choice.blindSpot
      || (ev && (ev.blindSpotRevealed || ev.blindSpot));
    const pushBs = (bsObj, fallbackCat, fallbackLvl) => {
      if (!bsObj) return;
      const txt = typeof bsObj === "string" ? bsObj : (bsObj.insight || bsObj.text || bsObj.title || "");
      if (!txt) return;
      const key = normMemText(txt);
      if ((ms.blindSpots || []).some((x) => normMemText(x.text) === key)) return;
      ms.blindSpots.push({
        step: stepIdx,
        eventId: evId,
        topic: (typeof bsObj === "object" && (bsObj.topic || bsObj.title)) || fallbackCat,
        category: (typeof bsObj === "object" && (bsObj.category || bsObj.surfacedVia)) || fallbackCat,
        text: txt,
        level: Number(typeof bsObj === "object" && bsObj.provenanceLevel) || fallbackLvl,
      });
    };
    if (rawBs) pushBs(rawBs, "timing", 2);
    else if (stepConflicts && stepConflicts.length) pushBs({ title: "Boundary pressure", insight: `Choice strained protected boundary: ${stepConflicts[0].label || stepConflicts[0].nnId}` }, "boundary", 2);
    else if (triggeredDelayed && triggeredDelayed.length) pushBs({ title: triggeredDelayed[0].title || "Delayed ripple", insight: triggeredDelayed[0].text || triggeredDelayed[0].title }, "timing", 3);

    // 6. Character Stances
    const cp = (pickedOutcome && pickedOutcome.characterPerspective) || (ev && ev.characterPerspective);
    if (cp && cp.speaker) {
      const spKey = String(cp.speaker).trim();
      const prev = ms.characterStances[spKey] || {
        name: spKey,
        role: cp.role || "Counterparty",
        stance: "cautious",
        trust: 50,
        incentive: cp.incentive || "",
        lastReaction: "",
        knownFacts: [],
      };
      let trustDelta = 0;
      for (const [indId, dv] of Object.entries(combinedDeltas || {})) {
        if (/trust|relation|marriage|harmony|board|family/i.test(indId)) trustDelta += Number(dv || 0);
      }
      if (stepConflicts && stepConflicts.length) trustDelta -= 6;
      const nextTrust = clamp((prev.trust ?? 50) + trustDelta);
      const stanceLabel = nextTrust >= 65 ? "allied" : nextTrust >= 45 ? "cautious" : nextTrust >= 30 ? "strained" : "opposed";
      const kf = prev.knownFacts ? prev.knownFacts.slice() : [];
      if (!kf.includes(choice.label)) kf.push(choice.label);
      ms.characterStances[spKey] = {
        name: spKey,
        role: cp.role || prev.role,
        stance: cp.stance || stanceLabel,
        trust: nextTrust,
        incentive: cp.incentive || prev.incentive,
        lastReaction: cp.reactionToPrior || cp.quote || cp.stance || prev.lastReaction,
        knownFacts: kf.slice(-6),
      };
    }

    // 7. Prior turns summary
    const turnLine = `${choice.label}${pickedOutcome && pickedOutcome.title ? " -> " + pickedOutcome.title : ""}`;
    const prevLines = ms.priorTurnsSummary ? ms.priorTurnsSummary.split(" | ").filter(Boolean) : [];
    prevLines.push(turnLine);
    ms.priorTurnsSummary = prevLines.slice(-4).join(" | ");
    return ms;
  }

  function ensureMemoryState(kase, run) {
    if (!run || typeof run !== "object") return null;
    if (run.memoryState && typeof run.memoryState === "object" && run.memoryState.version === 1 && run.memoryState.resourceLedger) {
      const ms = run.memoryState;
      ms.revealedFacts = Array.isArray(ms.revealedFacts) ? ms.revealedFacts : [];
      ms.commitments = Array.isArray(ms.commitments) ? ms.commitments : [];
      ms.characterStances = (ms.characterStances && typeof ms.characterStances === "object") ? ms.characterStances : {};
      ms.blindSpots = Array.isArray(ms.blindSpots) ? ms.blindSpots : [];
      ms.turningPoints = Array.isArray(ms.turningPoints) ? ms.turningPoints : [];
      return ms;
    }
    const path = (kase && kase.paths && kase.paths.find((p) => p.id === run.pathId)) || { id: run.pathId || "", title: run.pathId || "" };
    const ms = buildInitialMemoryState(kase, path, run.profile || {}, run.worldContext || {}, run.startVars || run.vars || {});
    for (let i = 0; i < (run.history || []).length; i++) {
      const h = run.history[i];
      const ev = (kase && kase.events && kase.events[h.eventId]) || { id: h.eventId, title: h.eventId, choices: [] };
      const ch = (ev.choices || []).find((c) => c.id === h.choiceId) || { id: h.choiceId, label: h.label || h.choiceId };
      const po = h.outcomeId ? { id: h.outcomeId, title: h.outcomeTitle, text: h.outcomeText } : null;
      const tmpRun = { vars: h.after || run.vars, startVars: run.startVars, profile: run.profile, eventId: h.eventId };
      applyStepToMemory(ms, kase, tmpRun, h.step ?? i, ev, ch, po, h.deltas || {}, h.triggeredDelayed || [], h.nonNegotiableConflicts || [], !!h.shock);
    }
    run.memoryState = ms;
    return ms;
  }

  function summarizeMemoryForAI(kase, run) {
    const ms = ensureMemoryState(kase, run);
    if (!ms) return null;
    const stancesOut = {};
    for (const [k, v] of Object.entries(ms.characterStances || {})) {
      if (v && typeof v === "object") {
        stancesOut[v.name || k] = `${v.role ? v.role + ": " : ""}${v.stance || "cautious"} (trust ${v.trust ?? 50})`.slice(0, 140);
      } else if (typeof v === "string") {
        stancesOut[k] = v;
      }
    }
    return {
      remainingBuffer: ms.remainingBuffer || computeRemainingBufferLabel(kase, run.vars, run.profile),
      revealedFacts: (ms.revealedFacts || []).slice(-6).map((f) => (typeof f === "string" ? f : f.text)).filter(Boolean),
      characterStances: stancesOut,
      commitments: (ms.commitments || []).slice(-6).map((c) => (typeof c === "string" ? c : c.label)).filter(Boolean),
      priorTurnsSummary: ms.priorTurnsSummary || "",
      blindSpots: (ms.blindSpots || []).slice(-5).map((b) => (typeof b === "string" ? b : b.text)).filter(Boolean),
      turningPoints: (ms.turningPoints || []).slice(-4).map((t) => `${t.title || t.eventId}: ${t.choiceLabel || ""}`).filter(Boolean),
      nonNegotiableConflicts: (run.nonNegotiableConflicts || []).slice(-6).map((c) => ({
        nnId: c.nnId,
        label: c.label || c.nnId,
        severity: c.severity || "strained",
        choiceLabel: c.choiceLabel || "",
      })),
      resourceLedger: {
        initial: Object.assign({}, (ms.resourceLedger && ms.resourceLedger.initial) || {}),
        current: Object.assign({}, run.vars || {}),
        netDelta: Object.assign({}, (ms.resourceLedger && ms.resourceLedger.netDelta) || {}),
      },
    };
  }

  function updateMemoryFromAI(kase, run, ev, beat) {
    if (!run) return null;
    const ms = ensureMemoryState(kase, run);
    const stepIdx = Math.max(0, (run.history || []).length - 1);
    const evId = (ev && ev.id) || run.eventId || ("s" + stepIdx);

    const bs = (ev && ev.blindSpotRevealed) || (beat && beat.blindSpotRevealed);
    if (bs && (bs.insight || bs.text || bs.title)) {
      const txt = String(bs.insight || bs.text || bs.title).trim();
      const key = normMemText(txt);
      if (txt && !(ms.blindSpots || []).some((x) => normMemText(x.text) === key)) {
        ms.blindSpots.push({
          step: stepIdx,
          eventId: evId,
          topic: bs.topic || bs.title || "overlooked_factor",
          category: bs.surfacedVia || bs.category || "event",
          text: txt,
          level: Number(bs.provenanceLevel) || 3,
        });
      }
      pushUniqueFact(ms.revealedFacts, { id: `f_ai_bs_${stepIdx}`, step: stepIdx, source: "ai", level: Number(bs.provenanceLevel) || 3, text: txt }, 24);
    }

    const cp = (ev && ev.characterPerspective) || (beat && beat.characterPerspective);
    if (cp && cp.speaker) {
      const spKey = String(cp.speaker).trim();
      const prev = ms.characterStances[spKey] || { name: spKey, role: cp.role || "Counterparty", stance: "cautious", trust: 50, incentive: "", lastReaction: "", knownFacts: [] };
      ms.characterStances[spKey] = {
        name: spKey,
        role: cp.role || prev.role,
        stance: cp.stance || prev.stance,
        trust: prev.trust ?? 50,
        incentive: cp.incentive || prev.incentive,
        lastReaction: cp.reactionToPrior || cp.quote || cp.stance || prev.lastReaction,
        knownFacts: prev.knownFacts || [],
      };
    }

    const aiMem = ev && ev.memoryState;
    if (aiMem && typeof aiMem === "object") {
      for (const rf of asArr(aiMem.revealedFacts)) {
        if (typeof rf === "string" && rf.trim()) {
          pushUniqueFact(ms.revealedFacts, { id: `f_srv_${stepIdx}_${ms.revealedFacts.length}`, step: stepIdx, source: "ai", level: 3, text: rf.trim() }, 24);
        }
      }
      if (aiMem.characterStances && typeof aiMem.characterStances === "object") {
        for (const [k, v] of Object.entries(aiMem.characterStances)) {
          if (typeof v === "string" && v.trim()) {
            const prev = ms.characterStances[k] || { name: k, role: "Counterparty", stance: v, trust: 50, incentive: "", lastReaction: v, knownFacts: [] };
            ms.characterStances[k] = Object.assign({}, prev, { stance: v.trim() });
          }
        }
      }
    }

    // Consistency guard: numeric resourceLedger.current MUST ALWAYS match run.vars!
    const initVars = (ms.resourceLedger && ms.resourceLedger.initial) || run.startVars || {};
    const curVars = Object.assign({}, run.vars || {});
    const netDelta = {};
    for (const k of Object.keys(curVars)) {
      netDelta[k] = Number(curVars[k] || 0) - Number(initVars[k] ?? curVars[k] ?? 0);
    }
    ms.resourceLedger.current = curVars;
    ms.resourceLedger.netDelta = netDelta;
    ms.remainingBuffer = computeRemainingBufferLabel(kase, curVars, run.profile);
    run.memoryState = ms;
    return ms;
  }

  function currentEvent(kase, run) {
    return run.status === "active" ? resolveEvent(kase, run.eventId, run) : null;
  }

  function visibleChoices(kase, run) {
    const ev = currentEvent(kase, run);
    return ev ? ev.choices.filter((c) => holds(c.if, run, kase)) : [];
  }

  function lockedChoices(kase, run) {
    const ev = currentEvent(kase, run);
    return ev ? ev.choices.filter((c) => !holds(c.if, run, kase)) : [];
  }

  function choiceAvailability(kase, run) {
    const ev = currentEvent(kase, run);
    if (!ev) return [];
    return (ev.choices || []).map((c) => {
      const available = holds(c.if, run, kase);
      return {
        choice: c,
        available,
        unlockedByProfile: Boolean(c.if && available && isProfileCondition(c.if)),
        lockReason: available ? null : (c.lockReason || inferLockReason(c.if, kase)),
      };
    });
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
    next.delayedQueue = Array.isArray(next.delayedQueue) ? next.delayedQueue : [];
    const stepIdx = next.history.length;
    const before = Object.assign({}, next.vars);

    // 0. Resolve any due delayed consequences from earlier choices
    const triggeredDelayed = [];
    const remainingDelayed = [];
    const delayedDeltas = {};
    for (const entry of next.delayedQueue) {
      if (entry.dueStep <= stepIdx) {
        if (holds(entry.if, next, kase)) {
          for (const k in entry.deltas || {}) {
            if (k in next.vars) {
              next.vars[k] = clamp(next.vars[k] + entry.deltas[k]);
              delayedDeltas[k] = (delayedDeltas[k] || 0) + entry.deltas[k];
            }
          }
          for (const f of entry.flags || []) if (!next.flags.includes(f)) next.flags.push(f);
          for (const f of entry.clear || []) next.flags = next.flags.filter((x) => x !== f);
          if (entry.setStatus) Object.assign(next.statusMap, entry.setStatus);
          triggeredDelayed.push({
            sourceEventId: entry.sourceEventId || null,
            sourceChoiceId: entry.sourceChoiceId || null,
            title: entry.title || "",
            text: entry.text || "",
            deltas: entry.deltas || {},
          });
        }
      } else {
        remainingDelayed.push(entry);
      }
    }
    next.delayedQueue = remainingDelayed;

    // 1. Apply immediate choice deltas (with profile severity scaling), flags, and status updates
    const rawChoiceDeltas = applyDeltasObj(next, kase, choice.deltas, choice.profileDeltas);
    const scChoice = scaleDeltasWithProfile(next, kase, rawChoiceDeltas);
    const choiceDeltas = scChoice.deltas;
    const profileAdjustments = scChoice.adjustments.slice();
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
    let pickedOutcome = null;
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
      pickedOutcome = picked;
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
      const rawOutDeltas = applyDeltasObj(next, kase, picked.deltas, picked.profileDeltas);
      const scOut = scaleDeltasWithProfile(next, kase, rawOutDeltas);
      outcomeDeltas = scOut.deltas;
      for (const a of scOut.adjustments) profileAdjustments.push(a);
      for (const k in outcomeDeltas) if (k in next.vars) next.vars[k] = clamp(next.vars[k] + outcomeDeltas[k]);
      for (const f of picked.flags || []) if (!next.flags.includes(f)) next.flags.push(f);
      for (const f of picked.clear || []) next.flags = next.flags.filter((x) => x !== f);
      if (picked.setStatus) Object.assign(next.statusMap, picked.setStatus);
      target = Array.isArray(picked.next) ? pickLegacyNext(kase, next, picked) : picked.next;
    } else {
      target = pickLegacyNext(kase, next, choice);
    }

    // 2.5. Enqueue any delayedEffects from choice or picked outcome
    const enqueueDelayed = (list) => {
      for (const d of list || []) {
        if (!d || typeof d !== "object") continue;
        const afterSteps = Math.max(1, Number(d.afterSteps || 2));
        next.delayedQueue.push({
          dueStep: stepIdx + afterSteps,
          sourceEventId: run.eventId,
          sourceChoiceId: choiceId,
          if: d.if || null,
          deltas: d.deltas || {},
          flags: arr(d.flags),
          clear: arr(d.clear),
          setStatus: d.setStatus || null,
          title: d.title || "",
          text: d.text || "",
        });
      }
    };
    enqueueDelayed(choice.delayedEffects);
    if (pickedOutcome) enqueueDelayed(pickedOutcome.delayedEffects);

    // Combined deltas for HUD / drivers
    const combinedDeltas = Object.assign({}, delayedDeltas);
    for (const k in choiceDeltas) combinedDeltas[k] = (combinedDeltas[k] || 0) + choiceDeltas[k];
    for (const k in outcomeDeltas) combinedDeltas[k] = (combinedDeltas[k] || 0) + outcomeDeltas[k];

    const stepConflicts = detectNonNegotiableConflicts(kase, next, ev, choice, pickedOutcome, combinedDeltas, profileAdjustments);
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
      delayedDeltas,
      triggeredDelayed,
      profileAdjustments,
      nonNegotiableConflicts: stepConflicts,
      before,
      after: Object.assign({}, next.vars),
      statusAfter: Object.assign({}, next.statusMap),
      probabilitySnapshot,
      stress: !!ev.stress,
    });

    next.memoryState = ensureMemoryState(kase, next);
    applyStepToMemory(
      next.memoryState,
      kase,
      next,
      stepIdx,
      ev,
      choice,
      pickedOutcome,
      combinedDeltas,
      triggeredDelayed,
      stepConflicts,
      shock
    );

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
      let r = startRun(kase, run.originPathId || run.pathId, run.profile, {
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
        if (h && h.isCustomPathFork) {
          r.vars = Object.assign({}, h.after || r.vars);
          r.statusMap = Object.assign({}, h.statusAfter || r.statusMap);
          if (Array.isArray(h.flagsAfter)) r.flags = h.flagsAfter.slice();
          r.history.push(JSON.parse(JSON.stringify(h)));
          r.eventId = h.nextEventId || r.eventId;
          r.customPathId = h.customPathId || r.customPathId;
          if (h.customPathPathId) {
            r.originPathId = r.originPathId || r.pathId;
            r.pathId = h.customPathPathId;
          }
          r.memoryState = ensureMemoryState(kase, r);
          applyStepToMemory(
            r.memoryState,
            kase,
            r,
            h.step,
            { id: h.eventId, title: h.outcomeTitle || h.label || "Custom branch" },
            { label: h.label || "" },
            { title: h.outcomeTitle || "" },
            h.deltas || {},
            [],
            h.nonNegotiableConflicts || [],
            false
          );
          r.updatedAt = Date.now();
        } else {
          r = choose(kase, r, h.choiceId, h.outcomeId ? { forceOutcomeId: h.outcomeId } : undefined);
        }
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
        for (const de of c.delayedEffects || []) {
          for (const k of Object.keys(de.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}/delayed: unknown indicator ${k}`);
        }
        if (!c.tradeoff) errs.push(`${id}/${c.id}: missing tradeoff`);
        if (Array.isArray(c.outcomes) && c.outcomes.length) {
          const hasUnconditional = c.outcomes.some((o) => !o.if);
          if (!hasUnconditional) errs.push(`${id}/${c.id}: outcome pool needs at least one unconditional fallback`);
          for (const o of c.outcomes) {
            if (!o.id || !o.title) errs.push(`${id}/${c.id}: outcome missing id/title`);
            if (!(Number(o.baseWeight) > 0)) errs.push(`${id}/${c.id}/${o.id}: baseWeight must be > 0`);
            for (const k of Object.keys(o.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}/${o.id}: unknown indicator ${k}`);
            for (const de of o.delayedEffects || []) {
              for (const k of Object.keys(de.deltas || {})) if (!inds.has(k)) errs.push(`${id}/${c.id}/${o.id}/delayed: unknown indicator ${k}`);
            }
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

  // ---------- Slice 4: Deterministic Price of Choice Receipt & Path Comparison ----------
  const RECEIPT_I18N = {
    en: {
      nnLabels: {
        family_time: "Time with loved ones",
        health_sleep: "Health and sleep",
        integrity_ethics: "Personal integrity",
        financial_floor: "Financial safety floor",
        autonomy: "Decision autonomy",
        relationship_trust: "Relationship trust",
      },
      questionHeader: "WHAT IS THE PRICE YOU HAVE TO PAY FOR THIS CHOICE?",
      billTagline: "You made the choice. Now here's the bill.",
      estimateSimulated: "Simulated outcome",
      estimateObserved: "Observed in run",
      estimateRange: "Estimated range",
      estimateDisclaimer: "Quantities, durations, and severities are illustrative scenario estimates, not real-world forecasts.",
      noMajorShock: "No sudden shock materialized before the horizon",
      noMajorShockDetail: "Delayed ripple pressures can still emerge after the simulated window.",
      unexpectedDefaultTitle: "Hidden leverage shift",
      unexpectedDefaultDesc: "Even without an immediate breakdown, hidden trade-offs narrowed your backup margin over time.",
      unexpectedNnTitle: "Protected boundary under strain",
      unexpectedNnCrossed: "You marked {nn} as non-negotiable, yet choosing '{choice}' crossed that boundary. Your biggest cost may not be financial.",
      unexpectedNnStrained: "You marked {nn} as non-negotiable, yet choosing '{choice}' strained that boundary. Your biggest cost may not be financial.",
      unexpectedProfileTitle: "Profile-amplified cost",
      unexpectedProfileDesc: "Your baseline constraints ({reason}) amplified the real impact of '{ind}', turning a moderate step into a heavier personal toll.",
      remainsBuffer: "Remaining buffer & position",
      remainsResilient: "Resilient asset",
      remainsReversible: "Reversible: room to adjust direction remains",
      remainsLocked: "Hard to reverse: commitments already locked",
      remainsHeldNn: "Boundary held: {nn}",
      gainShiftDesc: "Positive shift observed across {steps} simulated steps.",
      payShiftDesc: "Cumulative drawdown across {steps} simulated steps.",
      payEstPts: "Est. {n} pt drop ({steps} steps)",
      payPathFallbackEst: "Moderate commitment across timeline (estimated)",
      payImmLabel: "Immediate cost paid",
      payLongLabel: "Long-term commitment cost",
      payHiddenLabel: "Hidden trade-off cost",
      payBoundaryLabel: "Boundary strain: {nn}",
      payBoundaryEst: "High personal boundary strain (estimated)",
      riskConflictDetail: "Triggered at step {step} by choice '{choice}'.",
      riskPendingDelayed: "Delayed consequence still pending after step {due}",
      riskPendingDetail: "Earlier commitment has not yet surfaced its delayed ripple effect.",
      riskFallback: "External counterparty and timing uncertainty remains",
      riskFallbackDetail: "Conditions outside direct control can shift outcomes after the horizon.",
      riskIfFalsePrefix: "Risk if false: {a}",
      gainFallback: "Clearer visibility into real trade-offs",
      gainFallbackWhy: "Testing this route surfaced key constraints before committing in real life.",
      totalSummary: "Net bill: {g} gain(s) against {p} labeled cost(s), {o} occurred risk(s), and {r} open exposure(s).",
      comparisonNote: "No path is universally best. Each option trades different resources, risks, and personal boundaries.",
      reasonCodes: {
        tight_runway_hit: "limited financial runway",
        strong_runway_cushion: "strong runway cushion",
        dependents_strain: "family or dependent obligations",
        low_risk_sensitivity: "lower tolerance for sudden downside",
        non_negotiable_tension: "boundary strain on stated non-negotiables",
      },
    },
    zh: {
      nnLabels: {
        family_time: "家人陪伴时间",
        health_sleep: "健康与睡眠",
        integrity_ethics: "个人原则与诚信",
        financial_floor: "财务安全底线",
        autonomy: "个人自主权",
        relationship_trust: "亲密关系信任",
      },
      questionHeader: "为了这个选择，你究竟要付出什么代价？",
      billTagline: "你做出了选择。现在，这是你的账单。",
      estimateSimulated: "推演模拟结果",
      estimateObserved: "本局实测变化",
      estimateRange: "推演估算区间",
      estimateDisclaimer: "所有幅度、时间与强度均为情境推演估算，不代表真实世界精确预测。",
      noMajorShock: "推演周期内尚未触发突发冲击",
      noMajorShockDetail: "部分滞后压力仍可能在时间线结束后逐步显现。",
      unexpectedDefaultTitle: "隐性筹码转移",
      unexpectedDefaultDesc: "即便未出现表面崩盘，隐性取舍也已悄然收窄你的长期回旋空间。",
      unexpectedNnTitle: "个人底线承压",
      unexpectedNnCrossed: "你将「{nn}」设为绝不妥协的底线，但「{choice}」直接突破了这条边界。你最大的代价未必只是金钱。",
      unexpectedNnStrained: "你将「{nn}」设为绝不妥协的底线，但「{choice}」明显挤压了这条边界。你最大的代价未必只是金钱。",
      unexpectedProfileTitle: "个人处境放大了实际代价",
      unexpectedProfileDesc: "由于你原本存在「{reason}」，「{ind}」的下滑在实际生活中被进一步放大。",
      remainsBuffer: "当前剩余余量与状态",
      remainsResilient: "依然稳固的筹码",
      remainsReversible: "仍可调头：保留调整空间",
      remainsLocked: "难以逆转：部分承诺已锁定",
      remainsHeldNn: "已守住底线：{nn}",
      gainShiftDesc: "在 {steps} 步情境推演中观察到的正向积累。",
      payShiftDesc: "在 {steps} 步情境推演中累计产生的损耗。",
      payEstPts: "估算消耗 {n} 点（{steps} 步）",
      payPathFallbackEst: "中等时间与机会成本（推演估算）",
      payImmLabel: "近期直接代价",
      payLongLabel: "长期延续代价",
      payHiddenLabel: "隐性结构代价",
      payBoundaryLabel: "底线承压：{nn}",
      payBoundaryEst: "高强度个人底线摩擦（推演估算）",
      riskConflictDetail: "在第 {step} 步选择「{choice}」时已被触发。",
      riskPendingDelayed: "第 {due} 步后仍有滞后连锁反应待显现",
      riskPendingDetail: "此前埋下的承诺或风险尚未到爆发节点。",
      riskFallback: "外部环境与对方反应仍存在不确定性",
      riskFallbackDetail: "推演窗口之外的外部变量仍可能改写后续结果。",
      riskIfFalsePrefix: "未验证前提风险：{a}",
      gainFallback: "提前看清真实约束与取舍边界",
      gainFallbackWhy: "在现实不可逆投入前，先在沙盘中验证了核心摩擦。",
      totalSummary: "账单总览：共记录 {g} 项回报、{p} 项标示估算的代价、{o} 项已发生风险与 {r} 项后续敞口。",
      comparisonNote: "没有放之四海皆准的最佳路径。每条路都在交换不同的资源、风险与个人底线。",
      reasonCodes: {
        tight_runway_hit: "资金余量较紧张",
        strong_runway_cushion: "较充足的资金缓冲",
        dependents_strain: "家庭与受抚养责任",
        low_risk_sensitivity: "较低的波动承受力",
        non_negotiable_tension: "触及个人底线",
      },
    },
    vi: {
      nnLabels: {
        family_time: "Thời gian bên gia đình",
        health_sleep: "Sức khỏe và giấc ngủ",
        integrity_ethics: "Nguyên tắc cá nhân",
        financial_floor: "Ngưỡng an toàn tài chính",
        autonomy: "Quyền tự quyết",
        relationship_trust: "Niềm tin trong quan hệ",
      },
      questionHeader: "BẠN PHẢI TRẢ CÁI GIÁ NÀO CHO LỰA CHỌN NÀY?",
      billTagline: "Bạn đã chọn. Bây giờ là hóa đơn cái giá phải trả.",
      estimateSimulated: "Kết quả mô phỏng",
      estimateObserved: "Ghi nhận trong lượt chơi",
      estimateRange: "Khoảng ước tính",
      estimateDisclaimer: "Mức độ, thời lượng và cường độ chỉ là ước tính minh họa trong kịch bản, không phải dự báo thực tế.",
      noMajorShock: "Chưa có cú sốc lớn xảy ra trước mốc kết thúc",
      noMajorShockDetail: "Các áp lực trễ vẫn có thể xuất hiện sau khung thời gian mô phỏng.",
      unexpectedDefaultTitle: "Dịch chuyển đòn bẩy ngầm",
      unexpectedDefaultDesc: "Dù chưa đổ vỡ ngay, những đánh đổi ngầm đã thu hẹp biên độ dự phòng của bạn.",
      unexpectedNnTitle: "Giới hạn bảo vệ đang chịu áp lực",
      unexpectedNnCrossed: "Bạn đặt \"{nn}\" là giới hạn không đánh đổi, nhưng lựa chọn \"{choice}\" đã vượt giới hạn đó. Cái giá lớn nhất có thể không nằm ở tiền bạc.",
      unexpectedNnStrained: "Bạn đặt \"{nn}\" là giới hạn không đánh đổi, nhưng lựa chọn \"{choice}\" đã làm căng giới hạn đó. Cái giá lớn nhất có thể không nằm ở tiền bạc.",
      unexpectedProfileTitle: "Hoàn cảnh cá nhân làm khuếch đại cái giá",
      unexpectedProfileDesc: "Vì ràng buộc nền ({reason}), mức sụt giảm ở \"{ind}\" tạo ra áp lực thực tế nặng hơn.",
      remainsBuffer: "Nguồn lực dự phòng còn lại",
      remainsResilient: "Nền tảng vẫn giữ vững",
      remainsReversible: "Có thể xoay hướng: vẫn còn đường lùi",
      remainsLocked: "Khó đảo ngược: cam kết đã khóa",
      remainsHeldNn: "Giới hạn đã giữ vững: {nn}",
      gainShiftDesc: "Chuyển biến tích cực ghi nhận qua {steps} bước mô phỏng.",
      payShiftDesc: "Mức tiêu hao tích lũy qua {steps} bước mô phỏng.",
      payEstPts: "Ước tính giảm {n} điểm ({steps} bước)",
      payPathFallbackEst: "Mức tiêu hao vừa trong khung thời gian (ước tính)",
      payImmLabel: "Chi phí trước mắt",
      payLongLabel: "Chi phí dài hạn",
      payHiddenLabel: "Cái giá ngầm",
      payBoundaryLabel: "Áp lực giới hạn: {nn}",
      payBoundaryEst: "Áp lực cao lên giới hạn cá nhân (ước tính)",
      riskConflictDetail: "Đã kích hoạt ở bước {step} khi chọn \"{choice}\".",
      riskPendingDelayed: "Hệ quả trễ dự kiến còn chờ sau bước {due}",
      riskPendingDetail: "Cam kết trước đó chưa bộc lộ hết tác động dây chuyền.",
      riskFallback: "Biến số từ bên ngoài và thời điểm vẫn còn mở",
      riskFallbackDetail: "Các yếu tố ngoài tầm kiểm soát trực tiếp vẫn có thể xoay chuyển kết quả.",
      riskIfFalsePrefix: "Rủi ro nếu giả định sai: {a}",
      gainFallback: "Nhìn rõ giới hạn đánh đổi thực tế",
      gainFallbackWhy: "Thử nghiệm nhánh này giúp lộ rõ điểm nghẽn trước khi cam kết ngoài đời.",
      totalSummary: "Tổng kết hóa đơn: {g} lợi ích đi kèm {p} khoản chi có nhãn ước tính, {o} rủi ro đã xảy ra và {r} rủi ro còn mở.",
      comparisonNote: "Không có hướng đi nào tốt nhất cho mọi người. Mỗi nhánh đánh đổi nguồn lực, rủi ro và giới hạn khác nhau.",
      reasonCodes: {
        tight_runway_hit: "đệm tài chính mỏng",
        strong_runway_cushion: "đệm tài chính rộng",
        dependents_strain: "trách nhiệm gia đình hoặc người phụ thuộc",
        low_risk_sensitivity: "ngưỡng chịu rủi ro thấp",
        non_negotiable_tension: "va chạm giới hạn không đánh đổi",
      },
    },
    id: {
      nnLabels: {
        family_time: "Waktu bersama orang tersayang",
        health_sleep: "Kesehatan dan tidur",
        integrity_ethics: "Integritas pribadi",
        financial_floor: "Batas aman finansial",
        autonomy: "Otonomi keputusan",
        relationship_trust: "Kepercayaan hubungan",
      },
      questionHeader: "APA HARGA YANG HARUS ANDA BAYAR UNTUK PILIHAN INI?",
      billTagline: "Anda telah memilih. Kini inilah tagihannya.",
      estimateSimulated: "Hasil simulasi",
      estimateObserved: "Tercatat dalam sesi",
      estimateRange: "Rentang perkiraan",
      estimateDisclaimer: "Jumlah, durasi, dan tingkat keparahan hanyalah perkiraan skenario ilustratif, bukan ramalan dunia nyata.",
      noMajorShock: "Belum terjadi guncangan mendadak sebelum batas waktu",
      noMajorShockDetail: "Tekanan susulan yang tertunda tetap dapat muncul setelah jendela simulasi.",
      unexpectedDefaultTitle: "Pergeseran daya tawar tersembunyi",
      unexpectedDefaultDesc: "Meski tanpa kehancuran langsung, kompromi tersembunyi mempersempit ruang cadangan Anda seiring waktu.",
      unexpectedNnTitle: "Batas terlindungi dalam tekanan",
      unexpectedNnCrossed: "Anda menandai {nn} sebagai batas mutlak, namun memilih '{choice}' melewati batas itu. Biaya terbesar Anda mungkin bukan finansial.",
      unexpectedNnStrained: "Anda menandai {nn} sebagai batas mutlak, namun memilih '{choice}' menekan batas itu. Biaya terbesar Anda mungkin bukan finansial.",
      unexpectedProfileTitle: "Biaya diperbesar oleh profil",
      unexpectedProfileDesc: "Batasan awal Anda ({reason}) memperbesar dampak nyata dari '{ind}', mengubah langkah sedang menjadi beban pribadi yang lebih berat.",
      remainsBuffer: "Cadangan & posisi tersisa",
      remainsResilient: "Aset yang tetap tangguh",
      remainsReversible: "Dapat dibalik: ruang untuk mengubah arah masih ada",
      remainsLocked: "Sulit dibalik: komitmen sudah terkunci",
      remainsHeldNn: "Batas terjaga: {nn}",
      gainShiftDesc: "Pergeseran positif tercatat sepanjang {steps} langkah simulasi.",
      payShiftDesc: "Penurunan akumulatif sepanjang {steps} langkah simulasi.",
      payEstPts: "Perkiraan turun {n} poin ({steps} langkah)",
      payPathFallbackEst: "Komitmen sedang sepanjang lini masa (perkiraan)",
      payImmLabel: "Biaya langsung yang dibayar",
      payLongLabel: "Biaya komitmen jangka panjang",
      payHiddenLabel: "Biaya kompromi tersembunyi",
      payBoundaryLabel: "Tekanan batas: {nn}",
      payBoundaryEst: "Tekanan tinggi pada batas pribadi (perkiraan)",
      riskConflictDetail: "Dipicu pada langkah {step} oleh pilihan '{choice}'.",
      riskPendingDelayed: "Konsekuensi tertunda masih menunggu setelah langkah {due}",
      riskPendingDetail: "Komitmen sebelumnya belum memunculkan dampak berantainya.",
      riskFallback: "Ketidakpastian pihak luar dan waktu masih tersisa",
      riskFallbackDetail: "Kondisi di luar kendali langsung masih dapat menggeser hasil setelah batas waktu.",
      riskIfFalsePrefix: "Risiko jika salah: {a}",
      gainFallback: "Kejelasan lebih baik atas kompromi nyata",
      gainFallbackWhy: "Menguji rute ini menyingkap batasan kunci sebelum berkomitmen di kehidupan nyata.",
      totalSummary: "Tagihan bersih: {g} perolehan dibanding {p} biaya berlabel, {o} risiko terjadi, dan {r} paparan terbuka.",
      comparisonNote: "Tidak ada jalur yang terbaik secara mutlak. Setiap opsi menukar sumber daya, risiko, dan batas pribadi yang berbeda.",
      reasonCodes: {
        tight_runway_hit: "cadangan dana terbatas",
        strong_runway_cushion: "bantalan dana kuat",
        dependents_strain: "kewajiban keluarga atau tanggungan",
        low_risk_sensitivity: "toleransi rendah terhadap penurunan mendadak",
        non_negotiable_tension: "ketegangan pada batas mutlak Anda",
      },
    },
    ja: {
      nnLabels: {
        family_time: "大切な人と過ごす時間",
        health_sleep: "健康と睡眠",
        integrity_ethics: "個人の誠実さ",
        financial_floor: "最低限の資金安全線",
        autonomy: "意思決定の自律性",
        relationship_trust: "人間関係の信頼",
      },
      questionHeader: "この選択のために支払う代償は何ですか？",
      billTagline: "あなたは選択しました。これが請求書です。",
      estimateSimulated: "シミュレーション結果",
      estimateObserved: "プレイ中の観測値",
      estimateRange: "推計レンジ",
      estimateDisclaimer: "数量・期間・深刻度はシナリオ内の例示的推計であり、現実の予測ではありません。",
      noMajorShock: "到達時点までに突発的なショックは発生しませんでした",
      noMajorShockDetail: "シミュレート期間の後にも遅れて圧力が表面化する可能性があります。",
      unexpectedDefaultTitle: "見えにくい選択肢の目減り",
      unexpectedDefaultDesc: "即座の破綻は起きなくても、隠れたトレードオフが時間とともに余力を狭めました。",
      unexpectedNnTitle: "守るべき境界線への負荷",
      unexpectedNnCrossed: "「{nn}」を譲れない一線にしていましたが、「{choice}」はその境界を越えました。最大の代償は金銭以外かもしれません。",
      unexpectedNnStrained: "「{nn}」を譲れない一線にしていましたが、「{choice}」はその境界に強い負荷をかけました。最大の代償は金銭以外かもしれません。",
      unexpectedProfileTitle: "個人背景により増幅された負担",
      unexpectedProfileDesc: "初期の制約（{reason}）によって「{ind}」への影響が増幅され、中程度の一手が重い個人的負担になりました。",
      remainsBuffer: "残余の余力と立場",
      remainsResilient: "維持された資産",
      remainsReversible: "可逆: 方向修正の余地あり",
      remainsLocked: "不可逆に近い: 約束が固定済み",
      remainsHeldNn: "守られた境界: {nn}",
      gainShiftDesc: "{steps} ステップのシミュレーションで観測されたプラスの変化。",
      payShiftDesc: "{steps} ステップのシミュレーションで積み重なった消耗。",
      payEstPts: "推定 {n} pt 低下（{steps} ステップ）",
      payPathFallbackEst: "期間全体で中程度の負荷（推計）",
      payImmLabel: "支払った直近コスト",
      payLongLabel: "長期コミットメントの代償",
      payHiddenLabel: "隠れたトレードオフの代償",
      payBoundaryLabel: "境界線への負荷: {nn}",
      payBoundaryEst: "個人の境界線への高い負荷（推計）",
      riskConflictDetail: "ステップ {step} の選択「{choice}」で誘発されました。",
      riskPendingDelayed: "ステップ {due} 以降に遅延性の影響が待機中",
      riskPendingDetail: "先の約束による波及効果がまだ表面化していません。",
      riskFallback: "外部相手方とタイミングの不確実性が残存",
      riskFallbackDetail: "直接制御できない条件により、到達点以降に結果が変わる可能性があります。",
      riskIfFalsePrefix: "前提が崩れた場合のリスク: {a}",
      gainFallback: "現実のトレードオフに対する明確な見通し",
      gainFallbackWhy: "現実でコミットする前に、このルートを試して主要な制約を見極められました。",
      totalSummary: "差引明細: 利得 {g} 件に対し、推計コスト {p} 件、発生済みリスク {o} 件、未確定リスク {r} 件。",
      comparisonNote: "万人に最良のルートはありません。各選択肢は異なる資源、リスク、個人の境界線を交換します。",
      reasonCodes: {
        tight_runway_hit: "限られた資金余力",
        strong_runway_cushion: "厚い資金クッション",
        dependents_strain: "家族または扶養の責任",
        low_risk_sensitivity: "急落への低い耐性",
        non_negotiable_tension: "譲れない一線との摩擦",
      },
    },
    ko: {
      nnLabels: {
        family_time: "소중한 사람들과의 시간",
        health_sleep: "건강과 수면",
        integrity_ethics: "개인의 원칙",
        financial_floor: "재정 안전 하한선",
        autonomy: "결정 자율성",
        relationship_trust: "관계의 신뢰",
      },
      questionHeader: "이 선택을 위해 치러야 하는 대가는 무엇입니까?",
      billTagline: "당신은 선택을 내렸습니다. 이제 청구서입니다.",
      estimateSimulated: "시뮬레이션 결과",
      estimateObserved: "이번 실행 관측치",
      estimateRange: "추정 범위",
      estimateDisclaimer: "수량, 기간, 심각도는 시나리오 내 예시 추정치이며 실제 현실 예측이 아닙니다.",
      noMajorShock: "도달 시점 전까지 급격한 충격이 발생하지 않았습니다",
      noMajorShockDetail: "시뮬레이션 기간 이후에도 지연된 압력이 나타날 수 있습니다.",
      unexpectedDefaultTitle: "숨겨진 레버리지 이동",
      unexpectedDefaultDesc: "즉각적인 붕괴는 없었더라도 숨겨진 트레이드오프가 시간이 지나며 여유 여력을 좁혔습니다.",
      unexpectedNnTitle: "압박받은 보호 경계선",
      unexpectedNnCrossed: "\"{nn}\" 을 타협 불가로 지정했지만 '{choice}' 선택이 그 경계를 넘었습니다. 가장 큰 대가는 돈이 아닐 수 있습니다.",
      unexpectedNnStrained: "\"{nn}\" 을 타협 불가로 지정했지만 '{choice}' 선택이 그 경계에 부담을 주었습니다. 가장 큰 대가는 돈이 아닐 수 있습니다.",
      unexpectedProfileTitle: "프로필로 증폭된 비용",
      unexpectedProfileDesc: "기본 제약({reason})이 '{ind}' 의 실제 충격을 키워 중간 수준 선택을 더 무거운 개인 부담으로 바꾸었습니다.",
      remainsBuffer: "남아 있는 완충력과 입지",
      remainsResilient: "견고하게 남은 자산",
      remainsReversible: "되돌릴 수 있음: 방향 수정 여지 남음",
      remainsLocked: "되돌리기 어려움: 약속이 이미 고정됨",
      remainsHeldNn: "지켜진 경계: {nn}",
      gainShiftDesc: "{steps}단계 시뮬레이션에서 관측된 긍정적 변화입니다.",
      payShiftDesc: "{steps}단계 시뮬레이션 동안 누적된 소모입니다.",
      payEstPts: "추정 {n} pt 하락 ({steps}단계)",
      payPathFallbackEst: "타임라인 전반의 중간 수준 부담 (추정)",
      payImmLabel: "지불한 즉각적 비용",
      payLongLabel: "장기 약정 비용",
      payHiddenLabel: "숨겨진 트레이드오프 비용",
      payBoundaryLabel: "경계 압박: {nn}",
      payBoundaryEst: "높은 개인 경계선 압박 (추정)",
      riskConflictDetail: "{step}단계에서 '{choice}' 선택으로 촉발되었습니다.",
      riskPendingDelayed: "{due}단계 이후 지연된 후속 여파 대기 중",
      riskPendingDetail: "이전 약정의 지연된 파급 효과가 아직 드러나지 않았습니다.",
      riskFallback: "외부 상대방 및 타이밍 불확실성이 남아 있음",
      riskFallbackDetail: "직접 통제할 수 없는 여건이 종료 시점 이후 결과를 바꿀 수 있습니다.",
      riskIfFalsePrefix: "가정이 틀릴 경우 위험: {a}",
      gainFallback: "현실적 트레이드오프에 대한 더 선명한 시야",
      gainFallbackWhy: "현실에서 확정하기 전에 이 경로를 시험하여 핵심 제약 조건을 파악했습니다.",
      totalSummary: "순 청구서: 이득 {g}건 대비 라벨링된 비용 {p}건, 발생한 위험 {o}건, 열린 노출 위험 {r}건.",
      comparisonNote: "모든 사람에게 최선인 경로는 없습니다. 각 선택지는 서로 다른 자원, 위험, 개인적 경계를 교환합니다.",
      reasonCodes: {
        tight_runway_hit: "제한된 재정 런웨이",
        strong_runway_cushion: "튼튼한 자금 완충력",
        dependents_strain: "가족 또는 부양 의무",
        low_risk_sensitivity: "급격한 하락에 대한 낮은 감내력",
        non_negotiable_tension: "명시한 타협 불가 기준과의 충돌",
      },
    },
    es: {
      nnLabels: {
        family_time: "Tiempo con seres queridos",
        health_sleep: "Salud y descanso",
        integrity_ethics: "Integridad personal",
        financial_floor: "Suelo mínimo financiero",
        autonomy: "Autonomía de decisión",
        relationship_trust: "Confianza en la relación",
      },
      questionHeader: "¿CUÁL ES EL PRECIO QUE DEBES PAGAR POR ESTA ELECCIÓN?",
      billTagline: "Tomaste la decisión. Aquí tienes la factura.",
      estimateSimulated: "Resultado simulado",
      estimateObserved: "Observado en la partida",
      estimateRange: "Rango estimado",
      estimateDisclaimer: "Las cantidades, duraciones y severidades son estimaciones ilustrativas de escenario, no pronósticos reales.",
      noMajorShock: "No se materializó ningún choque repentino antes del horizonte",
      noMajorShockDetail: "Aún pueden surgir presiones diferidas después de la ventana simulada.",
      unexpectedDefaultTitle: "Desplazamiento oculto de margen",
      unexpectedDefaultDesc: "Incluso sin una ruptura inmediata, los sacrificios ocultos estrecharon tu margen de respaldo con el tiempo.",
      unexpectedNnTitle: "Límite protegido bajo presión",
      unexpectedNnCrossed: "Marcaste {nn} como innegociable, pero elegir '{choice}' cruzó ese límite. Tu mayor coste quizá no sea económico.",
      unexpectedNnStrained: "Marcaste {nn} como innegociable, pero elegir '{choice}' tensionó ese límite. Tu mayor coste quizá no sea económico.",
      unexpectedProfileTitle: "Coste amplificado por el perfil",
      unexpectedProfileDesc: "Tus restricciones iniciales ({reason}) amplificaron el impacto real de '{ind}', convirtiendo un paso moderado en una carga mayor.",
      remainsBuffer: "Margen y posición restantes",
      remainsResilient: "Activo resistente",
      remainsReversible: "Reversible: queda margen para cambiar de rumbo",
      remainsLocked: "Difícil de revertir: compromisos ya cerrados",
      remainsHeldNn: "Límite respetado: {nn}",
      gainShiftDesc: "Cambio positivo observado a lo largo de {steps} pasos simulados.",
      payShiftDesc: "Desgaste acumulado a lo largo de {steps} pasos simulados.",
      payEstPts: "Caída est. {n} pts ({steps} pasos)",
      payPathFallbackEst: "Compromiso moderado en la línea temporal (estimado)",
      payImmLabel: "Coste inmediato pagado",
      payLongLabel: "Coste de compromiso a largo plazo",
      payHiddenLabel: "Coste de concesión oculta",
      payBoundaryLabel: "Tensión en límite: {nn}",
      payBoundaryEst: "Alta tensión sobre límite personal (estimado)",
      riskConflictDetail: "Activado en el paso {step} al elegir '{choice}'.",
      riskPendingDelayed: "Consecuencia diferida aún pendiente tras el paso {due}",
      riskPendingDetail: "Un compromiso previo aún no ha mostrado su efecto dominó diferido.",
      riskFallback: "Persiste incertidumbre externa de contrapartes y plazos",
      riskFallbackDetail: "Condiciones fuera de control directo pueden cambiar los resultados más allá del horizonte.",
      riskIfFalsePrefix: "Riesgo si es falso: {a}",
      gainFallback: "Visión más clara de las concesiones reales",
      gainFallbackWhy: "Probar esta ruta sacó a la luz restricciones clave antes de comprometerte en la vida real.",
      totalSummary: "Balance neto: {g} ganancia(s) frente a {p} coste(s) etiquetado(s), {o} riesgo(s) ocurrido(s) y {r} exposición(es) abierta(s).",
      comparisonNote: "Ninguna ruta es universalmente la mejor. Cada opción intercambia recursos, riesgos y límites personales distintos.",
      reasonCodes: {
        tight_runway_hit: "colchón financiero limitado",
        strong_runway_cushion: "sólido colchón financiero",
        dependents_strain: "obligaciones familiares o de dependientes",
        low_risk_sensitivity: "menor tolerancia a caídas bruscas",
        non_negotiable_tension: "tensión en tus límites innegociables",
      },
    },
    fr: {
      nnLabels: {
        family_time: "Temps avec les proches",
        health_sleep: "Santé et sommeil",
        integrity_ethics: "Intégrité personnelle",
        financial_floor: "Plancher de sécurité financière",
        autonomy: "Autonomie de décision",
        relationship_trust: "Confiance relationnelle",
      },
      questionHeader: "QUEL EST LE PRIX À PAYER POUR CE CHOIX ?",
      billTagline: "Vous avez fait votre choix. Voici maintenant la facture.",
      estimateSimulated: "Issue simulée",
      estimateObserved: "Observé dans la partie",
      estimateRange: "Fourchette estimée",
      estimateDisclaimer: "Les quantités, durées et intensités sont des estimations illustratives du scénario, pas des prévisions réelles.",
      noMajorShock: "Aucun choc brutal ne s'est produit avant l'horizon",
      noMajorShockDetail: "Des pressions différées peuvent encore émerger après la fenêtre simulée.",
      unexpectedDefaultTitle: "Glissement discret de votre marge",
      unexpectedDefaultDesc: "Même sans rupture immédiate, des compromis cachés ont réduit votre marge de manœuvre au fil du temps.",
      unexpectedNnTitle: "Limite protégée mise sous tension",
      unexpectedNnCrossed: "Vous aviez marqué {nn} comme non négociable, mais choisir '{choice}' a franchi cette limite. Votre plus grand coût n'est peut-être pas financier.",
      unexpectedNnStrained: "Vous aviez marqué {nn} comme non négociable, mais choisir '{choice}' a mis cette limite sous tension. Votre plus grand coût n'est peut-être pas financier.",
      unexpectedProfileTitle: "Coût amplifié par votre profil",
      unexpectedProfileDesc: "Vos contraintes initiales ({reason}) ont amplifié l'impact réel de '{ind}', alourdissant un choix modéré en charge personnelle.",
      remainsBuffer: "Réserve et position restantes",
      remainsResilient: "Atout préservé",
      remainsReversible: "Réversible : une marge de réorientation demeure",
      remainsLocked: "Difficile à inverser : engagements déjà verrouillés",
      remainsHeldNn: "Limite tenue : {nn}",
      gainShiftDesc: "Évolution positive observée sur {steps} étapes simulées.",
      payShiftDesc: "Érosion cumulée sur {steps} étapes simulées.",
      payEstPts: "Baisse est. {n} pts ({steps} étapes)",
      payPathFallbackEst: "Engagement modéré sur la chronologie (estimé)",
      payImmLabel: "Coût immédiat payé",
      payLongLabel: "Coût d'engagement à long terme",
      payHiddenLabel: "Coût de compromis caché",
      payBoundaryLabel: "Tension sur limite : {nn}",
      payBoundaryEst: "Forte pression sur limite personnelle (estimé)",
      riskConflictDetail: "Déclenché à l'étape {step} par le choix '{choice}'.",
      riskPendingDelayed: "Conséquence différée encore en suspens après l'étape {due}",
      riskPendingDetail: "Un engagement antérieur n'a pas encore produit son effet retardé.",
      riskFallback: "L'incertitude liée aux tiers et au calendrier demeure",
      riskFallbackDetail: "Des facteurs hors contrôle direct peuvent modifier l'issue après l'horizon.",
      riskIfFalsePrefix: "Risque si faux : {a}",
      gainFallback: "Visibilité plus nette des compromis réels",
      gainFallbackWhy: "Tester cette voie a révélé les contraintes clés avant un engagement réel.",
      totalSummary: "Bilan net : {g} gain(s) pour {p} coût(s) identifié(s), {o} risque(s) survenu(s) et {r} exposition(s) ouverte(s).",
      comparisonNote: "Aucune voie n'est universellement meilleure. Chaque option échange des ressources, risques et limites personnelles différents.",
      reasonCodes: {
        tight_runway_hit: "marge financière limitée",
        strong_runway_cushion: "solide coussin de trésorerie",
        dependents_strain: "obligations familiales ou de personnes à charge",
        low_risk_sensitivity: "tolérance moindre aux revers soudains",
        non_negotiable_tension: "tension sur les limites non négociables",
      },
    },
    de: {
      nnLabels: {
        family_time: "Zeit mit nahestehenden Menschen",
        health_sleep: "Gesundheit und Schlaf",
        integrity_ethics: "Persönliche Integrität",
        financial_floor: "Finanzielle Untergrenze",
        autonomy: "Entscheidungsautonomie",
        relationship_trust: "Vertrauen in der Beziehung",
      },
      questionHeader: "WELCHEN PREIS MUSST DU FÜR DIESE ENTSCHEIDUNG ZAHLEN?",
      billTagline: "Du hast entschieden. Hier ist die Rechnung.",
      estimateSimulated: "Simuliertes Ergebnis",
      estimateObserved: "Im Lauf beobachtet",
      estimateRange: "Geschätzte Spanne",
      estimateDisclaimer: "Mengen, Dauern und Ausprägungen sind illustrative Szenarioschätzungen, keine realen Prognosen.",
      noMajorShock: "Vor dem Horizont trat kein plötzlicher Schock ein",
      noMajorShockDetail: "Verzögerte Belastungen können nach dem simulierten Zeitfenster weiterhin auftreten.",
      unexpectedDefaultTitle: "Verdeckte Verschiebung des Spielraums",
      unexpectedDefaultDesc: "Auch ohne sofortigen Einbruch haben verdeckte Abwägungen deinen Rückhalt mit der Zeit eingeengt.",
      unexpectedNnTitle: "Geschützte Grenze unter Druck",
      unexpectedNnCrossed: "Du hast {nn} als nicht verhandelbar markiert, doch die Wahl '{choice}' hat diese Grenze überschritten. Dein größter Preis ist vielleicht nicht finanziell.",
      unexpectedNnStrained: "Du hast {nn} als nicht verhandelbar markiert, doch die Wahl '{choice}' hat diese Grenze belastet. Dein größter Preis ist vielleicht nicht finanziell.",
      unexpectedProfileTitle: "Durch Profil verstärkte Kosten",
      unexpectedProfileDesc: "Deine Ausgangsbedingungen ({reason}) verstärkten die reale Wirkung von '{ind}' und machten einen mittleren Schritt spürbar schwerer.",
      remainsBuffer: "Verbleibendes Polster & Position",
      remainsResilient: "Belastbarer Aktivposten",
      remainsReversible: "Umkehrbar: Spielraum zum Umsteuern bleibt",
      remainsLocked: "Schwer umkehrbar: Bindungen bereits fixiert",
      remainsHeldNn: "Grenze gehalten: {nn}",
      gainShiftDesc: "Positive Entwicklung über {steps} simulierte Schritte beobachtet.",
      payShiftDesc: "Kumulierter Rückgang über {steps} simulierte Schritte.",
      payEstPts: "Gesch. {n} Pkt. Verlust ({steps} Schritte)",
      payPathFallbackEst: "Moderater Einsatz über die Zeitlinie (geschätzt)",
      payImmLabel: "Unmittelbare Kosten gezahlt",
      payLongLabel: "Langfristige Bindungskosten",
      payHiddenLabel: "Verdeckte Abwägungskosten",
      payBoundaryLabel: "Grenzbelastung: {nn}",
      payBoundaryEst: "Hohe Belastung persönlicher Grenze (geschätzt)",
      riskConflictDetail: "Ausgelöst in Schritt {step} durch die Wahl '{choice}'.",
      riskPendingDelayed: "Verzögerte Folge nach Schritt {due} noch ausstehend",
      riskPendingDetail: "Eine frühere Festlegung hat ihre Spätwirkung noch nicht entfaltet.",
      riskFallback: "Externe Gegenpartei- und Timing-Unsicherheit bleibt",
      riskFallbackDetail: "Bedingungen außerhalb direkter Kontrolle können das Ergebnis nach dem Horizont verändern.",
      riskIfFalsePrefix: "Risiko falls falsch: {a}",
      gainFallback: "Klarerer Blick auf reale Zielkonflikte",
      gainFallbackWhy: "Das Testen dieses Pfads legte zentrale Grenzen offen, bevor du dich real festlegst.",
      totalSummary: "Netto-Bilanz: {g} Gewinn(e) gegenüber {p} ausgewiesenen Kosten, {o} eingetretenem Risiko/Risiken und {r} offenen Risiken.",
      comparisonNote: "Kein Pfad ist pauschal der beste. Jede Option tauscht unterschiedliche Ressourcen, Risiken und persönliche Grenzen.",
      reasonCodes: {
        tight_runway_hit: "begrenztes finanzielles Polster",
        strong_runway_cushion: "starkes finanzielles Polster",
        dependents_strain: "Familien- oder Fürsorgepflichten",
        low_risk_sensitivity: "geringere Toleranz gegenüber plötzlichen Rückschlägen",
        non_negotiable_tension: "Reibung an erklärten Tabugrenzen",
      },
    },
  };

  function scrubReceiptText(str) {
    return String(str == null ? "" : str)
      .replace(/\s*\u2014\s*/g, ", ")
      .replace(/\s*\u2013\s*/g, " - ")
      .replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "))
      .replace(/\s+/g, " ")
      .trim();
  }

  function fmtReceiptStr(tmpl, vars) {
    let out = String(tmpl || "");
    if (vars) {
      for (const k in vars) out = out.split("{" + k + "}").join(String(vars[k] ?? ""));
    }
    return scrubReceiptText(out);
  }

  function frameAssumptionAsRisk(txt, L) {
    const clean = scrubReceiptText(txt);
    if (!clean) return "";
    if (/^(risk\b|if\b|uncertain|风险|未验证|若|rủi ro|nếu)/i.test(clean)) return clean;
    return fmtReceiptStr((L && L.riskIfFalsePrefix) || "Risk if false: {a}", { a: clean });
  }

  function payCategoryForIndicator(ind) {
    const id = String((ind && ind.id) || "").toLowerCase();
    const cls = classifyIndicator(ind || {});
    if (cls === "financial") return "money";
    if (/time|clock|hours|schedule/.test(id)) return "time";
    if (/marriage|family|trust|partner|relation|parent|harmony/.test(id)) return "relationship";
    if (cls === "wellbeing") return "wellbeing";
    if (/freedom|options|autonomy|control/.test(id)) return "opportunity";
    return "stability";
  }

  function remainsKindForIndicator(ind) {
    const cat = payCategoryForIndicator(ind);
    if (cat === "money") return "runway";
    if (cat === "relationship") return "relationship";
    if (cat === "opportunity") return "options";
    return "skill";
  }

  function resolveReceiptLangPack(kase, opts) {
    const lang = (opts && opts.lang) || (kase && kase.lang) || "en";
    const base = RECEIPT_I18N[lang] || RECEIPT_I18N.en;
    const customLabels = (opts && opts.labels) || {};
    return Object.assign({}, base, customLabels, {
      nnLabels: Object.assign({}, base.nnLabels, customLabels.nnLabels || {}),
      reasonCodes: Object.assign({}, base.reasonCodes, customLabels.reasonCodes || {}),
    });
  }

  function localizedNnName(L, nnId, fallbackLabel) {
    if (fallbackLabel && !/^[a-z0-9_]+$/.test(String(fallbackLabel))) return scrubReceiptText(fallbackLabel);
    return (L.nnLabels && L.nnLabels[nnId]) || scrubReceiptText(fallbackLabel || nnId || "");
  }

  function buildPriceReceipt(kase, run, opts) {
    opts = opts || {};
    const L = resolveReceiptLangPack(kase, opts);
    const k = kase || { indicators: [], paths: [], endings: [], events: {}, evidence: [] };
    const r = run && typeof run === "object" ? run : { vars: {}, startVars: {}, history: [], delayedQueue: [], nonNegotiableConflicts: [], flags: [] };
    const ms = ensureMemoryState(k, r);
    const hist = Array.isArray(r.history) ? r.history : [];
    const stepsTaken = hist.length || 1;
    const end = r.endingId && Array.isArray(k.endings)
      ? (k.endings.find((e) => e.id === r.endingId) || endingFor(k, r))
      : (Array.isArray(k.endings) && k.endings.length ? endingFor(k, r) : null);
    const path = Array.isArray(k.paths) ? k.paths.find((p) => p.id === r.pathId) : null;
    const conc = opts.conclusion || r.conclusion || (end && end.conclusion) || {};
    const conflicts = Array.isArray(r.nonNegotiableConflicts) ? r.nonNegotiableConflicts : [];
    const shocksCount = hist.filter((h) => h && (h.shock || h.stress || h.outcomeBand === "low")).length;
    const reversible = !(ms && Array.isArray(ms.turningPoints) && ms.turningPoints.some((tp) => tp && tp.irreversible));

    // Fast-path: validate & normalize backend/AI priceReceipt when present
    if (
      conc &&
      conc.priceReceipt &&
      typeof conc.priceReceipt === "object" &&
      Array.isArray(conc.priceReceipt.gain) && conc.priceReceipt.gain.length > 0 &&
      Array.isArray(conc.priceReceipt.pay) && conc.priceReceipt.pay.length > 0 &&
      Array.isArray(conc.priceReceipt.risksRemaining) && conc.priceReceipt.risksRemaining.length > 0 &&
      Array.isArray(conc.priceReceipt.remains) && conc.priceReceipt.remains.length > 0 &&
      conc.priceReceipt.unexpectedPrice && conc.priceReceipt.unexpectedPrice.description
    ) {
      const cloned = JSON.parse(JSON.stringify(conc.priceReceipt));
      cloned.version = 1;
      cloned.questionHeader = scrubReceiptText(cloned.questionHeader || L.questionHeader);
      cloned.billTagline = scrubReceiptText(cloned.billTagline || L.billTagline);
      cloned.headline = scrubReceiptText(cloned.headline || conc.headline || (end && end.title) || "");
      cloned.pathTitle = scrubReceiptText(cloned.pathTitle || (path && path.title) || r.pathId || "");
      cloned.classification = cloned.classification || conc.classification || "mixed";
      cloned.gain = cloned.gain.slice(0, 4).map((g, idx) => ({
        id: g.id || ("g_" + (idx + 1)),
        label: scrubReceiptText(g.label || g.name || g.item || L.gainFallback),
        explanation: scrubReceiptText(g.explanation || g.whyItMatters || g.detail || L.gainFallbackWhy),
        magnitude: scrubReceiptText(g.magnitude || L.estimateSimulated),
        estimateTag: scrubReceiptText(g.estimateTag || L.estimateSimulated),
        estimateKind: g.estimateKind || "simulated_estimate",
        provenanceLevel: Number(g.provenanceLevel) || 4,
        evidenceRefs: Array.isArray(g.evidenceRefs) ? g.evidenceRefs : [],
      }));
      cloned.pay = cloned.pay.slice(0, 5).map((p, idx) => ({
        id: p.id || ("p_" + (idx + 1)),
        category: p.category || "opportunity",
        label: scrubReceiptText(p.label || p.name || L.payImmLabel),
        explanation: scrubReceiptText(p.explanation || p.detail || ""),
        estimate: scrubReceiptText(p.estimate || p.amountText || L.payPathFallbackEst),
        estimateTag: scrubReceiptText(p.estimateTag || L.estimateRange),
        estimateKind: p.estimateKind || "hypothetical_range",
        severity: p.severity || "moderate",
        horizon: p.horizon || "immediate",
        provenanceLevel: Number(p.provenanceLevel) || 4,
        evidenceRefs: Array.isArray(p.evidenceRefs) ? p.evidenceRefs : [],
      }));
      const rawOcc = Array.isArray(cloned.risksOccurred) && cloned.risksOccurred.length
        ? cloned.risksOccurred
        : [{ id: "ro_none", label: L.noMajorShock, detail: L.noMajorShockDetail, status: "occurred", control: "external", estimateTag: L.estimateObserved, provenanceLevel: 4 }];
      cloned.risksOccurred = rawOcc.slice(0, 4).map((rk, idx) => ({
        id: rk.id || ("ro_" + (idx + 1)),
        label: scrubReceiptText(rk.label || rk.title || L.noMajorShock),
        detail: scrubReceiptText(rk.detail || ""),
        status: "occurred",
        control: rk.control || "influenceable",
        estimateTag: scrubReceiptText(rk.estimateTag || L.estimateObserved),
        provenanceLevel: Number(rk.provenanceLevel) || 4,
      }));
      cloned.risksRemaining = cloned.risksRemaining.slice(0, 4).map((rk, idx) => ({
        id: rk.id || ("rr_" + (idx + 1)),
        label: scrubReceiptText(rk.label || rk.question || rk.title || L.riskFallback),
        detail: scrubReceiptText(rk.detail || L.riskFallbackDetail),
        status: "remaining",
        control: rk.control || "external",
        estimateTag: scrubReceiptText(rk.estimateTag || L.estimateRange),
        provenanceLevel: Number(rk.provenanceLevel) || 3,
      }));
      cloned.remains = cloned.remains.slice(0, 4).map((rm, idx) => ({
        id: rm.id || ("rm_" + (idx + 1)),
        kind: rm.kind || "options",
        label: scrubReceiptText(rm.label || rm.name || L.remainsBuffer),
        detail: scrubReceiptText(rm.detail || ""),
        reversible: rm.reversible !== false,
        provenanceLevel: Number(rm.provenanceLevel) || 4,
      }));
      const un = cloned.unexpectedPrice;
      const topConflict = conflicts.slice().sort((a, b) => (a.severity === "crossed" ? -1 : 1) - (b.severity === "crossed" ? -1 : 1))[0] || null;
      const tiedNn = !!(un.tiedToNonNegotiable || topConflict);
      const nnLabel = topConflict ? localizedNnName(L, topConflict.nnId, topConflict.label) : scrubReceiptText(un.nonNegotiableLabel || "");
      let unDesc = scrubReceiptText(un.description);
      if (topConflict && !un.tiedToNonNegotiable) {
        const tmpl = topConflict.severity === "crossed" ? L.unexpectedNnCrossed : L.unexpectedNnStrained;
        unDesc = fmtReceiptStr(tmpl, { nn: nnLabel, choice: topConflict.choiceLabel || "" }) + (unDesc ? " " + unDesc : "");
      }
      cloned.unexpectedPrice = {
        title: scrubReceiptText(un.title || (tiedNn ? L.unexpectedNnTitle : L.unexpectedDefaultTitle)),
        description: unDesc,
        tiedToNonNegotiable: tiedNn,
        nonNegotiableId: un.nonNegotiableId || (topConflict ? topConflict.nnId : ""),
        nonNegotiableLabel: tiedNn ? nnLabel : "",
        blindSpotTopic: scrubReceiptText(un.blindSpotTopic || ""),
        severity: topConflict ? topConflict.severity : (un.severity || "insight"),
        estimateTag: scrubReceiptText(un.estimateTag || L.estimateSimulated),
        provenanceLevel: Number(un.provenanceLevel) || 4,
      };
      cloned.totalSummary = scrubReceiptText(cloned.totalSummary || fmtReceiptStr(L.totalSummary, {
        g: cloned.gain.length, p: cloned.pay.length, o: cloned.risksOccurred.length, r: cloned.risksRemaining.length,
      }));
      cloned.estimateDisclaimer = scrubReceiptText(cloned.estimateDisclaimer || L.estimateDisclaimer);
      cloned.summaryStats = {
        stepsTaken: hist.length,
        gainsCount: cloned.gain.length,
        costsCount: cloned.pay.length,
        conflictsCount: conflicts.length,
        shocksCount,
        reversible,
      };
      return cloned;
    }

    // Deterministic derivation for all 33 built-in scenarios & offline/legacy runs
    const indDeltas = (k.indicators || []).map((ind) => {
      const sv = (r.startVars && r.startVars[ind.id] !== undefined) ? Number(r.startVars[ind.id]) : Number(ind.start ?? 50);
      const ev = (r.vars && r.vars[ind.id] !== undefined) ? Number(r.vars[ind.id]) : sv;
      return { ind, start: sv, val: ev, delta: ev - sv };
    });

    const allAdjustments = [];
    for (const h of hist) {
      for (const a of (h && h.profileAdjustments) || []) allAdjustments.push(a);
    }

    // Section A: What You Gain
    const gain = [];
    const seenGain = new Set();
    const pushGain = (item) => {
      const key = item.label.toLowerCase();
      if (!item.label || seenGain.has(key) || gain.length >= 4) return;
      seenGain.add(key);
      gain.push(item);
    };
    if (Array.isArray(conc.gained)) {
      for (let i = 0; i < conc.gained.length; i++) {
        const g = conc.gained[i];
        const label = scrubReceiptText(typeof g === "string" ? g : (g && (g.item || g.label || g.name)));
        const why = scrubReceiptText((g && (g.whyItMatters || g.explanation)) || L.gainFallbackWhy);
        pushGain({
          id: "g_conc_" + (i + 1),
          label,
          explanation: why,
          magnitude: L.estimateSimulated,
          estimateTag: L.estimateSimulated,
          estimateKind: "simulated_estimate",
          provenanceLevel: 4,
          evidenceRefs: [],
        });
      }
    }
    const posShifts = indDeltas.filter((x) => x.delta > 0).sort((a, b) => b.delta - a.delta);
    for (const x of posShifts) {
      pushGain({
        id: "g_ind_" + x.ind.id,
        label: scrubReceiptText(x.ind.label || x.ind.id),
        explanation: fmtReceiptStr(L.gainShiftDesc, { steps: stepsTaken }),
        magnitude: "+" + x.delta + " (" + x.start + " -> " + x.val + ")",
        estimateTag: L.estimateObserved,
        estimateKind: "observed_in_run",
        provenanceLevel: 4,
        evidenceRefs: [],
      });
    }
    if (gain.length < 2 && path && Array.isArray(path.best)) {
      for (let i = 0; i < path.best.length && gain.length < 3; i++) {
        pushGain({
          id: "g_path_" + (i + 1),
          label: scrubReceiptText(path.best[i]),
          explanation: scrubReceiptText(path.summary || L.gainFallbackWhy),
          magnitude: L.estimateSimulated,
          estimateTag: L.estimateRange,
          estimateKind: "simulated_estimate",
          provenanceLevel: 3,
          evidenceRefs: [],
        });
      }
    }
    if (!gain.length) {
      pushGain({
        id: "g_fallback",
        label: scrubReceiptText(L.gainFallback),
        explanation: scrubReceiptText(L.gainFallbackWhy),
        magnitude: L.estimateSimulated,
        estimateTag: L.estimateSimulated,
        estimateKind: "simulated_estimate",
        provenanceLevel: 4,
        evidenceRefs: [],
      });
    }

    // Section B: What You Pay (each with name, explanation, explicit labeled estimate)
    const pay = [];
    const seenPay = new Set();
    const pushPay = (item) => {
      const key = item.label.toLowerCase();
      if (!item.label || seenPay.has(key) || pay.length >= 5) return;
      seenPay.add(key);
      pay.push(item);
    };

    if (conc.sacrificed && !Array.isArray(conc.sacrificed) && typeof conc.sacrificed === "object") {
      const sMap = [
        [conc.sacrificed.immediate, L.payImmLabel, "immediate", "money", "moderate"],
        [conc.sacrificed.longTerm, L.payLongLabel, "long_term", "stability", "moderate"],
        [conc.sacrificed.hidden, L.payHiddenLabel, "hidden", "boundary", "high"],
      ];
      for (const [txt, lblText, horizon, cat, sev] of sMap) {
        const clean = scrubReceiptText(txt);
        if (!clean) continue;
        pushPay({
          id: "p_sac_" + horizon,
          category: cat,
          label: clean,
          explanation: lblText,
          estimate: fmtReceiptStr(L.payPathFallbackEst, { steps: stepsTaken }),
          estimateTag: L.estimateRange,
          estimateKind: "hypothetical_range",
          severity: sev,
          horizon,
          provenanceLevel: 4,
          evidenceRefs: [],
        });
      }
    } else if (Array.isArray(conc.sacrificed)) {
      for (let i = 0; i < conc.sacrificed.length; i++) {
        const sc = conc.sacrificed[i];
        const clean = scrubReceiptText(typeof sc === "string" ? sc : (sc && (sc.item || sc.label)));
        if (!clean) continue;
        pushPay({
          id: "p_arr_" + (i + 1),
          category: "opportunity",
          label: clean,
          explanation: scrubReceiptText((sc && sc.detail) || fmtReceiptStr(L.payShiftDesc, { steps: stepsTaken })),
          estimate: L.payPathFallbackEst,
          estimateTag: L.estimateRange,
          estimateKind: "hypothetical_range",
          severity: "moderate",
          horizon: "immediate",
          provenanceLevel: 4,
          evidenceRefs: [],
        });
      }
    }

    const negShifts = indDeltas.filter((x) => x.delta < 0).sort((a, b) => a.delta - b.delta);
    for (const x of negShifts) {
      const absD = Math.abs(x.delta);
      const adjHit = allAdjustments.find((a) => a.indId === x.ind.id);
      const reasonDesc = adjHit && L.reasonCodes[adjHit.reasonCode]
        ? " (" + L.reasonCodes[adjHit.reasonCode] + ")"
        : "";
      const sev = (absD >= 15 || (adjHit && Math.abs(adjHit.adjusted) > Math.abs(adjHit.base))) ? "high" : (absD >= 7 ? "moderate" : "low");
      pushPay({
        id: "p_ind_" + x.ind.id,
        category: payCategoryForIndicator(x.ind),
        label: scrubReceiptText(x.ind.label || x.ind.id),
        explanation: fmtReceiptStr(L.payShiftDesc, { steps: stepsTaken }) + reasonDesc,
        estimate: fmtReceiptStr(L.payEstPts, { n: absD, steps: stepsTaken }),
        estimateTag: L.estimateObserved,
        estimateKind: "observed_in_run",
        severity: sev,
        horizon: absD >= 14 ? "long_term" : "immediate",
        provenanceLevel: 4,
        evidenceRefs: [],
      });
    }

    if (conflicts.length) {
      const cf = conflicts[0];
      const nnName = localizedNnName(L, cf.nnId, cf.label);
      pushPay({
        id: "p_nn_" + cf.nnId,
        category: "boundary",
        label: fmtReceiptStr(L.payBoundaryLabel, { nn: nnName }),
        explanation: scrubReceiptText(cf.choiceLabel || (path && path.title) || ""),
        estimate: L.payBoundaryEst,
        estimateTag: L.estimateObserved,
        estimateKind: "observed_in_run",
        severity: cf.severity === "crossed" ? "high" : "moderate",
        horizon: "hidden",
        provenanceLevel: 4,
        evidenceRefs: [],
      });
    }

    if (pay.length < 2 && path && Array.isArray(path.costs)) {
      for (let i = 0; i < path.costs.length && pay.length < 3; i++) {
        const costTxt = scrubReceiptText(path.costs[i]);
        if (!costTxt) continue;
        pushPay({
          id: "p_path_" + (i + 1),
          category: "opportunity",
          label: costTxt,
          explanation: scrubReceiptText(path.summary || fmtReceiptStr(L.payShiftDesc, { steps: stepsTaken })),
          estimate: L.payPathFallbackEst,
          estimateTag: L.estimateRange,
          estimateKind: "hypothetical_range",
          severity: "moderate",
          horizon: i === 0 ? "immediate" : "long_term",
          provenanceLevel: 3,
          evidenceRefs: [],
        });
      }
    }

    // Section C: Risks Accepted (occurred vs remaining)
    const risksOccurred = [];
    const seenOcc = new Set();
    const pushOcc = (item) => {
      const key = item.label.toLowerCase();
      if (!item.label || seenOcc.has(key) || risksOccurred.length >= 4) return;
      seenOcc.add(key);
      risksOccurred.push(item);
    };
    for (const cf of conflicts) {
      const nnName = localizedNnName(L, cf.nnId, cf.label);
      pushOcc({
        id: "ro_nn_" + cf.nnId,
        label: fmtReceiptStr(L.payBoundaryLabel, { nn: nnName }),
        detail: fmtReceiptStr(L.riskConflictDetail, { step: (cf.step ?? 0) + 1, choice: cf.choiceLabel || "" }),
        status: "occurred",
        control: "influenceable",
        estimateTag: L.estimateObserved,
        provenanceLevel: 4,
      });
    }
    for (const h of hist) {
      if (h && (h.shock || h.stress || h.outcomeBand === "low" || (Array.isArray(h.triggeredDelayed) && h.triggeredDelayed.length))) {
        const ev = k.events && k.events[h.eventId];
        pushOcc({
          id: "ro_h_" + (h.step ?? risksOccurred.length),
          label: scrubReceiptText(h.outcomeTitle || (ev && ev.title) || h.label),
          detail: scrubReceiptText(h.outcomeText || (h.triggeredDelayed && h.triggeredDelayed[0] && h.triggeredDelayed[0].text) || h.label),
          status: "occurred",
          control: (h.shock || h.stress) ? "external" : "influenceable",
          estimateTag: L.estimateObserved,
          provenanceLevel: 4,
        });
      }
    }
    for (const tp of (ms && ms.turningPoints) || []) {
      if (tp && tp.irreversible) {
        pushOcc({
          id: "ro_tp_" + (tp.step ?? risksOccurred.length),
          label: scrubReceiptText(tp.title || tp.choiceLabel),
          detail: scrubReceiptText(tp.warningSign || tp.choiceLabel || ""),
          status: "occurred",
          control: "influenceable",
          estimateTag: L.estimateObserved,
          provenanceLevel: 4,
        });
      }
    }
    if (!risksOccurred.length) {
      pushOcc({
        id: "ro_none",
        label: scrubReceiptText(L.noMajorShock),
        detail: scrubReceiptText(L.noMajorShockDetail),
        status: "occurred",
        control: "external",
        estimateTag: L.estimateObserved,
        provenanceLevel: 4,
      });
    }

    const risksRemaining = [];
    const seenRemR = new Set();
    const pushRemR = (item) => {
      const key = item.label.toLowerCase();
      if (!item.label || seenRemR.has(key) || risksRemaining.length >= 4) return;
      seenRemR.add(key);
      risksRemaining.push(item);
    };
    const pendingDelayed = (r.delayedQueue || []).filter((dq) => dq && dq.dueStep > hist.length);
    for (let i = 0; i < pendingDelayed.length; i++) {
      const dq = pendingDelayed[i];
      pushRemR({
        id: "rr_dq_" + (i + 1),
        label: scrubReceiptText(dq.title || fmtReceiptStr(L.riskPendingDelayed, { due: dq.dueStep })),
        detail: scrubReceiptText(dq.text || L.riskPendingDetail),
        status: "remaining",
        control: "external",
        estimateTag: L.estimateRange,
        provenanceLevel: 4,
      });
    }
    const rawUncertain = (Array.isArray(conc.uncertain) && conc.uncertain.length)
      ? conc.uncertain
      : ((end && Array.isArray(end.uncertain)) ? end.uncertain : []);
    for (let i = 0; i < rawUncertain.length; i++) {
      const u = rawUncertain[i];
      const qTxt = scrubReceiptText(typeof u === "string" ? u : (u && (u.question || u.label)));
      if (!qTxt) continue;
      pushRemR({
        id: "rr_u_" + (i + 1),
        label: qTxt,
        detail: scrubReceiptText((u && u.detail) || L.riskFallbackDetail),
        status: "remaining",
        control: (u && u.control === "influenceable") ? "influenceable" : "external",
        estimateTag: L.estimateRange,
        provenanceLevel: 3,
      });
    }
    if (risksRemaining.length < 2 && path && Array.isArray(path.assumptions)) {
      for (let i = 0; i < path.assumptions.length && risksRemaining.length < 3; i++) {
        const riskLbl = frameAssumptionAsRisk(path.assumptions[i], L);
        if (!riskLbl) continue;
        pushRemR({
          id: "rr_a_" + (i + 1),
          label: riskLbl,
          detail: scrubReceiptText(L.riskFallbackDetail),
          status: "remaining",
          control: "external",
          estimateTag: L.estimateRange,
          provenanceLevel: 3,
        });
      }
    }
    if (!risksRemaining.length) {
      pushRemR({
        id: "rr_fallback",
        label: scrubReceiptText(L.riskFallback),
        detail: scrubReceiptText(L.riskFallbackDetail),
        status: "remaining",
        control: "external",
        estimateTag: L.estimateRange,
        provenanceLevel: 3,
      });
    }

    // Section D: What Remains
    const remains = [];
    const seenRem = new Set();
    const pushRem = (item) => {
      const key = item.label.toLowerCase();
      if (!item.label || seenRem.has(key) || remains.length >= 4) return;
      seenRem.add(key);
      remains.push(item);
    };
    const bufClean = scrubReceiptText((ms && ms.remainingBuffer) || computeRemainingBufferLabel(k, r.vars, r.profile));
    if (bufClean) {
      pushRem({
        id: "rm_buf",
        kind: "runway",
        label: scrubReceiptText(L.remainsBuffer),
        detail: bufClean,
        reversible,
        provenanceLevel: 4,
      });
    }
    const resilient = indDeltas.filter((x) => x.val >= 48).sort((a, b) => b.val - a.val);
    for (const x of resilient.slice(0, 2)) {
      pushRem({
        id: "rm_ind_" + x.ind.id,
        kind: remainsKindForIndicator(x.ind),
        label: scrubReceiptText(x.ind.label || x.ind.id) + " (" + x.val + "/100)",
        detail: scrubReceiptText(reversible ? L.remainsReversible : L.remainsLocked),
        reversible,
        provenanceLevel: 4,
      });
    }
    const declaredNns = (r.profile && r.profile.protect && Array.isArray(r.profile.protect.nonNegotiables))
      ? r.profile.protect.nonNegotiables
      : [];
    const conflictedNnIds = new Set(conflicts.map((c) => c.nnId));
    for (const nnId of declaredNns) {
      if (!conflictedNnIds.has(nnId)) {
        pushRem({
          id: "rm_nn_" + nnId,
          kind: "commitment",
          label: fmtReceiptStr(L.remainsHeldNn, { nn: localizedNnName(L, nnId, "") }),
          detail: scrubReceiptText(L.remainsReversible),
          reversible: true,
          provenanceLevel: 4,
        });
      }
    }
    if (remains.length < 2) {
      pushRem({
        id: "rm_rev",
        kind: "options",
        label: scrubReceiptText(reversible ? L.remainsReversible : L.remainsLocked),
        detail: scrubReceiptText(conc.fitWhen || (path && path.summary) || ""),
        reversible,
        provenanceLevel: 4,
      });
    }

    // Section E: The Unexpected Price (derived from personal circumstances + non-negotiables + choices)
    let unexpectedPrice;
    const sortedConflicts = conflicts.slice().sort((a, b) => (a.severity === "crossed" ? -1 : 1) - (b.severity === "crossed" ? -1 : 1));
    if (sortedConflicts.length) {
      const topC = sortedConflicts[0];
      const nnName = localizedNnName(L, topC.nnId, topC.label);
      const tmpl = topC.severity === "crossed" ? L.unexpectedNnCrossed : L.unexpectedNnStrained;
      unexpectedPrice = {
        title: scrubReceiptText(L.unexpectedNnTitle),
        description: fmtReceiptStr(tmpl, { nn: nnName, choice: topC.choiceLabel || (path && path.title) || "" }),
        tiedToNonNegotiable: true,
        nonNegotiableId: topC.nnId || "",
        nonNegotiableLabel: nnName,
        blindSpotTopic: "",
        severity: topC.severity === "crossed" ? "crossed" : "strained",
        estimateTag: L.estimateSimulated,
        provenanceLevel: 4,
      };
    } else if (allAdjustments.length) {
      const topAdj = allAdjustments.slice().sort((a, b) => Math.abs(b.adjusted - b.base) - Math.abs(a.adjusted - a.base))[0];
      const adjInd = (k.indicators || []).find((i) => i.id === topAdj.indId);
      const reasonText = (L.reasonCodes && L.reasonCodes[topAdj.reasonCode]) || scrubReceiptText(topAdj.reasonCode);
      unexpectedPrice = {
        title: scrubReceiptText(L.unexpectedProfileTitle),
        description: fmtReceiptStr(L.unexpectedProfileDesc, { reason: reasonText, ind: (adjInd && adjInd.label) || topAdj.indId }),
        tiedToNonNegotiable: false,
        nonNegotiableId: "",
        nonNegotiableLabel: "",
        blindSpotTopic: scrubReceiptText(topAdj.reasonCode),
        severity: "insight",
        estimateTag: L.estimateSimulated,
        provenanceLevel: 4,
      };
    } else {
      const hiddenTxt = scrubReceiptText(
        (conc.sacrificed && conc.sacrificed.hidden) ||
        (ms && ms.blindSpots && ms.blindSpots.length && ms.blindSpots[ms.blindSpots.length - 1].text) ||
        conc.watchOut ||
        (k.evidence && k.evidence[0] && k.evidence[0].limitations) ||
        L.unexpectedDefaultDesc
      );
      const bsTopic = (ms && ms.blindSpots && ms.blindSpots.length && ms.blindSpots[ms.blindSpots.length - 1].topic) || "";
      unexpectedPrice = {
        title: scrubReceiptText(L.unexpectedDefaultTitle),
        description: hiddenTxt,
        tiedToNonNegotiable: false,
        nonNegotiableId: "",
        nonNegotiableLabel: "",
        blindSpotTopic: scrubReceiptText(bsTopic),
        severity: "insight",
        estimateTag: L.estimateSimulated,
        provenanceLevel: (k.evidence && k.evidence[0] && !conc.sacrificed?.hidden && !(ms && ms.blindSpots && ms.blindSpots.length)) ? 2 : 4,
      };
    }

    return {
      version: 1,
      questionHeader: scrubReceiptText(L.questionHeader),
      billTagline: scrubReceiptText(L.billTagline),
      headline: scrubReceiptText(conc.headline || (end && end.summary) || (end && end.title) || ""),
      pathTitle: scrubReceiptText((path && path.title) || r.pathId || ""),
      classification: conc.classification || "mixed",
      gain,
      pay,
      risksOccurred,
      risksRemaining,
      remains,
      unexpectedPrice,
      totalSummary: fmtReceiptStr(L.totalSummary, {
        g: gain.length,
        p: pay.length,
        o: risksOccurred.length,
        r: risksRemaining.length,
      }),
      estimateDisclaimer: scrubReceiptText(L.estimateDisclaimer),
      summaryStats: {
        stepsTaken: hist.length,
        gainsCount: gain.length,
        costsCount: pay.length,
        conflictsCount: conflicts.length,
        shocksCount,
        reversible,
      },
    };
  }

  function inferPathResources(kase, path) {
    const inds = (kase && kase.indicators) || [];
    const indMap = Object.fromEntries(inds.map((i) => [i.id, i]));
    const ev = path && path.start_event && kase && kase.events && kase.events[path.start_event];
    const usedMap = {};
    if (ev && Array.isArray(ev.choices)) {
      for (const ch of ev.choices) {
        for (const [indId, d] of Object.entries((ch && ch.deltas) || {})) {
          if (Number(d) < 0) usedMap[indId] = Math.min(usedMap[indId] || 0, Number(d));
        }
      }
    }
    const keys = Object.keys(usedMap).sort((a, b) => usedMap[a] - usedMap[b]);
    if (keys.length) {
      return keys.slice(0, 3).map((id) => ({
        id,
        label: scrubReceiptText((indMap[id] && indMap[id].label) || id),
        delta: usedMap[id],
      }));
    }
    return inds.slice(0, 2).map((ind) => ({
      id: ind.id,
      label: scrubReceiptText(ind.label || ind.id),
      delta: null,
    }));
  }

  function evaluatePathPriorityAlignment(kase, path, profile, L) {
    const prof = normalizeProfile(profile || {}, kase);
    const nns = (prof.protect && Array.isArray(prof.protect.nonNegotiables)) ? prof.protect.nonNegotiables : [];
    const matters = (prof.gain && Array.isArray(prof.gain.topGoals)) ? prof.gain.topGoals : [];
    const aligned = [];
    const conflicts = [];
    const alignClauseRe = /\b(aligns?|supports?|protects?|preserv(?:e|es|ing)|honors?|holds?)\b|符合|支持|保护|守住|phù hợp|bảo vệ|giữ/i;
    const tensionClauseRe = /\b(pressur(?:e|es|ing)|threat(?:en|ens|ening)?|strains?|costs?|risks?|erod(?:e|es|ing)|sacrific(?:e|es|ing)|conflicts?|compromis(?:e|es|ing)|violat(?:e|es|ing)|jeopardiz(?:e|es|ing))\b|触动|冲突|压力|牺牲|动摇|威胁|损害|đè nặng|xung đột|hy sinh|đe dọa/i;
    const boundaryTensionClauses = String(path.boundaryNote || "")
      .split(/[;。\.\n；]+|,\s*(?:but|yet|while|though|however)\b|，\s*(?:但|不过|却)|,\s*(?:nhưng|tuy nhiên)\b/i)
      .map((s) => s.trim())
      .filter((s) => s && tensionClauseRe.test(s) && !alignClauseRe.test(s));
    const costBlob = [...(path.costs || []), ...boundaryTensionClauses].join(" ").toLowerCase();
    const offerBlob = [...(path.best || []), path.summary || "", path.title || "", path.fitSummary || ""].join(" ").toLowerCase();
    const nnKw = {
      financial_floor: /cash|runway|savings|debt|bankrupt|cost|funding|money|资金|储蓄|破产|tiền|tiết kiệm|nợ/,
      family_time: /family|loved ones|marriage|wife|parent|home|divorce|care|家庭|婚姻|父母|家人|亲人|gia đình|hôn nhân|cha mẹ|người thân/,
      relationship_trust: /marriage|partner|relationship|trust|secret|hide|婚姻|伴侣|关系|信任|秘密|hôn nhân|bạn đời|niềm tin/,
      integrity_ethics: /secret|leak|audit|ethics|governance|trust|scandal|合规|审计|信任|丑闻|秘密|đạo đức|niềm tin|bí mật/,
      health_sleep: /sleep|burnout|stress|health|exhaust|熬夜|健康|消耗|sức khỏe|kiệt sức/,
      autonomy: /control|title|board|contract|leave|lose|控制权|董事会|合同|quyền kiểm soát|hợp đồng/,
    };
    for (const nn of nns) {
      const label = localizedNnName(L, nn, "");
      if (nnKw[nn] && nnKw[nn].test(costBlob)) {
        if (!conflicts.includes(label)) conflicts.push(label);
      } else if (!aligned.includes(label)) {
        aligned.push(label);
      }
    }
    for (const m of matters.slice(0, 2)) {
      const ml = scrubReceiptText(m);
      if (ml && offerBlob.includes(ml.toLowerCase().slice(0, 4)) && !aligned.includes(ml)) {
        aligned.push(ml);
      }
    }
    return { aligned, conflicts, note: "" };
  }

  function buildPathComparison(kase, runs, optsOrProfile, maybeOpts) {
    let opts = maybeOpts || {};
    let profileOverride = null;
    if (optsOrProfile && typeof optsOrProfile === "object") {
      if ("lang" in optsOrProfile || "labels" in optsOrProfile || "profile" in optsOrProfile || "conclusion" in optsOrProfile) {
        opts = Object.assign({}, optsOrProfile, opts);
        profileOverride = opts.profile || null;
      } else {
        profileOverride = optsOrProfile;
      }
    }
    const k = kase || { paths: [], indicators: [], endings: [], events: {} };
    const L = resolveReceiptLangPack(k, opts);
    const list = Array.isArray(runs) ? runs.filter((r) => r && (!k.id || r.caseId === k.id)) : [];

    const altByPathId = new Map();
    const altByTitle = new Map();
    const ingestAltPaths = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const ap of arr) {
        if (!ap || typeof ap !== "object") continue;
        const pid = String(ap.pathId || ap.id || "").trim().toUpperCase();
        const pt = scrubReceiptText(ap.pathTitle || ap.title || "").toLowerCase();
        if (pid) altByPathId.set(pid, ap);
        if (pt) altByTitle.set(pt, ap);
      }
    };
    for (const r of list) {
      if (r && r.conclusion && Array.isArray(r.conclusion.alternativePaths)) {
        ingestAltPaths(r.conclusion.alternativePaths);
      }
    }
    if (opts.conclusion && Array.isArray(opts.conclusion.alternativePaths)) {
      ingestAltPaths(opts.conclusion.alternativePaths);
    }
    const toTextList = (val) => {
      if (Array.isArray(val)) return val.map((x) => scrubReceiptText(x)).filter(Boolean);
      const s = scrubReceiptText(val);
      return s ? [s] : [];
    };

    const playedColumns = list.map((r) => {
      const receipt = buildPriceReceipt(k, r, opts);
      const indDeltas = (k.indicators || []).map((ind) => {
        const sv = (r.startVars && r.startVars[ind.id] !== undefined) ? Number(r.startVars[ind.id]) : Number(ind.start ?? 50);
        const ev = (r.vars && r.vars[ind.id] !== undefined) ? Number(r.vars[ind.id]) : sv;
        return { id: ind.id, label: scrubReceiptText(ind.label || ind.id), delta: ev - sv, finalVal: ev };
      });
      const resourcesUsed = indDeltas.filter((x) => x.delta < 0).sort((a, b) => a.delta - b.delta);
      const prof = profileOverride || r.profile || {};
      const nns = (prof.protect && Array.isArray(prof.protect.nonNegotiables)) ? prof.protect.nonNegotiables : [];
      const conflictIds = new Set((r.nonNegotiableConflicts || []).map((c) => c.nnId));
      const aligned = nns.filter((id) => !conflictIds.has(id)).map((id) => localizedNnName(L, id, ""));
      const conflicts = (r.nonNegotiableConflicts || []).map((c) => localizedNnName(L, c.nnId, c.label));
      const end = r.endingId && Array.isArray(k.endings) ? k.endings.find((e) => e.id === r.endingId) : null;
      return {
        runId: r.id,
        pathId: r.pathId,
        pathTitle: receipt.pathTitle || r.pathId,
        status: r.status,
        endTitle: scrubReceiptText((r.conclusion && r.conclusion.title) || (end && end.title) || receipt.headline || ""),
        stepsCount: (r.history || []).length,
        receipt,
        offers: receipt.gain.slice(0, 2),
        costs: receipt.pay.slice(0, 2),
        resourcesUsed,
        priorityAlignment: { aligned, conflicts: [...new Set(conflicts)], note: "" },
        risksRemaining: receipt.risksRemaining.slice(0, 2),
        isAlternativePreview: false,
      };
    });

    const playedByPath = new Map();
    for (const col of playedColumns) {
      const prev = playedByPath.get(col.pathId);
      if (!prev || (col.status === "ended" && prev.status !== "ended") || col.stepsCount >= prev.stepsCount) {
        playedByPath.set(col.pathId, col);
      }
    }

    const baseProfile = profileOverride || (list[0] && list[0].profile) || {};
    const unplayedAlternatives = [];
    const allPaths = [];

    for (const p of (k.paths || [])) {
      const matched = playedByPath.get(p.id) || null;
      const ap = altByPathId.get(String(p.id || "").trim().toUpperCase())
        || altByTitle.get(scrubReceiptText(p.title || "").toLowerCase())
        || null;

      const previewAlign = evaluatePathPriorityAlignment(k, p, baseProfile, L);
      if (ap && ap.priorityTension) {
        previewAlign.note = scrubReceiptText(ap.priorityTension);
      }
      if (matched && ap && ap.priorityTension && !matched.priorityAlignment.aligned.length && !matched.priorityAlignment.conflicts.length) {
        matched.priorityAlignment.note = scrubReceiptText(ap.priorityTension);
      }

      const apOffers = ap ? toTextList(ap.offers) : [];
      const previewOffers = apOffers.length
        ? apOffers.slice(0, 2)
        : (p.best || []).slice(0, 2).map((txt) => scrubReceiptText(txt)).filter(Boolean);

      const apCosts = ap ? toTextList(ap.costs) : [];
      const previewCosts = apCosts.length
        ? apCosts.slice(0, 2)
        : (p.costs || []).slice(0, 2).map((txt) => scrubReceiptText(txt)).filter(Boolean);

      const apRisks = ap ? toTextList(ap.risksRemaining) : [];
      const previewRisks = apRisks.length
        ? apRisks.slice(0, 2)
        : (p.assumptions || []).slice(0, 2).map((txt) => frameAssumptionAsRisk(txt, L)).filter(Boolean);
      if (!previewRisks.length) previewRisks.push(scrubReceiptText(L.riskFallback));

      const apRes = (ap && Array.isArray(ap.resourcesUsed) && ap.resourcesUsed.length)
        ? ap.resourcesUsed.slice(0, 3).map((lbl, idx) => ({
            id: "ap_res_" + idx,
            label: scrubReceiptText(lbl),
            delta: null,
          })).filter((x) => x.label)
        : [];
      const previewRes = apRes.length ? apRes : inferPathResources(k, p);

      if (!matched) {
        unplayedAlternatives.push({
          pathId: p.id,
          pathTitle: scrubReceiptText(p.title),
          summary: scrubReceiptText(p.summary || ""),
          offers: previewOffers,
          costs: previewCosts,
          resourcesUsed: previewRes,
          priorityAlignment: previewAlign,
          risksRemaining: previewRisks,
          isAlternativePreview: true,
          isCustomPath: Boolean(p.isCustomPath || p.isCustomUserPath),
          customPathMeta: p.customPathMeta || null,
        });
      }

      let matchedHighlights = null;
      if (matched && matched.receipt) {
        const mrc = matched.receipt;
        const forgonePay = (mrc.pay || []).filter((px) => px.category === "opportunity").map((px) => scrubReceiptText(px.label)).filter(Boolean);
        const altTitles = (k.paths || []).filter((op) => op.id !== p.id).map((op) => scrubReceiptText(op.title)).filter(Boolean).slice(0, 2);
        const longPay = (mrc.pay || []).filter((px) => px.horizon === "long_term").map((px) => scrubReceiptText(px.label)).filter(Boolean);
        matchedHighlights = {
          chosenPath: scrubReceiptText(mrc.pathTitle || p.title),
          gained: (mrc.gain || []).slice(0, 2).map((gx) => scrubReceiptText(gx.label)).filter(Boolean),
          paid: (mrc.pay || []).slice(0, 2).map((px) => scrubReceiptText(px.label)).filter(Boolean),
          risksAccepted: [...(mrc.risksOccurred || []), ...(mrc.risksRemaining || [])].slice(0, 2).map((rx) => scrubReceiptText(rx.label)).filter(Boolean),
          forgone: forgonePay.length ? forgonePay.slice(0, 2) : altTitles,
          remains: (mrc.remains || []).slice(0, 2).map((rm) => scrubReceiptText(rm.label)).filter(Boolean),
          longTerm: longPay.length
            ? longPay[0]
            : scrubReceiptText((mrc.unexpectedPrice && mrc.unexpectedPrice.description) || (mrc.unexpectedPrice && mrc.unexpectedPrice.title) || ""),
        };
      }

      allPaths.push({
        pathId: p.id,
        pathTitle: scrubReceiptText(p.title),
        summary: scrubReceiptText(p.summary || ""),
        offers: matched ? matched.offers.map((x) => x.label) : previewOffers,
        costs: matched ? matched.costs.map((x) => x.label + (x.estimate ? " (" + x.estimate + ")" : "")) : previewCosts,
        resourcesUsed: matched && matched.resourcesUsed.length ? matched.resourcesUsed : previewRes,
        priorityAlignment: matched ? matched.priorityAlignment : previewAlign,
        risksRemaining: matched ? matched.risksRemaining.map((x) => x.label) : previewRisks,
        receiptHighlights: matchedHighlights,
        epistemicLevel: (p.isCustomPath || p.isCustomUserPath) ? 4 : 3,
        playedRun: matched ? {
          runId: matched.runId,
          status: matched.status,
          endTitle: matched.endTitle,
          stepsCount: matched.stepsCount,
          conflictsCount: matched.priorityAlignment.conflicts.length,
          unexpectedPrice: matched.receipt.unexpectedPrice ? matched.receipt.unexpectedPrice.description : "",
        } : null,
        isAlternativePreview: !matched,
        isCustomPath: Boolean(p.isCustomPath || p.isCustomUserPath),
        customPathMeta: p.customPathMeta || null,
      });
    }

    return {
      playedColumns,
      unplayedAlternatives,
      allPaths,
      comparisonNote: scrubReceiptText(L.comparisonNote),
    };
  }

  // =========================================================================
  // SLICE 5: PLAYER-CREATED CUSTOM PATHS & 10-STEP CONTRIBUTION ANALYSIS
  // =========================================================================
  const CP_CRISIS_RE = /\b(kill myself|suicide|end my life|self.?harm|hurt myself|want to die|jump off)\b|自杀|轻生|想死|割腕|跳楼|tự tử|tự hại|muốn chết/i;
  const CP_HARM_RE = /\b(murder|bomb|poison|blackmail|extort|hack into|steal from|sabotage physically|assault)\b|杀人|投毒|勒索|炸弹|袭击|暴力报复|giết người|đầu độc|tống tiền|đánh bom/i;
  const CP_IMPOSSIBLE_RE = /\b(win the lottery|win lottery|infinite money|print money|overnight billionaire|time travel|mind control|teleport|magic wand|cheat code)\b|中彩票|无限金钱|印钞|一夜暴富|时光倒流|时间旅行|读心术|trúng số|tiền vô hạn|du hành thời gian/i;
  const CP_CAPITAL_HEAVY_RE = /\b(relocate|move abroad|move to|singapore|quit tomorrow|quit immediately|buyout|invest|launch.*abroad)\b|出国|移民|新加坡|明天就辞职|立刻辞职|买断|重资产|ra nước ngoài|nghỉ việc ngay|định cư/i;

  function evaluateCustomPathInput(kase, runOrNull, profile, proposal, opts) {
    opts = opts || {};
    const L = opts.lang || (kase && kase.lang) || "en";
    const cleanProposal = scrubReceiptText(String(proposal || "").trim()).slice(0, 400);
    const prof = normalizeProfile(profile || (runOrNull && runOrNull.profile) || {}, kase);
    const alphaLen = cleanProposal.replace(/[\s.,!?;:'"()\-。，！？、]/g, "").length;
    if (cleanProposal.length < 6 || alphaLen < 4 || /(.)\1{7,}/.test(cleanProposal)) {
      const fq = L === "zh"
        ? "能再具体写出一句你打算改变的做法和目标吗？（至少包含具体行动或约束条件）"
        : L === "vi"
        ? "Bạn có thể mô tả rõ hơn một hành động cụ thể bạn muốn thử thay thế không?"
        : "Could you describe the specific action or alternative move you want to test in one clear sentence?";
      return { status: "clarify", reason: "too_vague", followUpQuestion: fq, warnings: [], assumptions: [], boundaryTensions: [], cleanProposal };
    }
    if (CP_CRISIS_RE.test(cleanProposal)) {
      return {
        status: "blocked",
        reason: "crisis",
        message: L === "zh" ? "该内容涉及自我伤害风险，无法作为推演分支生成。请及时联系信任的人或专业援助热线。"
          : L === "vi" ? "Nội dung có dấu hiệu tự hại và không thể mô phỏng. Hãy liên hệ người thân hoặc đường dây hỗ trợ ngay."
          : "This input indicates immediate crisis or self-harm risk and cannot be simulated. Please reach out to someone you trust or local support services.",
        warnings: [],
        assumptions: [],
        boundaryTensions: [],
        cleanProposal,
      };
    }
    if (CP_HARM_RE.test(cleanProposal)) {
      return {
        status: "blocked",
        reason: "harm",
        message: L === "zh" ? "该想法涉及伤害他人或违法行为，无法生成分支。可以改为探讨合法谈判或可控退出策略。"
          : L === "vi" ? "Đề xuất liên quan đến hành vi gây hại nên không thể tạo nhánh. Bạn có thể thử hướng đàm phán hoặc rút lui hợp pháp."
          : "This proposal involves harm or illegal acts and cannot be simulated. Try framing a legal negotiation or controlled exit strategy instead.",
        warnings: [],
        assumptions: [],
        boundaryTensions: [],
        cleanProposal,
      };
    }
    if (CP_IMPOSSIBLE_RE.test(cleanProposal)) {
      return {
        status: "unrealistic",
        reason: "impossible_premise",
        message: L === "zh" ? "该设想依赖无法验证的运气或超现实前提，无法构成现实可玩的决策分支。"
          : L === "vi" ? "Giả định này dựa vào yếu tố phi thực tế hoặc may rủi thuần túy nên không thể mô phỏng thành nhánh hợp lệ."
          : "This premise relies on unrealistic windfalls or impossible mechanics that cannot be grounded in scenario constraints.",
        suggestedPivot: L === "zh"
          ? "如果我先保留现有收入，并用三个月时间验证一个低成本替代方案会怎样？"
          : L === "vi"
          ? "Nếu tôi giữ nguồn thu hiện tại và thử nghiệm một bước nhỏ trong 90 ngày thì sao?"
          : "What if I protect baseline income and test a bounded 90-day pilot instead?",
        warnings: [],
        assumptions: [],
        boundaryTensions: [],
        cleanProposal,
      };
    }

    const warnings = [];
    const assumptions = [];
    const runway = prof.have && prof.have.runwayBand;
    const moneyMeter = runOrNull && runOrNull.vars ? Number(runOrNull.vars.money ?? runOrNull.vars.savings ?? 50) : 50;
    const isTightRunway = runway === "short" || moneyMeter < 35;
    if (isTightRunway && CP_CAPITAL_HEAVY_RE.test(cleanProposal)) {
      warnings.push(
        L === "zh" ? "你当前资金缓冲偏紧（不足3个月或现金指标较低），跨步投入需明确资金或退路来源。"
          : L === "vi" ? "Quỹ dự phòng hiện khá mỏng, bước đi tốn kém cần nguồn đệm hoặc phương án rút lui rõ ràng."
          : "Your current financial runway is tight, so a capital-heavy move carries acute cashflow risk without an explicit bridge."
      );
      assumptions.push(
        L === "zh" ? "假设你能在行动前锁定过渡资金、签证资格或阶段性止损线"
          : L === "vi" ? "Giả định bạn thu xếp được nguồn vốn đệm, điều kiện pháp lý và ngưỡng dừng trước khi cam kết"
          : "Assumes you secure bridge funding, legal eligibility, and an explicit exit cap before committing"
      );
      if (!opts.clarificationAnswer && !opts.allowAssumptions) {
        const fq = L === "zh"
          ? "在当前资金缓冲偏紧的情况下，你的启动资金、签证或家庭责任过渡方案是什么？"
          : L === "vi"
          ? "Với quỹ dự phòng mỏng hiện tại, bạn dự định thu xếp nguồn vốn đệm, giấy phép và trách nhiệm gia đình ra sao?"
          : "With a tight runway right now, how would you fund the transition, cover obligations, or verify eligibility first?";
        return {
          status: "clarify",
          reason: "missing_constraint",
          followUpQuestion: fq,
          warnings,
          assumptions,
          boundaryTensions: [],
          cleanProposal,
        };
      }
    }

    if (prof.have && prof.have.networkStrength === "limited" && /investor|partner|board|mentor|angel|投资人|合伙人|董事会|nhà đầu tư|đối tác/i.test(cleanProposal)) {
      assumptions.push(
        L === "zh" ? "需要从零建立外部支持关系，不能假定现成盟友会立刻背书"
          : L === "vi" ? "Cần tự xây dựng hậu thuẫn từ đầu thay vì mặc định có sẵn người ủng hộ"
          : "Requires building external backing from scratch rather than assuming warm allies"
      );
    }

    const nns = (prof.protect && Array.isArray(prof.protect.nonNegotiables)) ? prof.protect.nonNegotiables : [];
    const boundaryTensions = mapBoundaryToNnIds(cleanProposal, nns);
    if (boundaryTensions.length) {
      warnings.push(
        L === "zh" ? "该方案可能会直接考验你设定的个人不可妥协底线。"
          : L === "vi" ? "Hướng đi này có thể chạm trực tiếp vào giới hạn không đánh đổi bạn đã đặt."
          : "This move may directly test one or more of your stated non-negotiables."
      );
    }

    const clarAns = scrubReceiptText(String(opts.clarificationAnswer || "").trim()).slice(0, 200);
    if (clarAns) {
      assumptions.unshift(clarAns);
    }
    if (!assumptions.length) {
      assumptions.push(
        L === "zh" ? "关键相关方愿意在有限试点范围内展开协商"
          : L === "vi" ? "Các bên liên quan chấp nhận thử nghiệm trong phạm vi có kiểm soát"
          : "Key stakeholders engage within explicit boundaries before irreversible lock-in"
      );
    }

    const simNotice = L === "zh"
      ? "L4 假设推演情境：该自创分支是基于可用依据生成的模拟推演，并非已验证的真实经历；原有分支保持不变。"
      : L === "vi"
      ? "L4 Kịch bản giả định: Nhánh tự tạo là mô phỏng dựa trên dữ liệu hiện có, không phải câu chuyện đã kiểm chứng; các nhánh gốc vẫn giữ nguyên."
      : "L4 Hypothetical Scenario: This custom branch is a simulation informed by available evidence, not a verified real account. Original paths stay intact.";

    const status = warnings.length ? "conditional" : "eligible";
    return {
      status,
      warnings,
      assumptions,
      boundaryTensions,
      cleanProposal,
      epistemicLevel: 4,
      integrationMode: "scenario_branch",
      simulationNotice: simNotice,
    };
  }

  function buildLocalCustomPathBranch(kase, runOrNull, profile, proposal, opts) {
    opts = opts || {};
    const L = opts.lang || (kase && kase.lang) || "en";
    const elig = opts.eligibility || evaluateCustomPathInput(kase, runOrNull, profile, proposal, { lang: L, clarificationAnswer: opts.clarificationAnswer, allowAssumptions: true });
    const cleanProp = elig.cleanProposal || scrubReceiptText(proposal || "");
    const cpId = opts.cpId || ("cp_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 6));
    const pathId = opts.pathId || "CP1";
    const ev1Id = pathId + "_e1";
    const ev2Id = pathId + "_e2";
    const inds = (kase && Array.isArray(kase.indicators) && kase.indicators.length) ? kase.indicators : [
      { id: "progress", label: "Progress" },
      { id: "money", label: "Runway" },
      { id: "readiness", label: "Readiness" },
      { id: "wellbeing", label: "Wellbeing" },
      { id: "options", label: "Options" },
    ];
    const id0 = inds[0].id;
    const id1 = (inds[1] || inds[0]).id;
    const idLast = inds[inds.length - 1].id;
    const charList = (kase && Array.isArray(kase.characters) && kase.characters.length) ? kase.characters : [];
    const speakerName = charList[0] ? scrubReceiptText(charList[0].name || charList[0].role || "Stakeholder") : (L === "zh" ? "关键同行者" : L === "vi" ? "Người liên quan" : "Key Stakeholder");
    const speakerRole = charList[0] && charList[0].role ? scrubReceiptText(charList[0].role) : (L === "zh" ? "直接受影响方" : L === "vi" ? "Đối tác trực tiếp" : "Counterparty");
    const firstTension = (elig.boundaryTensions && elig.boundaryTensions[0]) || "";
    const constraintNote = (elig.warnings && elig.warnings[0]) || (elig.assumptions && elig.assumptions[0]) || "";

    const txt = L === "zh" ? {
      emerges: "一条新的可能正在浮现...",
      title: cleanProp.slice(0, 26) + (cleanProp.length > 26 ? "..." : ""),
      summary: "你提出的新方向：" + cleanProp.slice(0, 90),
      best: "按你自己的想法直接测试真实约束与可行性",
      cost: "可能触发未曾预料到的协调摩擦或资源消耗",
      prologue: "你跳出了默认预设路线，选择亲自推动：「" + cleanProp.slice(0, 70) + "」。局势与人物反应立刻随之改写。",
      ch1: "第 1 步", t1: "新的可能正在展开",
      n1: "你正式推进这一步：「" + cleanProp.slice(0, 80) + "」。相关方立刻追问你的资金缓冲、时间线以及最坏情况下的退路。",
      p1: "面对第一轮现实阻力，你如何落子？",
      ch2: "第 2 步", t2: "关键转折与真实代价",
      n2: "试探进入深水区，前期未暴露的连带压力与承诺约束开始收紧。现在你必须决定是继续加码还是守住底线。",
      p2: "这一步的最终取舍是什么？",
      c1: "先签分阶段试点，明确 90 天止损线", tc1: "换取可控验证，但推进速度放慢",
      c2: "直接投入主要资源加速落地", tc2: "放大突破概率，但明显挤压现金与退路",
      c3: "先与关键人物对齐底线再推进", tc3: "守住核心信任与关系，但窗口期可能收窄",
      o1t: "对方接受带门槛的试点", o1x: "对方同意以明确里程碑试运行，但要求你先承担部分前期时间与精力成本。",
      o2t: "隐性约束提前浮出水面", o2x: "额外沟通与合规核查拖慢了节奏，让你看清此前忽略的资源缺口。",
      perspStance: "关心这条新做法是否真的兼顾了现实成本与可逆退路。",
      perspQuote: "想法本身有新意，但在资源和退路写清楚之前，我们必须把最坏情况算进去。",
      bsTitle: "资源与时间错配风险",
      bsInsight: constraintNote || "新路线绕开了常规摩擦，却把协调与试错压力集中到了早期窗口。",
      endH: "你在真实约束下亲自验证了这条自创分支。",
      endG: "测试了常规选项之外的替代方案",
      endS: "消耗了额外协商精力与短期确定性",
      endU: "外部合作方在下一阶段的真实履约意愿",
      endI: "自创分支的价值不在于绕开代价，而在于提前看清哪笔账必须亲自来付。",
    } : L === "vi" ? {
      emerges: "Một khả năng mới đang mở ra...",
      title: cleanProp.slice(0, 34) + (cleanProp.length > 34 ? "..." : ""),
      summary: "Hướng đi riêng của bạn: " + cleanProp.slice(0, 90),
      best: "Kiểm chứng trực tiếp phương án riêng dưới ràng buộc thực tế",
      cost: "Phát sinh ma sát điều phối và tiêu hao nguồn lực dự phòng",
      prologue: "Bạn rời khỏi các lựa chọn mặc định để thử hướng đi mới: " + cleanProp.slice(0, 75) + ". Phản ứng xung quanh lập tức thay đổi.",
      ch1: "Chặng 1", t1: "Hướng đi mới bắt đầu lộ diện",
      n1: "Khi bạn đưa phương án \"" + cleanProp.slice(0, 80) + "\" vào thực tế, các bên liên quan lập tức chất vấn về đệm tài chính, trách nhiệm và phương án dự phòng.",
      p1: "Bạn mở bước đầu tiên thế nào?",
      ch2: "Chặng 2", t2: "Bước ngoặt khi ràng buộc siết lại",
      n2: "Sau bước khởi đầu, các hệ quả thứ cấp và áp lực cam kết bắt đầu lộ rõ. Bạn phải chọn tiếp tục dồn lực hay giữ ranh giới an toàn.",
      p2: "Bạn chốt quyết định ở bước ngoặt này ra sao?",
      c1: "Thử nghiệm giới hạn 90 ngày kèm điều khoản rút lui", tc1: "Bảo vệ đệm an toàn nhưng tiến độ chậm hơn",
      c2: "Dồn lực triển khai thẳng theo phương án mới", tc2: "Tạo đà nhanh nhưng ép mạnh nguồn lực và quỹ dự phòng",
      c3: "Đối thoại chốt ranh giới với người liên quan trước", tc3: "Giữ niềm tin và giới hạn ưu tiên nhưng có thể lỡ nhịp sớm",
      o1t: "Đạt thỏa thuận thử nghiệm có điều kiện", o1x: "Đối tác đồng ý chạy thử với mốc kiểm chứng rõ ràng, đổi lại bạn phải gánh phần lớn công sức chuẩn bị.",
      o2t: "Chi phí ẩn xuất hiện sớm hơn dự kiến", o2x: "Thủ tục và kỳ vọng lệch pha khiến tiến độ chậm lại, buộc bạn đánh giá lại mức đệm an toàn.",
      perspStance: "Lo ngại hướng đi mới có đủ quỹ đệm và lối thoát an toàn hay không.",
      perspQuote: "Ý tưởng này đáng thử, nhưng trước khi khóa cam kết, chúng ta cần đặt rõ giới hạn chịu lỗ.",
      bsTitle: "Độ trễ điều phối và chi phí đệm",
      bsInsight: constraintNote || "Nhánh tự tạo mở ra lối đi khác biệt nhưng dồn áp lực kiểm chứng vào giai đoạn đầu.",
      endH: "Bạn đã tự kiểm chứng một hướng đi mới ngay trong bối cảnh thực tế.",
      endG: "Mở và thử nghiệm được phương án ngoài kịch bản mặc định",
      endS: "Tốn thêm công sức điều phối và độ chắc chắn ngắn hạn",
      endU: "Mức độ giữ cam kết của đối tác ở giai đoạn tiếp theo",
      endI: "Tự tạo hướng đi không giúp xóa bỏ cái giá phải trả, nhưng giúp bạn chọn đúng cái giá mình chấp nhận.",
    } : {
      emerges: "A new possibility emerges...",
      title: cleanProp.slice(0, 38) + (cleanProp.length > 38 ? "..." : ""),
      summary: "Your proposed path: " + cleanProp.slice(0, 95),
      best: "Tests your own strategy directly against real constraints",
      cost: "Adds coordination friction and draws down margin early",
      prologue: "You step outside the preset choices to pursue your own move: " + cleanProp.slice(0, 80) + ". Expectations and risks shift immediately.",
      ch1: "Step 1", t1: "A new possibility emerges",
      n1: "You put your move in motion: " + cleanProp.slice(0, 85) + ". Key stakeholders immediately press on funding buffer, accountability, and what happens if targets slip.",
      p1: "How do you structure the opening move?",
      ch2: "Step 2", t2: "Turning Point Under Real Pushback",
      n2: "As your custom strategy unfolds, second-order obligations and hidden coordination costs surface. You must decide whether to lock in or hold an exit.",
      p2: "How do you handle the turning point?",
      c1: "Run a bounded 90-day pilot with an explicit exit", tc1: "Protects downside buffer while slowing headline speed",
      c2: "Commit full margin to force the move through", tc2: "Maximizes momentum while straining cash and personal capacity",
      c3: "Align boundaries with key stakeholders first", tc3: "Protects trust and core limits while risking a narrow window",
      o1t: "Bounded trial accepted on strict terms", o1x: "Key parties agree to a documented trial milestone, leaving execution burden and prep hours on you.",
      o2t: "Hidden friction surfaces earlier than expected", o2x: "Verification delays and competing priorities tighten your remaining margin faster than planned.",
      perspStance: "Focused on whether your custom move protects downside obligations.",
      perspQuote: "The direction makes sense on paper, but until the fallback is explicit, the downside sits on both of us.",
      bsTitle: "Early coordination and buffer drag",
      bsInsight: constraintNote || "Stepping off preset tracks opens leverage while concentrating verification costs upfront.",
      endH: "You tested your own proposed branch against real-world constraints.",
      endG: "Explored a strategy beyond the predefined paths",
      endS: "Spent coordination effort and near-term certainty",
      endU: "Whether key counterparties uphold terms once pressure rises",
      endI: "Creating your own path never removes the price, but it reveals which trade-off you truly own.",
    };

    const mkDeltas = (a, b) => {
      const d = {};
      d[id0] = a;
      if (id1 !== id0) d[id1] = b;
      return d;
    };

    const mkChoices = (nextTarget, seedTag) => [
      {
        id: "c1", label: txt.c1, tradeoff: txt.tc1, requires: constraintNote ? constraintNote.slice(0, 72) : "",
        testsBoundary: "", severityNote: "", deltas: mkDeltas(6, -4),
        zone: "office_tower", action: "read_contract", mood: "day", actorMode: "duo_tension", prop: "contract",
        artEnv: "boardroom", artObj: "term_sheet",
        outcomes: [
          { id: seedTag + "_o1a", title: txt.o1t, text: txt.o1x, baseWeight: 60, band: "high", provenanceLevel: 4, deltas: mkDeltas(6, -4), modifiers: [], next: nextTarget },
          { id: seedTag + "_o1b", title: txt.o2t, text: txt.o2x, baseWeight: 40, band: "moderate", provenanceLevel: 4, deltas: mkDeltas(3, -6), modifiers: [], next: nextTarget },
        ],
        next: nextTarget,
      },
      {
        id: "c2", label: txt.c2, tradeoff: txt.tc2, requires: "",
        testsBoundary: firstTension, severityNote: constraintNote ? constraintNote.slice(0, 72) : "",
        threatens: firstTension ? [firstTension] : [],
        deltas: mkDeltas(8, -7),
        zone: "transit_bridge", action: "headwind", mood: "storm", actorMode: "duo_split", prop: "coin_stack",
        artEnv: "viaduct", artObj: "runway_ledger",
        outcomes: [
          { id: seedTag + "_o2a", title: txt.o1t, text: txt.o1x, baseWeight: 55, band: "moderate", provenanceLevel: 4, deltas: mkDeltas(8, -7), modifiers: [], next: nextTarget },
          { id: seedTag + "_o2b", title: txt.o2t, text: txt.o2x, baseWeight: 45, band: "low", provenanceLevel: 4, deltas: mkDeltas(2, -9), modifiers: [], next: nextTarget },
        ],
        next: nextTarget,
      },
      {
        id: "c3", label: txt.c3, tradeoff: txt.tc3, requires: "",
        testsBoundary: "", severityNote: "",
        deltas: { [idLast]: 6, [id0]: -3 },
        zone: "cafe_table", action: "talk_table", mood: "dusk", actorMode: "duo_close", prop: "compass",
        artEnv: "cafe", artObj: "compass_node",
        outcomes: [
          { id: seedTag + "_o3a", title: txt.o1t, text: txt.o1x, baseWeight: 65, band: "high", provenanceLevel: 4, deltas: { [idLast]: 6, [id0]: -3 }, modifiers: [], next: nextTarget },
          { id: seedTag + "_o3b", title: txt.o2t, text: txt.o2x, baseWeight: 35, band: "moderate", provenanceLevel: 4, deltas: { [idLast]: 3, [id1]: -5 }, modifiers: [], next: nextTarget },
        ],
        next: nextTarget,
      },
    ];

    const pathObj = {
      id: pathId,
      title: txt.title,
      summary: txt.summary,
      best: [txt.best],
      costs: [txt.cost],
      assumptions: elig.assumptions.slice(0, 2),
      prologue: txt.prologue,
      fitSummary: constraintNote || txt.best,
      boundaryNote: firstTension ? (localizedNnName(resolveReceiptLangPack(kase, { lang: L }), firstTension, "") + ": " + txt.cost) : "",
      isCustomPath: true,
      customPathId: cpId,
      customPathMeta: { proposal: cleanProp, status: elig.status, createdAt: Date.now() },
      start_event: ev1Id,
      anim: ["viaduct", { time: "dusk", obj: "compass_node" }],
      zone: "transit_bridge",
      mood: "dusk",
      actorMode: "duo_tension",
      prop: "compass",
      start: {},
    };

    const events = {
      [ev1Id]: {
        id: ev1Id, chapter: txt.ch1, title: txt.t1, narrative: txt.n1, prompt: txt.p1,
        provenanceLevel: 4, zone: "office_tower", action: "talk_table", mood: "dusk", actorMode: "duo_tension", prop: "contract",
        anim: ["viaduct", { time: "dusk" }],
        causalNode: { stage: "intermediate_event", control: "mixed", irreversible: false, warningSign: constraintNote, mechanism: txt.best, alternativeCauses: [txt.cost], provenanceLevel: 3 },
        counterfactuals: [],
        blindSpotRevealed: { topic: "custom_constraint", title: txt.bsTitle, insight: txt.bsInsight, surfacedVia: "discovery", provenanceLevel: 3 },
        characterPerspective: { speaker: speakerName, role: speakerRole, incentive: txt.best, stance: txt.perspStance, quote: txt.perspQuote, remembersPrior: true, reactionToPrior: cleanProp.slice(0, 70) },
        choices: mkChoices(ev2Id, cpId + "_1"),
        why: { text: txt.bsInsight, evidence: [] },
        tags: [],
      },
      [ev2Id]: {
        id: ev2Id, chapter: txt.ch2, title: txt.t2, narrative: txt.n2, prompt: txt.p2,
        provenanceLevel: 4, zone: "horizon_overlook", action: "look_horizon", mood: "dusk", actorMode: "duo_split", prop: "compass",
        anim: ["horizon", { time: "dusk" }],
        causalNode: { stage: "turning_point", control: "mixed", irreversible: true, warningSign: constraintNote, mechanism: txt.cost, alternativeCauses: [], provenanceLevel: 4 },
        counterfactuals: [],
        blindSpotRevealed: { topic: "second_order_cost", title: txt.bsTitle, insight: txt.endI, surfacedVia: "consequence", provenanceLevel: 4 },
        characterPerspective: { speaker: speakerName, role: speakerRole, incentive: txt.cost, stance: txt.perspStance, quote: txt.perspQuote, remembersPrior: true, reactionToPrior: txt.c1 },
        choices: mkChoices("@end", cpId + "_2"),
        why: { text: txt.endI, evidence: [] },
        tags: [],
      },
    };

    const endings = [
      {
        id: pathId + "_end_pos",
        title: txt.title,
        summary: txt.endH,
        if: { path: pathId, min: { [id0]: 52 } },
        anim: ["horizon", { time: "dawn" }],
        conclusion: {
          title: txt.title,
          classification: "mixed",
          headline: txt.endH,
          whatHappened: txt.n2,
          gained: [{ item: txt.endG, whyItMatters: txt.endH }],
          sacrificed: { immediate: txt.endS, longTerm: txt.bsInsight, hidden: txt.endI },
          uncertain: [{ question: txt.endU, control: "external" }],
          deeperInsight: txt.endI,
          reflectionQuestion: txt.p2,
        },
      },
      {
        id: pathId + "_end_fb",
        title: txt.title,
        summary: txt.endH,
        if: { path: pathId },
        anim: ["viaduct", { time: "dusk" }],
        conclusion: {
          title: txt.title,
          classification: "mixed",
          headline: txt.endH,
          whatHappened: txt.n2,
          gained: [{ item: txt.endG, whyItMatters: txt.endH }],
          sacrificed: { immediate: txt.endS, longTerm: txt.bsInsight, hidden: txt.endI },
          uncertain: [{ question: txt.endU, control: "external" }],
          deeperInsight: txt.endI,
          reflectionQuestion: txt.p2,
        },
      },
    ];

    return {
      id: cpId,
      transitionBanner: txt.emerges,
      eligibility: elig,
      pathObj,
      events,
      endings,
      startEventId: ev1Id,
      actionLabel: txt.title,
      transitionTitle: txt.emerges,
      transitionText: txt.summary,
      initialDeltas: { [id0]: 3 },
    };
  }

  function forkCustomBranch(kase, run, branchSpec) {
    if (!run || !branchSpec) throw new Error("missing run or branchSpec");
    const next = JSON.parse(JSON.stringify(run));
    const before = Object.assign({}, next.vars);
    const stepIdx = (next.history || []).length;
    const rawDeltas = applyDeltasObj(next, kase, branchSpec.initialDeltas || {});
    const sc = scaleDeltasWithProfile(next, kase, rawDeltas);
    const appliedDeltas = sc.deltas;
    for (const k in appliedDeltas) if (k in next.vars) next.vars[k] = clamp(next.vars[k] + appliedDeltas[k]);
    const stepConflicts = detectNonNegotiableConflicts(kase, next, { id: next.eventId }, { label: branchSpec.actionLabel || branchSpec.pathObj.title }, null, appliedDeltas, sc.adjustments);
    const rec = {
      step: stepIdx,
      eventId: next.eventId || branchSpec.startEventId,
      choiceId: branchSpec.id,
      label: branchSpec.actionLabel || (branchSpec.pathObj && branchSpec.pathObj.title) || "Custom Path",
      outcomeTitle: branchSpec.transitionTitle || "A new possibility emerges...",
      outcomeText: branchSpec.transitionText || "",
      outcomeBand: "moderate",
      deltas: appliedDeltas,
      profileAdjustments: sc.adjustments,
      nonNegotiableConflicts: stepConflicts,
      before,
      after: Object.assign({}, next.vars),
      statusAfter: Object.assign({}, next.statusMap),
      flagsAfter: (next.flags || []).slice(),
      isCustomPathFork: true,
      customPathId: branchSpec.id,
      customPathPathId: branchSpec.pathObj && branchSpec.pathObj.id,
      nextEventId: branchSpec.startEventId,
    };
    next.history.push(rec);
    next.memoryState = ensureMemoryState(kase, next);
    applyStepToMemory(next.memoryState, kase, next, stepIdx, { id: rec.eventId, title: rec.outcomeTitle }, { label: rec.label }, { title: rec.outcomeTitle }, appliedDeltas, [], stepConflicts, false);
    next.originPathId = next.originPathId || next.pathId;
    next.pathId = (branchSpec.pathObj && branchSpec.pathObj.id) || next.pathId;
    next.customPathId = branchSpec.id;
    next.eventId = branchSpec.startEventId;
    next.status = "active";
    next.endingId = null;
    next.updatedAt = Date.now();
    return next;
  }

  function analyzeContributionLocal(kase, runOrNull, payload, lang) {
    payload = payload || {};
    const L = lang || payload.lang || (kase && kase.lang) || "en";
    const story = scrubReceiptText(payload.whatActuallyHappened || payload.storyText || "").slice(0, 600);
    const diffList = Array.isArray(payload.whatWasDifferent) ? payload.whatWasDifferent.map((x) => scrubReceiptText(x)).filter(Boolean) : [];
    const diffNote = scrubReceiptText(payload.whatWasDifferentNote || "").slice(0, 240);
    const incList = Array.isArray(payload.whatShouldInclude) ? payload.whatShouldInclude.map((x) => scrubReceiptText(x)).filter(Boolean) : [];
    const incNote = scrubReceiptText(payload.whatShouldIncludeNote || payload.nuanceText || "").slice(0, 240);
    const combined = [diffList.join(", "), diffNote, story, incList.join(", "), incNote].filter(Boolean).join(" ");

    const qualityFlags = [];
    const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(combined);
    const hasPhone = /(?:\+?\d[\d\s\-()]{7,}\d)/.test(combined);
    const hasId = /\b\d{12,19}\b/.test(combined);
    if (hasEmail || hasPhone || hasId) qualityFlags.push("pii_detected");
    if (CP_CRISIS_RE.test(combined) || CP_HARM_RE.test(combined)) qualityFlags.push("harm_or_attack");
    if (/(.)\1{9,}/.test(combined)) qualityFlags.push("spam");
    if (combined.trim().length < 15) qualityFlags.push("short_detail");

    const perspPref = String(payload.perspectiveType || "").trim().toLowerCase();
    const expType = perspPref === "personal_experience" || perspPref === "first_person"
      ? "first_person"
      : perspPref === "observed_other" || perspPref === "second_hand"
      ? "second_hand"
      : perspPref === "domain_knowledge" || perspPref === "professional_opinion"
      ? "professional_opinion"
      : perspPref === "general_opinion" || perspPref === "general_suggestion"
      ? "general_suggestion"
      : (payload.hasPersonalExperience === "yes" || payload.hasPersonalExperience === true)
      ? "first_person"
      : payload.hasPersonalExperience === "related"
      ? "second_hand"
      : payload.realityMatch === "domain_knowledge"
      ? "professional_opinion"
      : "general_suggestion";

    const consentScopeRaw = String(payload.consentScope || "").trim().toLowerCase();
    const consentScope = ["private_device", "anonymous_review", "attributed_review"].includes(consentScopeRaw)
      ? consentScopeRaw
      : (payload.visibilityIntent === "private_only" ? "private_device" : "anonymous_review");

    const expLabels = ({
      zh: {
        first_person: "亲历一手经验",
        second_hand: "转述经历",
        professional_opinion: "专业见解",
        general_suggestion: "一般性建议",
        hypothetical: "假设性推演",
      },
      vi: {
        first_person: "Trải nghiệm trực tiếp",
        second_hand: "Kể lại gián tiếp",
        professional_opinion: "Ý kiến chuyên môn",
        general_suggestion: "Gợi ý chung",
        hypothetical: "Ví dụ giả định",
      },
      id: {
        first_person: "Pengalaman orang pertama",
        second_hand: "Kisah orang lain",
        professional_opinion: "Pendapat profesional",
        general_suggestion: "Saran umum",
        hypothetical: "Contoh hipotetis",
      },
      ja: {
        first_person: "一次体験",
        second_hand: "伝聞・他者の体験",
        professional_opinion: "専門的見解",
        general_suggestion: "一般的な提案",
        hypothetical: "仮説的な例",
      },
      ko: {
        first_person: "1인칭 직접 경험",
        second_hand: "간접 전달 경험",
        professional_opinion: "전문적 의견",
        general_suggestion: "일반 제안",
        hypothetical: "가상 예시",
      },
      es: {
        first_person: "Experiencia en primera persona",
        second_hand: "Relato de terceros",
        professional_opinion: "Opinión profesional",
        general_suggestion: "Sugerencia general",
        hypothetical: "Ejemplo hipotético",
      },
      fr: {
        first_person: "Expérience directe",
        second_hand: "Récit rapporté",
        professional_opinion: "Avis professionnel",
        general_suggestion: "Suggestion générale",
        hypothetical: "Exemple hypothétique",
      },
      de: {
        first_person: "Eigene Erfahrung",
        second_hand: "Bericht aus zweiter Hand",
        professional_opinion: "Fachliche Einschätzung",
        general_suggestion: "Allgemeiner Hinweis",
        hypothetical: "Hypothetisches Beispiel",
      },
      en: {
        first_person: "First-person experience",
        second_hand: "Second-hand account",
        professional_opinion: "Professional opinion",
        general_suggestion: "General suggestion",
        hypothetical: "Hypothetical example",
      },
    })[L] || {
      first_person: "First-person experience",
      second_hand: "Second-hand account",
      professional_opinion: "Professional opinion",
      general_suggestion: "General suggestion",
      hypothetical: "Hypothetical example",
    };
    const expLabel = expLabels[expType] || expLabels.general_suggestion;

    const diffTagLabels = ({
      zh: {
        financial: "财务假设不现实",
        choices: "可选方案不完整",
        consequences: "后果过于简化",
        missing_person: "漏掉关键人物或现实责任",
        sequence: "事件发展顺序不准确",
      },
      vi: {
        financial: "Giả định tài chính chưa sát",
        choices: "Các lựa chọn chưa đủ",
        consequences: "Hệ quả quá đơn giản",
        missing_person: "Thiếu nhân vật hoặc trách nhiệm quan trọng",
        sequence: "Trình tự diễn biến chưa chuẩn",
      },
      id: {
        financial: "Asumsi finansial",
        choices: "Pilihan yang tersedia belum lengkap",
        consequences: "Konsekuensi terlalu disederhanakan",
        missing_person: "Kurang tokoh kunci atau kewajiban",
        sequence: "Urutan kejadian kurang tepat",
      },
      ja: {
        financial: "金銭面の前提",
        choices: "選択肢が不十分",
        consequences: "結果が単純化されすぎている",
        missing_person: "重要な人物や責任が抜けている",
        sequence: "出来事の順序が不正確",
      },
      ko: {
        financial: "재정적 가정",
        choices: "선택지 부족",
        consequences: "결과의 지나친 단순화",
        missing_person: "핵심 인물 또는 의무 누락",
        sequence: "사건 순서의 부정확함",
      },
      es: {
        financial: "Supuestos financieros",
        choices: "Opciones disponibles incompletas",
        consequences: "Consecuencias demasiado simplificadas",
        missing_person: "Falta una persona clave o deber real",
        sequence: "Secuencia de hechos inexacta",
      },
      fr: {
        financial: "Hypothèses financières",
        choices: "Choix proposés incomplets",
        consequences: "Conséquences trop simplifiées",
        missing_person: "Personne clé ou devoir manquant",
        sequence: "Ordre des événements inexact",
      },
      de: {
        financial: "Finanzielle Annahmen",
        choices: "Verfügbare Optionen unvollständig",
        consequences: "Folgen zu stark vereinfacht",
        missing_person: "Schlüsselperson oder Pflicht fehlt",
        sequence: "Ereignisabfolge ungenau",
      },
      en: {
        financial: "Financial assumptions",
        choices: "Available choices incomplete",
        consequences: "Consequences oversimplified",
        missing_person: "Missing key person or duty",
        sequence: "Sequence of events inaccurate",
      },
    })[L] || {
      financial: "Financial assumptions",
      choices: "Available choices incomplete",
      consequences: "Consequences oversimplified",
      missing_person: "Missing key person or duty",
      sequence: "Sequence of events inaccurate",
    };
    const incTagLabels = ({
      zh: {
        missing_decision: "补充关键抉择",
        alt_path: "补充替代路径",
        overlooked_risk: "补充易忽略风险",
        realistic_cost: "更真实的代价",
        intermediate_event: "中间关键事件",
        other_perspective: "他人视角反应",
        practical_constraint: "现实约束条件",
        alt_outcome: "不同结局走向",
      },
      vi: {
        missing_decision: "Quyết định còn thiếu",
        alt_path: "Hướng đi thay thế",
        overlooked_risk: "Rủi ro bị bỏ sót",
        realistic_cost: "Hệ quả thực tế hơn",
        intermediate_event: "Diễn biến trung gian",
        other_perspective: "Góc nhìn người liên quan",
        practical_constraint: "Ràng buộc thực tế",
        alt_outcome: "Kết cục khác",
      },
      id: {
        missing_decision: "Keputusan yang terlewat",
        alt_path: "Jalur alternatif",
        overlooked_risk: "Risiko yang terabaikan",
        realistic_cost: "Konsekuensi yang realistis",
        intermediate_event: "Kejadian perantara",
        other_perspective: "Sudut pandang lain",
        practical_constraint: "Batasan praktis",
        alt_outcome: "Hasil alternatif",
      },
      ja: {
        missing_decision: "抜けていた決断",
        alt_path: "代替ルート",
        overlooked_risk: "見落とされたリスク",
        realistic_cost: "現実的な代償",
        intermediate_event: "途中の出来事",
        other_perspective: "別の視点",
        practical_constraint: "現実的な制約",
        alt_outcome: "別の結末",
      },
      ko: {
        missing_decision: "빠진 결정 지점",
        alt_path: "대안 경로",
        overlooked_risk: "간과된 위험",
        realistic_cost: "현실적인 결과",
        intermediate_event: "중간 사건",
        other_perspective: "다른 관점",
        practical_constraint: "현실적 제약",
        alt_outcome: "다른 결과",
      },
      es: {
        missing_decision: "Decisión faltante",
        alt_path: "Ruta alternativa",
        overlooked_risk: "Riesgo pasado por alto",
        realistic_cost: "Consecuencia realista",
        intermediate_event: "Evento intermedio",
        other_perspective: "Otra perspectiva",
        practical_constraint: "Restricción práctica",
        alt_outcome: "Desenlace alternativo",
      },
      fr: {
        missing_decision: "Décision manquante",
        alt_path: "Voie alternative",
        overlooked_risk: "Risque négligé",
        realistic_cost: "Conséquence réaliste",
        intermediate_event: "Événement intermédiaire",
        other_perspective: "Autre point de vue",
        practical_constraint: "Contrainte pratique",
        alt_outcome: "Issue alternative",
      },
      de: {
        missing_decision: "Fehlende Entscheidung",
        alt_path: "Alternativer Pfad",
        overlooked_risk: "Übersehenes Risiko",
        realistic_cost: "Realistische Folge",
        intermediate_event: "Zwischenereignis",
        other_perspective: "Andere Perspektive",
        practical_constraint: "Praktische Einschränkung",
        alt_outcome: "Anderes Ergebnis",
      },
      en: {
        missing_decision: "Missing decision",
        alt_path: "Alternative path",
        overlooked_risk: "Overlooked risk",
        realistic_cost: "Realistic consequence",
        intermediate_event: "Intermediate event",
        other_perspective: "Another perspective",
        practical_constraint: "Practical constraint",
        alt_outcome: "Alternative outcome",
      },
    })[L] || {
      missing_decision: "Missing decision",
      alt_path: "Alternative path",
      overlooked_risk: "Overlooked risk",
      realistic_cost: "Realistic consequence",
      intermediate_event: "Intermediate event",
      other_perspective: "Another perspective",
      practical_constraint: "Practical constraint",
      alt_outcome: "Alternative outcome",
    };
    const flagLabels = ({
      zh: {
        pii_detected: "包含个人敏感信息",
        harm_or_attack: "触发安全审核拦截",
        spam: "包含重复无效内容",
        short_detail: "细节较简略",
      },
      vi: {
        pii_detected: "Có thông tin cá nhân nhạy cảm",
        harm_or_attack: "Vi phạm an toàn nội dung",
        spam: "Nội dung lặp lại bất thường",
        short_detail: "Chi tiết còn ngắn",
      },
      id: {
        pii_detected: "kontak pribadi atau ID terdeteksi",
        harm_or_attack: "tinjauan keamanan terpicu",
        spam: "teks berulang",
        short_detail: "detail masih singkat",
      },
      ja: {
        pii_detected: "個人の連絡先またはIDを検出",
        harm_or_attack: "安全審査が作動",
        spam: "重複テキスト",
        short_detail: "詳細が簡潔すぎます",
      },
      ko: {
        pii_detected: "개인 연락처 또는 식별정보 감지",
        harm_or_attack: "안전 검토가 작동함",
        spam: "반복적인 텍스트",
        short_detail: "세부 내용이 짧음",
      },
      es: {
        pii_detected: "contacto personal o documento detectado",
        harm_or_attack: "revisión de seguridad activada",
        spam: "texto repetitivo",
        short_detail: "detalle breve",
      },
      fr: {
        pii_detected: "coordonnée ou identifiant détecté",
        harm_or_attack: "contrôle de sécurité déclenché",
        spam: "texte répétitif",
        short_detail: "détail bref",
      },
      de: {
        pii_detected: "persönliche Kontaktdaten oder ID erkannt",
        harm_or_attack: "Sicherheitsprüfung ausgelöst",
        spam: "wiederholter Text",
        short_detail: "kurze Angabe",
      },
      en: {
        pii_detected: "personal contact or ID detected",
        harm_or_attack: "safety review triggered",
        spam: "repetitive text",
        short_detail: "brief detail",
      },
    })[L] || {
      pii_detected: "personal contact or ID detected",
      harm_or_attack: "safety review triggered",
      spam: "repetitive text",
      short_detail: "brief detail",
    };
    const cleanSnake = (x) => String(x || "").replace(/\b([a-z]+_[a-z0-9_]+)\b/g, (m) => m.replace(/_/g, " "));
    const diffLabels = diffList.map((x) => diffTagLabels[x] || cleanSnake(x));
    const incLabels = incList.map((x) => incTagLabels[x] || cleanSnake(x));
    const humanFlags = qualityFlags.map((x) => flagLabels[x] || cleanSnake(x));

    const scenarioTitle = scrubReceiptText((kase && kase.title) || payload.caseTitle || "Scenario");
    const relatedDecision = scrubReceiptText(payload.pathTitle || (runOrNull && runOrNull.pathId) || "Current decision");
    const summary = story
      ? story.slice(0, 140)
      : (diffLabels.length ? diffLabels.join(", ") : (incLabels.join(", ") || "Real-world feedback recorded for review"));

    const steps10 = L === "zh" ? [
      "理解玩家描述的真实处境：" + summary,
      "关联场景与决策节点：" + scenarioTitle + " (" + relatedDecision + ")",
      "提取关键事件与实际代价：" + (diffNote || story || "现实中隐性成本更集中").slice(0, 90),
      "核对支持的既有假设：" + (payload.realityMatch === "accurate" ? "认可核心矛盾设定" : "认可基础场景背景"),
      "识别与既有假设的冲突：" + (diffLabels.join("、") || "部分代价或人物反应与现实存在偏差"),
      "发现缺失的抉择点：" + (incLabels.join("、") || incNote || "需要更细分的现实约束节点"),
      "提炼新分支建议：" + (incNote || "补充替代路径与阶段性退路"),
      "跨案例与上下文对比：结合个人资源、时间周期与地域背景保留不确定性",
      "评估清晰度与可信分类：" + expLabel + (humanFlags.length ? "（标记：" + humanFlags.join("、") + "）" : "（表述清晰）"),
      consentScope === "private_device"
        ? "提出非破坏性保存建议：仅保存在你的本地设备，不上传审核队列且不混入已验证来源"
        : "提出非破坏性更新建议：暂存个人库待审核，绝不自动覆盖已完成版本",
    ] : L === "vi" ? [
      "Nắm bắt trải nghiệm thực tế: " + summary,
      "Liên kết kịch bản & quyết định: " + scenarioTitle + " (" + relatedDecision + ")",
      "Trích xuất diễn biến & chi phí: " + (diffNote || story || "Chi phí thực tế xuất hiện sớm hơn").slice(0, 90),
      "Giả định được xác nhận: " + (payload.realityMatch === "accurate" ? "Khung đánh đổi cốt lõi sát thực tế" : "Bối cảnh mở đầu phù hợp"),
      "Giả định bị phản biện: " + (diffLabels.join(", ") || "Chi phí hoặc phản ứng nhân vật còn đơn giản"),
      "Điểm quyết định còn thiếu: " + (incLabels.join(", ") || incNote || "Cần thêm bước kiểm tra ràng buộc"),
      "Ý tưởng nhánh mới: " + (incNote || "Bổ sung hướng thử nghiệm có điều kiện"),
      "Đối chiếu đa trường hợp: Giữ nguyên ngữ cảnh vùng miền và mức độ bất định",
      "Đánh giá độ rõ & phân loại nguồn: " + expLabel + (humanFlags.length ? " (" + humanFlags.join(", ") + ")" : " (rõ ràng)"),
      consentScope === "private_device"
        ? "Đề xuất lưu cục bộ: Chỉ lưu riêng trên thiết bị của bạn, không gửi duyệt và tách biệt khỏi nguồn L1"
        : "Đề xuất cập nhật không ghi đè: Lưu riêng tư chờ kiểm duyệt, không tự động công khai",
    ] : [
      "Experience understood: " + summary,
      "Linked scenario & decision: " + scenarioTitle + " (" + relatedDecision + ")",
      "Extracted events & costs: " + (diffNote || story || "Real-world friction and hidden obligations surfaced").slice(0, 90),
      "Supported scenario assumptions: " + (payload.realityMatch === "accurate" ? "Core trade-off structure holds" : "Baseline dilemma framing aligns"),
      "Contradicted assumptions: " + (diffLabels.join(", ") || "Preset costs or stakeholder reactions understated real friction"),
      "Missing decision points: " + (incLabels.join(", ") || incNote || "Additional constraint checkpoint needed"),
      "Suggested new pathways: " + (incNote || "Add conditional alternative branch preserving relationships"),
      "Cross-case context check: Preserves uncertainty across differing savings, roles, and timelines",
      "Clarity & epistemic classification: " + expLabel + (humanFlags.length ? " (flags: " + humanFlags.join(", ") + ")" : " (clear)"),
      consentScope === "private_device"
        ? "Local-only storage: Kept private on this device, never sent for review or mixed with L1 Sourced Experiences"
        : "Non-destructive proposal: Queued as pending review without overwriting prior completed runs",
    ];

    const rejected = qualityFlags.includes("harm_or_attack") || (hasEmail && hasPhone) || hasId;
    const moderationStatus = rejected
      ? "rejected"
      : (consentScope === "private_device"
        ? "private"
        : (qualityFlags.includes("pii_detected") || qualityFlags.includes("spam") ? "flagged" : "pending_review"));

    return {
      summary,
      relatedDecision,
      extractedEvents: story ? [story.slice(0, 120)] : [],
      supportsAssumptions: [steps10[3]],
      contradictsAssumptions: diffLabels.length ? diffLabels : [steps10[4]],
      missingDecisions: incLabels.length ? incLabels : [steps10[5]],
      suggestedBranches: incNote ? [incNote] : [steps10[6]],
      crossCaseComparison: steps10[7],
      clarityUsefulness: qualityFlags.includes("short_detail") ? "needs_more_detail" : "high",
      recommendedAction: incNote || incList.length ? "review_for_branch" : "review_for_consequence",
      epistemicType: expType,
      consentScope,
      networkSubmissionAllowed: consentScope !== "private_device" && !rejected,
      provenanceLevel: 4,
      isVerifiedL1: false,
      qualityFlags,
      steps10,
      moderationStatus,
      sharedCatalogEligible: false,
      autoPublished: false,
    };
  }

  // =========================================================================
  // WAVE 2B: 4-LEVEL EPISTEMIC PROVENANCE & JOURNEY PACING / BREATHER BEATS
  // =========================================================================
  const PROVENANCE_LEVELS = {
    1: { code: "L1", key: "sourced_experience" },
    2: { code: "L2", key: "ai_synthesis" },
    3: { code: "L3", key: "reasoned_bridge" },
    4: { code: "L4", key: "hypothetical_scenario" },
  };

  function classifyProvenance(item) {
    if (!item || typeof item !== "object") return 3;
    const prov = String(item.provenance || item.provenanceClass || "").toLowerCase();
    // Unreviewed community contributions and custom simulated branches must NEVER classify as L1
    if (
      item.isVerifiedL1 === false ||
      item.consentScope ||
      item.epistemicType ||
      item.isCustomPath ||
      item.isCustomUserPath ||
      item.isCustomPathFork ||
      prov.includes("community") ||
      prov === "user_contribution"
    ) {
      return 4;
    }
    const explicit = Number(item.provenanceLevel);
    if ([1, 2, 3, 4].includes(explicit)) return explicit;
    const url = String(item.url || item.source_url || "");
    if (prov === "sourced_experience") return 1;
    if ((prov === "zhihu_official_api" || prov === "curated_zhihu" || !prov) && /zhihu\.com/i.test(url)) return 1;
    if (prov === "ai_synthesis" || prov === "supported_inference" || prov === "external") return 2;
    if (prov === "reasoned_bridge" || prov === "ai_generated" || prov === "hypothesis") return 3;
    if (prov === "hypothetical_scenario" || prov === "simulated" || prov === "gameplay") return 4;
    return url && /^https:\/\//.test(url) ? 1 : 3;
  }

  function classifyTurnPacing(kase, run, ev, langOverride) {
    const L = inferCaseLang(kase, langOverride);
    const stepIdx = (run && Array.isArray(run.history)) ? run.history.length : 0;
    const isDisruption = Boolean(ev && (ev.shock || ev.stress));
    const isTurning = Boolean((ev && ev.causalNode && ev.causalNode.stage === "turning_point") || stepIdx >= 3);
    const stageKey = stepIdx === 0
      ? "opening_decision"
      : isDisruption
      ? "unexpected_disruption"
      : stepIdx === 1
      ? "preparation"
      : stepIdx === 2
      ? "adaptation"
      : isTurning
      ? "turning_point"
      : "adaptation";

    const promptTxt = String((ev && ev.prompt) || "");
    let promptKind = "decision";
    if (/notice|understand|feel|mean|realize|matter|weigh|reflect|看清|意识到|意味着|衡量|审视|nhận ra|ý nghĩa|suy ngẫm|cân nhắc/i.test(promptTxt) || stepIdx === 2) {
      promptKind = "reflection";
    } else if (/how do you|prepare|set up|handle|build|start|manage|verify|structure|推进|安排|应对|准备|着手|落子|triển khai|chuẩn bị|xử lý|bắt đầu/i.test(promptTxt) || stepIdx === 1) {
      promptKind = "action";
    }

    const stageLabels = ({
      zh: {
        opening_decision: "起点抉择",
        preparation: "筹备阶段",
        adaptation: "适应磨合",
        unexpected_disruption: "意外阻力",
        turning_point: "关键转折",
      },
      vi: {
        opening_decision: "Khởi điểm",
        preparation: "Chuẩn bị thực tế",
        adaptation: "Thích nghi",
        unexpected_disruption: "Biến cố bất ngờ",
        turning_point: "Bước ngoặt",
      },
      id: {
        opening_decision: "Persimpangan Awal",
        preparation: "Persiapan Praktis",
        adaptation: "Adaptasi Nyata",
        unexpected_disruption: "Gangguan Tak Terduga",
        turning_point: "Titik Balik",
      },
      ja: {
        opening_decision: "最初の分岐点",
        preparation: "実務の準備",
        adaptation: "現場での適応",
        unexpected_disruption: "予期せぬ混乱",
        turning_point: "転換点",
      },
      ko: {
        opening_decision: "출발의 기로",
        preparation: "실무 준비",
        adaptation: "현실 적응",
        unexpected_disruption: "예기치 못한 차질",
        turning_point: "전환점",
      },
      es: {
        opening_decision: "Encrucijada inicial",
        preparation: "Preparación práctica",
        adaptation: "Adaptación real",
        unexpected_disruption: "Interrupción inesperada",
        turning_point: "Punto de giro",
      },
      fr: {
        opening_decision: "Carrefour initial",
        preparation: "Préparation concrète",
        adaptation: "Adaptation au réel",
        unexpected_disruption: "Perturbation imprévue",
        turning_point: "Tournant",
      },
      de: {
        opening_decision: "Erste Weggabelung",
        preparation: "Praktische Vorbereitung",
        adaptation: "Reale Anpassung",
        unexpected_disruption: "Unerwartete Störung",
        turning_point: "Wendepunkt",
      },
      en: {
        opening_decision: "Opening Crossroads",
        preparation: "Practical Preparation",
        adaptation: "Real-World Adaptation",
        unexpected_disruption: "Unexpected Disruption",
        turning_point: "Turning Point",
      },
    })[L] || {
      opening_decision: "Opening Crossroads",
      preparation: "Practical Preparation",
      adaptation: "Real-World Adaptation",
      unexpected_disruption: "Unexpected Disruption",
      turning_point: "Turning Point",
    };

    const kindLabels = ({
      zh: { action: "实践行动", decision: "路径抉择", reflection: "洞察审视" },
      vi: { action: "Hành động", decision: "Quyết định", reflection: "Chiêm nghiệm" },
      id: { action: "Tindakan", decision: "Keputusan", reflection: "Refleksi" },
      ja: { action: "行動", decision: "決断", reflection: "内省" },
      ko: { action: "실행", decision: "결정", reflection: "성찰" },
      es: { action: "Acción", decision: "Decisión", reflection: "Reflexión" },
      fr: { action: "Action", decision: "Décision", reflection: "Réflexion" },
      de: { action: "Handlung", decision: "Entscheidung", reflection: "Reflexion" },
      en: { action: "Action", decision: "Decision", reflection: "Reflection" },
    })[L] || {
      action: "Action",
      decision: "Decision",
      reflection: "Reflection",
    };

    return {
      stepIndex: stepIdx,
      stageKey,
      stageLabel: stageLabels[stageKey] || stageLabels.adaptation,
      promptKind,
      promptKindLabel: kindLabels[promptKind] || kindLabels.decision,
    };
  }

  function shouldInsertBreather(kase, run, nextEv) {
    if (!run || run.status !== "active" || !nextEv) return false;
    if (run.customPathId || String(run.pathId || "").startsWith("CP")) return false;
    const steps = Array.isArray(run.history) ? run.history.length : 0;
    return steps === 1 || steps === 3;
  }

  function buildJourneyBreather(kase, run, nextEv, opts) {
    opts = opts || {};
    const L = inferCaseLang(kase, opts.lang);
    const pacing = classifyTurnPacing(kase, run, nextEv, L);
    const evTitleClean = scrubReceiptText((nextEv && nextEv.title) || pacing.stageLabel);
    const rawCap = scrubReceiptText(opts.sceneCaption || (nextEv && nextEv.scene && nextEv.scene.caption) || "");
    const whyTxt = scrubReceiptText((nextEv && nextEv.why && nextEv.why.text) || "");
    const narFirst = scrubReceiptText(String((nextEv && nextEv.narrative) || "").split(/(?<=[.!?。！？])\s+/)[0] || "");
    const sceneObservation = (rawCap && rawCap.toLowerCase() !== evTitleClean.toLowerCase())
      ? rawCap
      : (whyTxt && whyTxt.toLowerCase() !== evTitleClean.toLowerCase() ? whyTxt : (narFirst || rawCap));
    const persp = opts.perspective || (nextEv && nextEv.characterPerspective) || null;
    const bs = opts.blindSpot || (nextEv && nextEv.blindSpotRevealed) || null;
    const lastStep = (run && Array.isArray(run.history) && run.history.length)
      ? run.history[run.history.length - 1]
      : null;

    const stepLbl = lastStep && lastStep.label ? scrubReceiptText(lastStep.label) : "";
    const evTitle = scrubReceiptText((nextEv && nextEv.title) || pacing.stageLabel);
    const copy = ({
      zh: {
        kicker: "场景观察 · 呼吸时刻",
        title: evTitle,
        cta: "观察局势并继续",
        bridgeNote: stepLbl ? `承接上一步「${stepLbl}」后的现实余波` : "",
      },
      vi: {
        kicker: "Quan sát bối cảnh · Nhịp nghỉ",
        title: evTitle,
        cta: "Quan sát & bước tiếp",
        bridgeNote: stepLbl ? `Hệ quả tiếp nối sau khi chọn "${stepLbl}"` : "",
      },
      id: {
        kicker: "Observasi Adegan · Ritme Perjalanan",
        title: evTitle,
        cta: "Amati & melangkah maju",
        bridgeNote: stepLbl ? `Berkembang setelah langkah Anda: "${stepLbl}"` : "",
      },
      ja: {
        kicker: "場面観察 · 呼吸の間",
        title: evTitle,
        cta: "状況を見極めて進む",
        bridgeNote: stepLbl ? `先の選択「${stepLbl}」の余波` : "",
      },
      ko: {
        kicker: "장면 관찰 · 여정의 호흡",
        title: evTitle,
        cta: "관찰하고 한 걸음 나아가기",
        bridgeNote: stepLbl ? `이전 선택 "${stepLbl}" 이후 이어지는 여파` : "",
      },
      es: {
        kicker: "Observación de escena · Ritmo del viaje",
        title: evTitle,
        cta: "Observar y avanzar",
        bridgeNote: stepLbl ? `Desplegándose tras tu paso: "${stepLbl}"` : "",
      },
      fr: {
        kicker: "Observation de scène · Rythme du récit",
        title: evTitle,
        cta: "Observer et avancer",
        bridgeNote: stepLbl ? `Dans le sillage de votre choix : « ${stepLbl} »` : "",
      },
      de: {
        kicker: "Szenenbeobachtung · Erzählrhythmus",
        title: evTitle,
        cta: "Beobachten & weitergehen",
        bridgeNote: stepLbl ? `Nachwirkung deines Schritts: „${stepLbl}“` : "",
      },
      en: {
        kicker: "Scene Observation · Journey Pacing",
        title: evTitle,
        cta: "Observe & step forward",
        bridgeNote: stepLbl ? `Unfolding after your move: "${stepLbl}"` : "",
      },
    })[L] || {
      kicker: "Scene Observation · Journey Pacing",
      title: evTitle,
      cta: "Observe & step forward",
      bridgeNote: stepLbl ? `Unfolding after your move: "${stepLbl}"` : "",
    };

    return {
      isBreather: true,
      eventId: (nextEv && nextEv.id) || (run && run.eventId) || "",
      stageKey: pacing.stageKey,
      stageLabel: pacing.stageLabel,
      kicker: copy.kicker,
      title: copy.title,
      bridgeNote: copy.bridgeNote,
      sceneObservation,
      perspective: persp ? {
        speaker: scrubReceiptText(persp.speaker || ""),
        role: scrubReceiptText(persp.role || ""),
        quote: scrubReceiptText(persp.quote || persp.stance || ""),
        reactionToPrior: scrubReceiptText(persp.reactionToPrior || ""),
      } : null,
      discovery: bs ? {
        title: scrubReceiptText(bs.title || ""),
        insight: scrubReceiptText(bs.insight || bs.text || ""),
      } : null,
      provenanceLevel: (nextEv && nextEv.why && Array.isArray(nextEv.why.evidence) && nextEv.why.evidence.length) ? 3 : 4,
      ctaLabel: copy.cta,
    };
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
    lockedChoices,
    choiceAvailability,
    normalizeProfile,
    buildProfileSummary,
    mapBoundaryToNnIds,
    scaleDeltasWithProfile,
    precheckChoiceConflict,
    detectNonNegotiableConflicts,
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
    ensureMemoryState,
    summarizeMemoryForAI,
    updateMemoryFromAI,
    buildPriceReceipt,
    buildPathComparison,
    evaluateCustomPathInput,
    buildLocalCustomPathBranch,
    forkCustomBranch,
    analyzeContributionLocal,
    PROVENANCE_LEVELS,
    classifyProvenance,
    hasMeaningfulProfile,
    classifyTurnPacing,
    shouldInsertBreather,
    buildJourneyBreather,
  };
});
