# WHAT IF? State Transition & Constraint Specification (v5)

This document defines the numeric state vector, non-numeric categorical status fields, causal delta bounds, and hard-constraint rules enforced by `static/engine.js`.

## 1. Numeric State Vector (Bounded `0..100`)

Each case exposes **6 core indicators** mapped to the unified life-simulation dimensions. No single "overall success score" exists; trade-offs remain visible across independent axes.

| Core Dimension | `career` ID | `startup` ID | `masters` ID | Causal Role in Modifiers |
|---|---|---|---|---|
| Cash & Runway | `cash_runway` | `cash_runway` | `cash_runway` | Gates relocation affordability, startup survival, and Master's funding gap viability. |
| Time & Energy Capacity | `time_capacity` | `time_capacity` | `time_capacity` | Shifts burnout risk, dual-search execution quality, and work+study completion odds. |
| Skill & Role Readiness | `skill_readiness` | `skill_readiness` | `skill_readiness` | Shifts interview pass weights, MVP execution quality, and admission/academic competitiveness. |
| Progress / Validation | `career_momentum` | `validation` | `academic_progress` | Tracks role seniority, verified paying demand, or academic/thesis standing. |
| Network & Trust | `network_trust` | `network_trust` | `network_trust` | Unlocks referrals, mentor events, co-founder alignment, and employer support. |
| Wellbeing & Flexibility | `wellbeing` (plus `flexibility` tracked via flags/modifiers) | `wellbeing` | `wellbeing` | Tracks accumulated pressure, recovery buffer, and resilience against shocks. |

*(Note: All 6 HUD indicators stay strictly within `[0, 100]` via `clamp()`. Every choice delta and outcome delta is recorded separately in `history[i].before`, `history[i].after`, `history[i].choiceDeltas`, and `history[i].outcomeDeltas`.)*

---

## 2. Non-Numeric Categorical Status (`run.statusMap`)

Numeric bars alone cannot express binary/categorical life constraints. Every run maintains `run.statusMap` (key -> string token), updated via `initialStatus`, `choice.setStatus`, and `outcome.setStatus`:

| Status Key | Allowed Values | Enforced Constraints |
|---|---|---|
| `employment` | `employed`, `notice`, `searching`, `founder`, `student`, `transition` | Path B/C startup and Path B/C masters preserve `employed` until an explicit resignation/commitment decision occurs. |
| `academic` | `none`, `preparing`, `applied`, `admitted`, `enrolled`, `graduated`, `deferred` | `masters` First Semester (`ma_a10`) requires `academic: "admitted"` (or `"enrolled"`) AND `funding: "verified"` AND `visa: "cleared"`. |
| `visa` | `not_needed`, `unverified`, `pending`, `delayed`, `cleared`, `refused` | Abroad onboarding (`ca_a8`) and abroad First Semester (`ma_a10`) cannot trigger while `visa` is `refused` or `unverified`. |
| `funding` | `unassessed`, `gap`, `partial`, `verified`, `strained` | `masters` admission (`ma_a5`) NEVER sets `funding: "verified"`; the player must clear the mandatory Funding Gap Gate (`ma_a8`). |
| `commitment` | `exploring`, `dual_track`, `committed_abroad`, `committed_local`, `solo_founder`, `cofounder_aligned`, `paused` | Prevents contradictory late-stage endings (e.g., receiving a co-founder equity ending without ever partnering). |

---

## 3. Hard Prerequisite & Exclusion Rules (`holds()`)

`holds(cond, run, kase)` evaluates every key with logical AND (and `any: [...]` with logical OR):

- `path`: matches `run.pathId`
- `flag` / `all`: every listed flag exists in `run.flags`
- `noflag` / `none`: none of the listed flags exist in `run.flags`
- `anyFlag`: at least one listed flag exists in `run.flags`
- `min` / `max`: numeric bounds on `run.vars[k]`
- `status`: exact or array match on `run.statusMap[k]`
- `world`: exact or array match on `run.worldContext[k]`
- `visited` / `notVisited`: checks `run.history` event IDs
- `profile`: matches baseline profile selections

### Critical Cross-Path Continuity Guarantees (Unit-Tested)
1. **Master's Path B (`Work First`) Isolation:** Path B starts with `employment: "employed"`, `academic: "none"`. No Path B node transitions to `ma_a10` (First Semester) unless the user explicitly enters `ma_b9` (Master's Re-Entry), receives admission, and passes funding + visa checks.
2. **Master's Scholarship != Funding:** Selecting a scholarship application sets `flag: "scholarship_applied"`, NEVER `funding: "verified"`. Outcome draws distinguish `full_award`, `partial_award`, `no_award`, and `waitlist_aid`; all admitted outcomes must pass `ma_a8` (Funding Gap Gate).
3. **Startup Path C (`Validate / Co-founder First`) Isolation:** Path C preserves `employment: "employed"` and never enters `st_a5` (Full-time Launch) or `st_a10` (Full-time Runway Crisis) unless the user passes `st_c8` (Commitment Decision) with `flag: "committed_fulltime"`.
4. **Startup Path B (`Side Project`) Go/No-Go Gate:** Path B never auto-quits; transitioning to full-time requires passing `st_b8` with validated evidence and viable runway.
5. **Career Path C (`Dual-Market`) Earned Transition:** Path C only enters overseas relocation (`ca_a6`) if `flag: "abroad_offer"` holds, and only enters local onboarding (`ca_b5`) if `flag: "local_offer"` holds.

---

## 4. Causal State Delta Principles

- Every choice carries a genuine trade-off (at least one positive and one negative effect, or a direct risk/opportunity shift) bounded within `[-15, +15]` per step.
- Profile baseline calibration adjusts starting indicators cleanly (e.g., low savings lowers starting `cash_runway` by 15; fluent language raises starting `skill_readiness` by 10; dependents constraint lowers starting `time_capacity` by 10).
- Profile edits start a new run rather than mutating historical runs.
