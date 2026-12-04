# WHAT IF? (v5)

**Probabilistic Multi-Path Life-Decision Simulator · Zhihu Hackathon Season 3 (`AI × 知识与探索`)**

- **Live Demo:** https://getunfoldia.com/whatif/
- **Languages:** English (`en`), 简体中文 (`zh`), Tiếng Việt (`vi`)
- **Team What If?:** 刁峻 · Bryan Tjandra · Phan Ngoc Anh

WHAT IF? helps students, young professionals, and founders rehearse complex life decisions before committing. Your choices shift resources and conditional odds, while timing, constraints, and external environment seeds shape how each run unfolds. It explores consequences and trade-offs grounded in real Zhihu experiences; it never predicts the future, fabricates statistical success rates, or recommends a "best" path.

---

## Core Architecture (v5)

- **Seeded 3-Layer Probabilistic Engine ([static/engine.js](static/engine.js)):**
  Pure UMD JavaScript module shared identically between the browser and Node/Pytest suites (`probModelVersion: "2.0-illustrative"`):
  - Dual-stream `mulberry32` PRNG (`worldSeed` for market/funding/admin environment + keyed per-step `seed` for outcome draws).
  - Strict separation between **hard prerequisites** (`all`, `any`, `none`, `min`, `max`, categorical `status`, `world`, `profile`) and **conditional outcome weights** (normalized to `100.0%` with documented modifiers and anti-streak shock dampening).
  - **Four Replay Modes:** *Fresh Future* (new world seed), *Same World / New Choices* (identical `worldSeed` & `worldContext`), *Stress Test* (adverse external assumptions), and *Branch from Here* (immutable checkpoint branching).
- **98-Node Multilingual Scenario Library (`static/data/{en,zh,vi}/*.json`):**
  - **Case 01 (`career`):** *Career Abroad vs Staying vs Dual-Market Search* (30 nodes, 222 outcomes, 8 endings).
  - **Case 02 (`startup`):** *Quit & Go All-In vs Build on the Side vs Validate & Co-founder First* (32 nodes, 194 outcomes, 8 endings).
  - **Case 03 (`masters`):** *Master's Abroad First vs Work First vs Work + Prepare* (36 nodes, 232 outcomes, 9 endings; strict lifecycle isolation between work and academic tracks).
- **Non-Human Observatory Visual System ([static/art.js](static/art.js), [static/viz.js](static/viz.js), [static/game.css](static/game.css)):**
  - Zero human photography, zero cartoon avatars, zero mascots.
  - 12 stylized 2.5D axonometric architectural SVG scenes + 12 art-directed foreground objects (visa dossiers, offer letters, runway ledgers, term sheets, boarding passes, thesis volumes) + live generative trajectory cones and 3x2 multi-run state sparklines.
  - Self-hosted variable `Space Grotesk` and `Plus Jakarta Sans` typography ([static/fonts.css](static/fonts.css)).
- **Official Zhihu Open Platform Integrations + Single-Language Custom Scenarios (`whatif-ai` Edge Function):**
  - **Live Zhihu Search (`zhihu_search`):** Retrieves real Zhihu posts, filters out agency/seller accounts by name, and generates cross-lingual AI digests with author attribution and original `zhihu.com` links.
  - **21 Verified Built-in Zhihu Cards (`data/zhihu_evidence.json`):** Collected via the official API, verified verbatim, manually reviewed, and linked across all three built-in cases.
  - **Live Zhihu Hot List (`hot_list`):** Reframes today's non-sensitive hot topics into playable personal dilemmas on the home screen.
  - **Zhihu Zhida (`zhida-fast-1p5`):** Provides an independent second opinion on what to verify first at the end of a run.
  - **Single-Language Custom Lock (`#/own`):** Users select their scenario language once before generating; AI builds and locks that custom scenario in the chosen language (`kase.lang`) without redundant multi-language generation.

---

## Specification & QA Documentation

- [docs/CONTENT_AUDIT_REPORT.md](docs/CONTENT_AUDIT_REPORT.md): v4 baseline audit and structural defect inventory.
- [docs/SCENARIO_ARCHITECTURE.md](docs/SCENARIO_ARCHITECTURE.md): Complete 98-node branching architecture and 12 shared event families.
- [docs/PROBABILITY_ENGINE_SPEC.md](docs/PROBABILITY_ENGINE_SPEC.md): PRNG streams, conditional weight math, probability snapshots, and replay modes.
- [docs/STATE_TRANSITION_SPEC.md](docs/STATE_TRANSITION_SPEC.md): 6-dimensional state vectors, categorical status constraints, and hard gates.
- [docs/QA_REPORT.md](docs/QA_REPORT.md): 540-run seeded walk matrix, 648 forced-outcome fixtures, pytest, and live Playwright E2E results.
- [docs/PRODUCT_PLAN_ZH.md](docs/PRODUCT_PLAN_ZH.md) & [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md): Contest product plan and walkthrough script.

---

## Local Verification & Build Commands

```bash
# 1. Validate scenario graphs, 20-seed-per-path walks, forced outcomes & parity (en, zh, vi)
node scripts/check_cases.js en
node scripts/check_cases.js zh
node scripts/check_cases.js vi

# 2. Run Python unit & probabilistic engine tests (no network required)
.venv/Scripts/python -m pytest -q

# 3. Build static production bundle into dist/whatif/
python scripts/build_static.py

# 4. Serve locally (connects to live whatif-ai Edge Function; built-in cases also work 100% offline)
python -m http.server 8766 -d dist
```

---

## Honesty & Safety Guardrails

- **Official APIs only:** Zero scraping. All Zhihu items preserve author attribution and direct `zhihu.com` links.
- **Simulation transparency:** Scenario events, numbers, and conditional weights (`2.0-illustrative`) are authored simulation assumptions framed via qualitative likelihood bands, never presented as real-world forecasts or success rates.
- **Safety gate:** Self-harm, immediate danger, harm to others, and medication changes are blocked from simulation; crisis inputs surface emergency and psychological support helplines (`12356`, `120`, `110`).
- **Zero client secrets:** API keys and `ZHIHU_ACCESS_SECRET` live strictly in server-side secrets, never in source code or browser responses.
