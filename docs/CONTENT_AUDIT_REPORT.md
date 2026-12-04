# WHAT IF? Content Audit Report (v4 Baseline -> v5 Rebuild)

Audit date: 4 Dec 2026
Scope: Complete inventory of authored scenario files in `static/data/en/{career,startup,masters}.json` and simulation engine `static/engine.js` prior to v5 probabilistic rebuild.

## 1. Executive Summary

The v4 baseline ships **38 total authored events** across all three cases (`career`: 22, `startup`: 8, `masters`: 8) driven by a 176-line deterministic engine (`static/engine.js`). While all 21 real Zhihu evidence cards (`zhihu_official_api`) are verified and properly attributed, the scenario graphs suffer from severe structural compression, forced path convergence, missing hard constraints, and zero probabilistic variation.

| Case | v4 Paths | v4 Events | v4 Endings | Verified Zhihu Cards | Core Structural Failure |
|---|---:|---:|---:|---:|---|
| `career` | 3 | 22 | 6 | 9 | Path B (`b1..b5`) and Path C (`c1..c5`) are 100% linear 5-step chains; every choice leads to the exact same next event. |
| `startup` | 3 | 8 | 6 | 6 | Paths A, B, and C all funnel into the exact same 4 shared nodes (`interviews -> launch -> cash -> review`); Path C ("Stay employed and wait") still launches a product in Month 4 and faces a cash crisis in Month 7. |
| `masters` | 3 | 8 | 6 | 6 | Paths A, B, and C all funnel into `budget -> term -> opportunity -> after`; selecting **Work First** (`work_now`) or `delay_year` still teleports the user into `Month 8: The first term` and `Month 18: After graduation`. |

---

## 2. Complete Inventory of v4 Events & Identified Bugs

### 2.1 Case 01: `career` (22 events)
- **Path A (Move abroad):** `a1`, `a1_deferred`, `a2`, `a2_visa`, `a3`, `a3_search`, `a4` (3 variants), `a4_family`, `a5`, `st_a`
  - **Defect C1-1 (Missing recruitment funnel):** `a2` jumps straight to `a3` ("The offer") with no screening, interview, rejection, waitlist, or offer-withdrawal mechanics.
  - **Defect C1-2 (Deterministic visa & offer outcomes):** `a2_visa` only triggers if the user explicitly checked `visa_uncertain` in profile or clicked `assume_ok`; otherwise work authorization is silently assumed solved.
  - **Defect C1-3 (No relocation cost/logistics gate):** Accepting `a3` teleports directly to `a4` ("The first 90 days") without a relocation/visa preparation stage.
- **Path B (Stay locally):** `b1 -> b2 -> b3 -> b4 -> b5 -> @end`, `st_b`
  - **Defect C1-4 (Linear quiz rail):** Every single choice in `b1` goes to `b2`, every choice in `b2` goes to `b3`, every choice in `b3` goes to `b4`, every choice in `b4` goes to `b5`. Choices change indicator numbers only, never the timeline or unlocked events.
  - **Defect C1-5 (No local job search / manager / restructuring dynamics):** Assumes stable employment throughout; international option (`b3`) appears regardless of readiness or market climate.
- **Path C (Dual-market search):** `c1 -> c2 -> c3 -> c4 -> c5 -> @end`, `st_c`
  - **Defect C1-6 (Linear rail with guaranteed dual offers):** `c3` ("Offers on different clocks") always assumes offers exist in both markets, with no outcome where neither market responds, only one responds, or capacity overload causes interview failure.

### 2.2 Case 02: `startup` (8 events)
- **Nodes:** `leap_a`, `leap_b`, `leap_c`, `interviews` (2 variants), `launch`, `cash` (2 variants), `review`, `st_s1`
  - **Defect S2-1 (Severe path collapse):** All 4 choices of `leap_a`, `leap_b`, and `leap_c` immediately converge on `interviews -> launch -> cash -> review -> @end`.
  - **Defect S2-2 (Contradictory timeline on Path C):** A player who chooses Path C ("Stay employed and wait") and clicks `save_hard` is immediately pushed into `Month 2: What customers say`, `Month 4: The launch`, and `Month 7: Cash pressure` as if they had quit and built a startup.
  - **Defect S2-3 (Missing Path B employment/IP & Go/No-Go boundaries):** No employer IP conflict check, no weekly time-capacity overload mechanic, and no earned Go/No-Go resignation threshold.
  - **Defect S2-4 (Missing Path C co-founder lifecycle):** No co-founder search, compatibility test, paid pilot validation, or equity/vesting negotiation stage.
  - **Defect S2-5 (Revenue conflated with traction; missing recovery routes):** No distinct paths for consulting bridge, orderly shutdown, niche profitability, or returning to employment.

### 2.3 Case 03: `masters` (8 events)
- **Nodes:** `letter`, `work_now`, `local_wait`, `budget` (1 variant), `term` (2 variants), `opportunity`, `after`, `st_m1`
  - **Defect M3-1 (Critical teleportation bug):** Path B (`work_now`: "Work first, apply later") and Path C (`local_wait`: "Wait for a local option") both funnel into `budget -> term -> opportunity -> after`. Even clicking `delay_year` in `budget` transitions directly to `term` ("Month 8: The first term").
  - **Defect M3-2 (Bypassed admission & eligibility lifecycle):** Path A starts at `letter` ("The admission letter"), assuming the user already passed eligibility, GPA/language preparation, document submission, and admission review.
  - **Defect M3-3 (Automatic scholarship assumption):** Choosing `scholarship` in `budget` advances straight to `term` without distinguishing wanting a scholarship, being eligible, competing, or handling partial/no-award funding gaps.
  - **Defect M3-4 (Missing visa, pre-departure, and academic progress stages):** No visa/financial-evidence gate, no thesis/funding-retention risk, and no post-graduation work-authorization constraint.
  - **Defect M3-5 (No independent Work First career lifecycle):** Path B lacks job search, offer negotiation, first 90 days, 6-18 month career/savings growth, employer tuition support, or a gated optional Master's re-entry branch.

---

## 3. Engine & Replay Audit (`static/engine.js`)

1. **Zero probabilistic variation:** `pickNext()` deterministically selects the first matching `if` rule. Same profile + same choice always produces the identical timeline.
2. **No seeded PRNG or world context:** External conditions (`market_climate`, `funding_climate`, `admin_friction`, `timing_window`) do not exist.
3. **No separation of hard constraints vs outcome weights:** Impossible events (enrolling without funding/visa) cannot be structurally prevented by engine-level gates.
4. **Incomplete replay modes:** Only `branchFrom` and a single boolean `stress` flag exist; *Fresh Future* and *Same World, Different Choice* are missing.
5. **No non-numeric status tracking:** Binary/categorical life states (`employment_status`, `academic_status`, `visa_status`, `funding_status`, `founder_alignment`) are not first-class state properties.

---

## 4. Preservation Requirements for v5

- **Keep all 21 verified real Zhihu evidence cards** (`data/zhihu_evidence.json`, `provenance: "zhihu_official_api"`) with verbatim Chinese titles/excerpts, author names, dates, and `zhihu.com` URLs.
- **Keep live Zhihu API routes** (`sources`, `hot`, `zhida`) and safety stop screens untouched in backend `whatif-ai`.
- **Keep custom AI 4-step story compatibility** (`kase.custom === true`) in `engine.js`.
