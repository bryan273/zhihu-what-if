# Zhihu What If?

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
