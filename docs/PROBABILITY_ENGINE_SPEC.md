# WHAT IF? Probability Engine Specification (`v2.0-illustrative`)

This document specifies the exact mathematical, seeding, constraint, and replay behavior implemented in `static/engine.js`.

## 1. Design Principles & Honesty Boundary

1. **Illustrative assumptions, never forecasts:** Every base weight and modifier in `static/data/*/*.json` is an authored simulation assumption (`probModelVersion: "2.0-illustrative"`), never presented as real-world labor, startup, or admission statistics.
2. **Qualitative UI framing:** Internally, mutually exclusive outcomes in every pool sum to `100.0%`. Externally in the UI, outcomes are framed via qualitative likelihood bands (`high`: >= 45%, `moderate`: 20% to 44.9%, `low`: < 20%) with an optional collapsible *Simulation model inspector* explicitly badged as illustrative.
3. **Zero runtime LLM probability invention:** All weights and modifiers are statically authored, versioned, and unit-tested.

---

## 2. Dual-Stream Seeded PRNG (`mulberry32`)

Every run stores two 32-bit unsigned integer seeds:
- `run.seed`: master decision/outcome seed.
- `run.worldSeed`: external environment seed.

```javascript
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

- **Stream W (World Context):** Initialized once at `startRun` from `mulberry32(worldSeed)` to sample:
  - `market_climate`: `"expanding"` (25%), `"steady"` (50%), `"tight"` (25%)
  - `funding_climate`: `"open"` (25%), `"selective"` (50%), `"constrained"` (25%)
  - `admin_friction`: `"smooth"` (30%), `"standard"` (45%), `"delayed"` (25%)
  - `timing_window`: `"early"` (30%), `"normal"` (45%), `"crowded"` (25%)
- **Stream O (Per-Step Outcome Draw):** Derived per step via `hashSeed(run.seed + "|" + stepIndex + "|" + eventId + "|" + choiceId)`. Using a keyed step hash guarantees that in **Same World, Different Choice** mode, changing one choice alters downstream state and probabilities without causing unrelated steps to drift arbitrarily.

---

## 3. Three-Layer Probability Resolution

### Layer A: Hard Constraints Gate (Possibility Filter)
Before sampling any outcome pool `choice.outcomes`, the engine filters to eligible outcomes:
```
eligible = choice.outcomes.filter(o => holds(o.if, nextRun, kase))
```
- If an outcome fails its hard constraint (for example, enrolling without viable funding or relocating without work authorization), its effective probability is strictly `0%`.
- Every authored choice guarantees at least one unconditional fallback outcome so `eligible.length >= 1` always holds.

### Layer B: Conditional Modifiers & Normalization
For each eligible outcome `o`:
```
rawScore(o) = max(1, o.baseWeight + sum(m.add for m in o.modifiers where holds(m.if, nextRun, kase)))
P(o) = rawScore(o) / sum(rawScore(x) for x in eligible)
```
- All normalized probabilities `pct = P(o) * 100` sum to exactly `100.0%` (verified within `1e-6` in tests).
- Modifiers are bounded (`[-25, +35]`) and documented with a human-readable `reason` string so the UI inspector can explain which state variables or world conditions shifted the odds.

### Layer C: Shared World Event Injection & Anti-Streak Dampening
After an outcome resolves its `target` event (when `target !== "@end"` and `target !== "@return"`):
1. If `run.mode === "stress_test"`, check `kase.stress` anchors first (each fires at most once).
2. Otherwise, check eligible `kase.sharedEvents` whose `if` holds, which have not fired yet, and whose `before` or `chapter` matches.
3. **Anti-streak dampening:** If the previous history entry had `shock === true`, any candidate event with `shock === true` is skipped so two extreme adverse shocks never occur back-to-back without explicit narrative cause.
4. Eligible shared event draws against `clamp(baseChance + modifierSum, 0.02, 0.45)` using `hashSeed(run.worldSeed + "|sh|" + stepIndex + "|" + candidate.id)`. When triggered, `next.returnTo = target` and `next.eventId = candidate.eventId`.

---

## 4. Probability Snapshot Schema (Stored per Step)

Every entry in `run.history` stores an immutable snapshot at draw time:
```json
{
  "step": 3,
  "eventId": "ma_a7",
  "choiceId": "apply_merit_aid",
  "label": "Apply to three merit fellowships",
  "outcomeId": "partial_award",
  "outcomeTitle": "Partial fellowship awarded",
  "outcomeBand": "moderate",
  "shock": false,
  "probabilitySnapshot": {
    "modelVersion": "2.0-illustrative",
    "roll": 0.4128,
    "distribution": [
      { "id": "full_award", "title": "Full scholarship", "pct": 18.2, "band": "low", "reasons": ["High academic readiness"] },
      { "id": "partial_award", "title": "Partial fellowship", "pct": 38.6, "band": "moderate", "reasons": ["Selective funding pool"] },
      { "id": "no_award", "title": "Admission without funding", "pct": 29.5, "band": "moderate", "reasons": [] },
      { "id": "waitlist_aid", "title": "Funding waitlist", "pct": 13.7, "band": "low", "reasons": [] }
    ]
  }
}
```

---

## 5. Four Replay Modes (`replayRun(kase, run, mode, opts)`)

| Mode | `seed` | `worldSeed` & `worldContext` | Prior History | Purpose |
|---|---|---|---|---|
| `fresh_future` | New random seed | New random `worldSeed` + fresh `worldContext` | Reset to step 0 (same profile & path) | Experience how the same decision unfolds in a different world. |
| `same_world` | **Preserved** from parent | **Preserved** from parent | Reset to step 0 (same profile & path) | Change choices inside the exact same simulated external conditions. |
| `stress_test` | New seed | Adverse preset (`tight`, `constrained`, `delayed`, `crowded`) | Reset to step 0 (same profile & path) | Test resilience under explicit adverse scenario assumptions. |
| `branch_here` | **Preserved** from parent | **Preserved** from parent | Replays `0..atIndex-1` identically; creates child run (`parentRunId`) | Rewind to any checkpoint and branch while keeping original run immutable. |
