# Zhihu What If?

**v4 (current): a decision game.** Live at https://getunfoldia.com/whatif/ .

- `static/index.html` + `game.js` / `game.css` / `i18n4.js`: Alpine.js shell, hash routes (`#/`, `#/setup/:case`, `#/voices/:case`, `#/roads/:case`, `#/play/:case/:run`, `#/own`, `#/compare/:case`, `#/plan/:case`, `#/saves`, `#/about`).
- `static/engine.js`: pure event-graph engine (shared with tests). `static/data/<lang>/*.json`: the three authored stories.
- `static/art.js` + `art.css`: 24 animated SVG templates with the player's avatar in each; characters and props are drawn in code. `static/bg.js` holds 18 backgrounds drawn once by GPT (`scripts/gen_backgrounds.py` ran in a temporary GitHub workflow, `scripts/pack_backgrounds.py` packs `assets/bg/*.svg`). `static/story.js` maps each authored moment to a scene.
- AI: Supabase edge function `whatif-ai` in the Unfoldia project (source: `C:/w/v2push/supabase/functions/whatif-ai/index.ts`, deployed by that repo's CI on push to main). Routes: `health`, `roads` (streamed JSON Lines), `moment`, `voices`, `react`, `ask`, `sources`, `hot`, `zhida`, `zhihu`. Prompts are fixed server side; keys live only in Supabase secrets; providers race (DeepSeek direct, RKAPI, Paratera). The page calls it with `?forceFunctionRegion=ap-southeast-1`, which is much faster than the default region.
- "Your own question": roads stream in (first road ~3 s), each moment is written from the player's previous choice (ids grow with the choices: `A1`, `A1.c2`, `A1.c2.c1`), and the next moments are prefetched while the player reads, so a step waits ~0.1 s.
- Older shells (v2 Flask AI flow `static/custom.html`, v3 photo build `static/v3_index.html`) are kept in git but not built.

```
python scripts/build_static.py         # -> dist/whatif/ (asset URLs get ?v=<content hash>, noindex kept)
node scripts/check_cases.js en         # graph + random-walk checks (also run by pytest)
pytest -q
# deploy: copy dist/whatif to C:/w/unfoldia-site/whatif, commit, push; wait until index.html shows the new WHATIF_V
```
Zhihu features (`sources`, `hot`, `zhida` routes: real posts with AI summaries, hot-list choices, Zhida second opinion) turn on when the Supabase secret `ZHIHU_ACCESS_SECRET` is set; the page reads this from `health`. See `docs/DEPLOY_PLAN.md`, `docs/PRODUCT_PLAN_ZH.md`, `docs/DEMO_SCRIPT.md`.

Authoring a case: add `static/data/en/<id>.json` (indicators, paths, events with choices/deltas/next, variants, stress events, endings, evidence with provenance), list its id in `CASE_IDS` in `static/game.js`, map its moments to scenes in `static/story.js`, run `check_cases.js`, then `translate_cases.py`.

Evidence cards of the three stories are real Zhihu posts: `python scripts/collect_zhihu.py` (collect into `data/zhihu_evidence.json`), review by eye, then `--apply`. Handoff notes for the next agent or developer: `HANDOFF.md`.

Known limits: story events and figures are written simulations; each Zhihu card is one writer's account, summarised by AI from the returned excerpt only; zh/vi are machine translated; no access test from mainland China.

---
(v1/v2 notes below)


AI decision simulation. You describe a decision, the app grounds it in evidence, builds three
divergent paths, lets you walk each path through 4 interactive events, then compares them and
produces a Personal Decision Blueprint. It explores consequences. It does not predict the future.

UI and AI output: English, 简体中文, Tiếng Việt.

## Flow

1. Decision: free text plus category.
2. Context: 3 to 6 follow-up questions made by the Decision Analyst agent.
3. Evidence: Knowledge Researcher agent selects items and perspectives from the evidence provider.
4. Paths: Scenario Architect makes 3 scenarios, Critical Evaluator checks them (one regeneration).
5. Simulation: 4 stages per path, you choose, the Simulation Engine returns consequence and next event.
6. Blueprint: comparison table, risks, assumptions, experiments, 7/30/90-day plan, markdown export and print.

## Run locally

```
python -m venv .venv
.venv/Scripts/pip install -r requirements.txt     # Linux/macOS: .venv/bin/pip
cp .env.example .env                              # fill in at least one key
.venv/Scripts/python app.py                       # http://127.0.0.1:5055
.venv/Scripts/python -m pytest -q                 # 14 tests, fake LLM, no network
python scripts/browser_e2e.py http://127.0.0.1:5055 en   # Playwright, real LLM
```

## Configuration (env)

| Variable | Meaning |
|---|---|
| RKAPI_KEY, RKAPI_BASE, RKAPI_MODELS | first provider (OpenAI-compatible) |
| DEEPSEEK_KEY, DEEPSEEK_BASE, DEEPSEEK_MODELS | fallback provider |
| LLM_PROVIDER_ORDER | e.g. `rkapi,deepseek` |
| LLM_CONNECT_TIMEOUT / LLM_IDLE_TIMEOUT / LLM_TOTAL_TIMEOUT | 10 / 25 / 120 s |
| RATE_PER_IP_HOURLY, RATE_GLOBAL_DAILY | abuse limits, default 80 and 4000 |
| ZHIHU_ACCESS_SECRET | Zhihu open platform Access Secret; enables real Zhihu search (zhihu_search). Optional ZHIHU_DAILY_BUDGET (default 3000) |

## Deploy

`Dockerfile` (gunicorn) and `render.yaml` are included. Set the keys as secrets. Health: `/api/health`.
The server is stateless; the browser keeps the session in localStorage.

## Architecture

- `app.py`: Flask routes, error mapping, rate limit.
- `whatif/agents.py`: five role agents behind one orchestrator, schema validation plus one repair retry.
- `whatif/llm.py`: streaming client, provider chain, circuit breaker.
- `whatif/providers.py`: evidence provider interface. `DemoProvider` serves `data/evidence_demo*.json`.
- `static/`: Alpine.js SPA, no build step. `static/recorded/*.json`: recorded sessions for the offline demo button.

## Guardrails (enforced in code, not only in prompts)

- Evidence ids returned by the LLM are checked against the pack; unknown ids are dropped.
- A claim marked evidence-based without a valid source is demoted to hypothetical.
- Every item carries a provenance tag; no numeric probabilities or scores.
- Legal, visa and immigration points are marked "verify with official sources".

## Honest limits

- The evidence is a **labelled demo dataset**, not real Zhihu content. No scraping. The official
  Zhihu API terms are unconfirmed, so `ZhihuProvider` is a stub and the UI shows a demo-data banner.
- Demo topics: stay in China after graduation, startup vs job, study vs work. Other topics run with no evidence and say so.
- The simulation model can add details that are not in the evidence; they are labelled as assumptions, not verified.
- "Recorded demo" sessions were generated earlier by the AI and are labelled as such in the UI.
