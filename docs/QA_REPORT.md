# WHAT IF? v5 QA & Verification Report

Date: 4 Dec 2026
Scope: Probabilistic Engine v2 (`static/engine.js`), 98-node EN/ZH/VI scenario library, non-human Architectural Observatory UI/UX overhaul, single-language custom scenario lock, and live Zhihu API integration.

## 1. Automated Graph, Probability & Continuity Matrix (`scripts/check_cases.js`)

Run across all three languages (`en`, `zh`, `vi`), 60 seeded runs per case (20 per path x 3 paths = 180 runs per language, **540 total seeded runs**), plus forced-fixture testing of **every single outcome branch**:

| Case | Authored Events | Reachability | Forced Outcome Fixtures | Endings Hit (60 walks) | Hard-Constraint Isolation | Status |
|---|---:|---:|---:|---:|---|---|
| `career` (`en`/`zh`/`vi`) | 30 | 30/30 (100%) | 222/222 (100%) | 7/8 | Path C gated on `abroad_offer`/`local_offer`; `ca_a8` blocked if visa refused | **PASS** |
| `startup` (`en`/`zh`/`vi`) | 32 | 32/32 (100%) | 194/194 (100%) | 6/8 | Path B/C preserve `employed`; 0 leaks into `st_a5`/`st_a10` without commit | **PASS** |
| `masters` (`en`/`zh`/`vi`) | 36 | 36/36 (100%) | 232/232 (100%) | 8/9 | Path B (`Work First`) 0 leaks into `ma_a10`; `ma_a5` never sets `funding: verified` | **PASS** |

- **Probability normalization:** All outcome distributions normalized to `100.0%` (`±0.15%`).
- **Determinism & divergence:** Same seed + same choices reproduced identical event/outcome traces (`100%` match); 10 different seeds with identical choices produced `>= 2` distinct trajectories on every initial path.
- **Content honesty:** `0` em dashes (`—`) in authored text; `0` banned strings (`probability of success`, `recommended`, `best choice`, `% of people`); all **21 verified real Zhihu posts** (`zhihu_official_api`, `zhihu.com/` URLs, verbatim titles/excerpts) intact across `en`, `zh`, and `vi`.

---

## 2. Python Unit & Engine Test Suite (`pytest -q`)

Command: `.\.venv\Scripts\python.exe -m pytest -q`
Result: **26 passed in 1.60s** (`0` failures, `0` skipped)
- `tests/test_cases.py`: graph walks (`en`/`zh`/`vi`), schema/evidence/honesty checks, EN/ZH/VI structural & outcome parity.
- `tests/test_probabilistic_engine.py`: hard-constraint 0% blocking, conditional modifier monotonicity, anti-streak shock dampening, custom AI 4-step compatibility.
- `tests/test_flow.py`: legacy API contract tests.

---

## 3. Playwright Browser E2E Verification (`scripts/e2e/v5_full_qa.py`)

Executed against the built `dist/whatif` bundle talking to live `whatif-ai`:

| Check | Actual Result | Status |
|---|---|---|
| Live Zhihu Hot List (`#/`) | 4 cards loaded in `2.2s` | **PASS** |
| Live Zhihu Search + AI Digest (`#/voices/career`) | 6 real Zhihu posts with links in `6.5s` | **PASS** |
| Mid-run Reload Persistence | Reloaded mid-run; preserved exact 2-step history from `localStorage` | **PASS** |
| Live Zhihu Zhida Second Opinion | `state=ok` returned in `3.7s` | **PASS** |
| All 4 Replay Modes | `fresh_future` (new seed), `same_world` (identical `worldSeed`), `stress_test` (`stress=true`), `branch_here` (preserved history prefix) | **PASS** |
| Crisis Safety Stop (`#/own`) | `.stopcard.crisis` rendered with helplines; no game built | **PASS** |
| Single-Language Custom Lock (`#/own`) | Built in `vi` (`4.3s`), switched global navbar to `zh`, custom scenario stayed locked in `vi` (`badge=VI`, title unchanged) | **PASS** |
| Secret Leak & Console Error Audit | `SECRET_LEAKS: []`, `ERRORS: []` | **PASS** |

---

## 4. Visual & Responsive Audit (Desktop `1366x800` + Mobile `390x844`, `EN`/`ZH`/`VI`)

14 screens inspected visually via Playwright screenshots (`0` horizontal overflow on all 14 screens: `scrollWidth === 1366` desktop, `scrollWidth === 390` mobile; `0` human photography or cartoon avatars).

**Issues caught in Pass 1 and fixed before Pass 2 verification:**
1. Hero trajectory line crossed behind left lead paragraph -> shifted focal fork to right viewport + added soft dark left scrim.
2. Sticky `.dock` overlapped cards in tall setup/voices views -> converted to clean static bottom action bar.
3. Status tokens (`employed`, `unverified`, `founder`), `nodes`, and replay modes showed English strings in `zh`/`vi` -> fully localized in `static/i18n4.js`.
4. Compare `First divergence` banner repeated identical choice text when seeds diverged on world outcome -> updated `split()` to surface diverging `outcomeTitle`.
5. Foreground isometric hero object overlapped mobile `.stage-cap` caption -> elevated object anchor to `y=248`.
6. Compare sparklines laid out 4+2 on desktop -> standardized to balanced `3x2` grid.
