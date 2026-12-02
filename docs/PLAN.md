# Zhihu What If? - build plan

Track: AI x 知识与探索. Product: interactive decision simulation (see PRD from the team, condensed in `PRD_MVP.md`).

## Scope cut for 48 h (decided 2 Dec)

| PRD | Built |
|---|---|
| 6 agents | 5 role-based LLM calls behind one orchestrator (`whatif/agents.py`): Analyst, Researcher, Architect (+ deterministic and LLM Evaluator), Simulator, Strategist |
| 8 screens | 6 steps in one page: Decision, Context, Evidence, Paths, Simulation, Blueprint (comparison lives inside the Blueprint) |
| Database | None. Server is stateless; the browser keeps the session (localStorage). Every request carries the state it needs |
| Zhihu data | Provider abstraction. `demo` provider reads `data/evidence_demo.json` (clearly labelled, NOT real Zhihu posts). `zhihu` provider is a stub that activates only with an authorised API |
| Languages | UI and AI output in EN / 中文 / Tiếng Việt |

## Contracts (all JSON, validated by pydantic in `whatif/schemas.py`)

- `POST /api/analyze` {question, category, lang} -> DecisionProfile + questions
- `POST /api/research` {decision, answers, lang} -> EvidencePack
- `POST /api/scenarios` {decision, answers, evidence, lang} -> 3 Scenarios + evaluation
- `POST /api/sim/start` {decision, answers, evidence, scenario, lang} -> SimState + SimEvent
- `POST /api/sim/choice` {state, event, choice_id, ...} -> Consequence + next SimEvent or ending
- `POST /api/blueprint` {decision, answers, evidence, scenarios, simulations, lang} -> Comparison + Blueprint
- `GET /api/health`

## Guardrails (enforced in prompts and in code)

- Never claims to predict. Every simulated event is tagged `evidence_based` or `hypothetical`.
- `evidence_ids` must exist in the evidence pack, otherwise they are removed in code.
- No invented probabilities or scores.
- Evidence from the demo dataset is labelled `demo` in the UI. No fabricated Zhihu authors, URLs or metrics.
- Immigration, legal, financial and medical points are marked "verify with an official source".
- If the LLM fails: one retry, then a clear error with a "retry" button, never a fake answer. A pre-recorded demo path (`data/fallback_demo.json`) is available through `?demo=1`.

## Checklist

- [x] repo, venv, RKAPI key check
- [ ] schemas, LLM client, agents, endpoints
- [ ] demo evidence dataset (3 topics)
- [ ] frontend, 6 steps, EN/ZH/VI
- [ ] unit tests with a fake LLM
- [ ] live end-to-end run through the HTTP API
- [ ] browser check (screenshots)
- [ ] deploy files (Dockerfile, render.yaml)
- [ ] README, product description doc (EN + 中文 + VI), demo script
- [ ] final QA list
