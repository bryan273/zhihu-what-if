# WHAT IF? handoff (3 Dec 2026, evening, Beijing time)

For: the next agent (Antigravity) and Bryan. This file supersedes `docs/DEPLOY_PLAN.md`, `docs/PLAN.md` and the
"v1/v2 notes" part of `README.md`.

## 1. What this is

Zhihu Hackathon Season 3 entry, track "AI × 知识与探索". Team What If?: 刁峻, Bryan Tjandra, Phan Ngoc Anh.
A decision game: pick a real dilemma, see real Zhihu experiences, walk one of three roads, rewind, compare, leave with a
small action plan. It explores consequences; it never predicts or recommends.

Live: https://getunfoldia.com/whatif/ (languages: EN, 中文, Tiếng Việt).

## 2. Deadlines and rules of the contest (Beijing time)

| When | What |
|---|---|
| **4 Dec 23:59** | Registration closes. A human must confirm the team is registered. |
| 5 Dec 10:00 to 7 Dec 10:00 | Submission window |
| 11 Dec | Finalists announced |
| 19 Dec | Final (Shenzhen) |

Required: a runnable public demo link and 产品说明计划书 (must describe the Zhihu capabilities used).
Bonus: GitHub or Gitee repo, public video. Scoring: AI scene value 40%, innovation 25%, completeness 25%, UX/design 10%.
Zhihu login (OAuth) is recommended and the popularity award counts logins; App ID and App Key come from the hackathon
project page after the project is created. The 刘看山 IP may only be used during the contest.
These rules were read from the official CLI skill and the open platform page on 3 Dec; re-check them on the official page.

## 3. Current state

Done and live, tested on production on 3 Dec:

- Game: character setup, three authored stories (career, startup, masters), "your own question" written live by AI,
  rewind, compare, saves, plan, 2D code-drawn scenes with 18 AI-drawn backgrounds.
- Zhihu official API: live search with AI summaries ("Real posts from Zhihu"), a post beside each choice, today's hot
  list turned into playable questions, Zhida second opinion on the ending screen.
- 21 evidence cards in the three stories are real Zhihu posts (quote, author, date, link). No illustrative cards remain.
- Safety: self-harm, harm to others, medicine changes and non-decisions are not turned into a game.
- Product plan PDF: `docs/submission/WhatIf_产品说明计划书.pdf` (built from the live site). Demo script: `docs/DEMO_SCRIPT.md`.

What is still a written simulation, and says so in the UI: story events, characters, amounts, deadlines and the 0-100
scores. Do not relabel these as real data.

## 4. Where everything is

| Thing | Location |
|---|---|
| Game source (this repo, local git only, no remote) | `C:\w\zhihu-what-if` |
| Published static files | `C:\w\unfoldia-site\whatif` (repo `bryan273/unfoldia-site`, GitHub Pages) |
| AI backend source | `C:\w\v2push\supabase\functions\whatif-ai\index.ts` (remote `origin` = `bryan273/paper-repro-agentv2`) |
| Backend base URL | `https://wzdkroxbfrlqijbeiwpk.supabase.co/functions/v1/whatif-ai` |
| Secrets for local work | `C:\w\zhihu-what-if\.env` (gitignored) |

**Warning: a push to `main` in `C:\w\v2push` deploys Unfoldia production** (the whole product, not only this game).
Fetch and read `git log origin/main` first, stage only the files you changed, and never force push. That repo also has a
second remote `core` (`bryan273/unfoldia-core`); the function was deployed through `origin`. `gh` needs `-R` there.

## 5. Architecture

Page (static, Alpine.js, no build framework):
`static/index.html`, `game.js`, `game.css`, `i18n4.js` (all UI strings, three blocks), `engine.js` (deterministic story
engine, shared with tests), `story.js` (moment to scene), `art.js`, `art.css`, `bg.js`, `data/<lang>/<case>.json`.
Old shells (`app.py`, `whatif/`, `custom.html`, `v3_*`, `static/recorded`) are history and are not built.

Function routes: `GET health`, `POST roads` (streamed JSON Lines), `POST moment|voices|react|ask`,
`POST sources` (search + AI digest), `GET hot?lang=`, `POST zhida`, `GET zhihu?q=`.
Prompts are fixed on the server. Only getunfoldia.com, staging and localhost origins may call it.
Model providers race: DeepSeek direct (`deepseek-flash`, normally wins), RKAPI, Paratera.
The page adds `?forceFunctionRegion=ap-southeast-1`; the default region timed out.

Retrieval-augmented flow:
1. `sources`: the model writes two Chinese queries (none for unsafe or non-decision input); stories use preset queries.
2. Zhihu search, accounts that sell the subject are dropped by name, results are deduplicated.
3. The model summarises up to 6 posts from their text only; post text is treated as untrusted.
4. Summaries are passed as background to story generation (`moment`) and to Ask Wi (`ask`).

Limits (code): per connection 700 calls/hour and 1.5 M tokens/day; 6000 model calls/day overall; Zhihu search 900/day,
hot list 80/day, Zhida 90/day. Account quotas are higher for search (5000) and close for hot list and Zhida (100 each).
Caches: search 6 h, hot 3 h, Zhida 24 h (in memory, per instance). Usage rows: table `agent_usage`, `app = "whatif"`.

## 6. Secrets (names only; never print, commit or paste values)

| Name | Where |
|---|---|
| `ZHIHU_ACCESS_SECRET` | local `.env`, GitHub secret on `paper-repro-agentv2`, Supabase function secret |
| `DEEPSEEK_API_KEY`, `SPROUT_RKAPI_KEY`, `PARATERA_API_KEY` | Supabase function secrets that Unfoldia already had |
| `DEEPSEEK_KEY`, `RKAPI_KEY` | local `.env` only (local tests and card collection) |

To change the Zhihu secret: update the GitHub secret, then run
`gh workflow run set-whatif-secrets.yml -R bryan273/paper-repro-agentv2`. That workflow sets only this one secret.
Do not run `set-supabase-secrets.yml` for this: it rewrites many production secrets.
The current Access Secret was pasted into a chat once. **Regenerate it after the contest.**
The veritask `.env` key `RKAPI_DEEPSEEK_KEY` is disabled (VTSK-3538): do not use it.
Using Unfoldia's `RKAPI_OPENAI_KEY` was approved for one background-drawing run only; ask again before another.

## 7. Commands (run from `C:\w\zhihu-what-if`)

```
python -m pytest -q                         # 21 tests, no network (tests/conftest.py blanks the Zhihu secret)
node scripts/check_cases.js en              # also zh, vi: graph, evidence ids, all endings reachable
python scripts/build_static.py              # -> dist/whatif (noindex kept; add --index only after submission)
python -m http.server 8766 -d dist          # local page, talks to the live function

# browser tests (Playwright with Edge); BASE = http://127.0.0.1:8766/whatif/index.html or the live URL
python scripts/e2e/zhihu_flow.py BASE OUT en 1366 "your question"
python scripts/e2e/own_flow.py BASE OUT vi "your question"
python scripts/e2e/rough_play.py BASE OUT 390
python scripts/e2e/evidence_cards.py BASE OUT
python scripts/e2e/live_sources.py
python scripts/e2e/safety_api.py            # crisis and harm must answer "stop" and search nothing

python scripts/e2e/localfn/run.py           # function on 127.0.0.1:8799 with a fake usage table; test with a 6th argument to zhihu_flow
python scripts/submission_shots.py          # new screenshots from the live site
python scripts/build_plan_pdf.py            # rebuild the PDF (set PYTHONIOENCODING=utf-8)
```

Deploy the page:
1. `python scripts/build_static.py`
2. In `C:\w\unfoldia-site`: `git pull --ff-only`, replace the folder `whatif` with `dist\whatif`, commit, push.
3. Wait until `https://getunfoldia.com/whatif/index.html` shows the new `WHATIF_V` (about 1 to 10 minutes).

Deploy the function: commit only `supabase/functions/whatif-ai/index.ts` in `v2push`, push `main`, wait for the
`deploy-supabase` run, then check `health` answers `"zhihu":true`. Check types first:
`npx -y deno@2.5.6 check supabase/functions/whatif-ai/index.ts`. If page and function change together, function first.

The redirect for the bare `/whatif` path lives in `unfoldia-site` `index.html` / `404.html` and in the paper-explainer
`v2/index.html`. Keep it when Unfoldia is rebuilt.

## 8. Refreshing the evidence cards

`scripts/collect_zhihu.py` reads queries per card, searches Zhihu, drops seller accounts, lets a model pick one post and
quote it, checks the quote is verbatim and has a second model call check the summary. Result:
`data/zhihu_evidence.json`. To redo a card, delete its entry (add the post id to `rejected_by_review`), run the script,
**read the card yourself**, then `--apply`, run tests, build, deploy. Automatic checks let through agency accounts,
listicles and an outdated policy story on the first run; manual review is not optional.

## 9. Rules to keep

- Official Zhihu APIs only. No scraping.
- Every Zhihu item keeps its author and original link. A summary is never shown as the player's experience or as proof.
- Anything invented is labelled as simulation or AI. Never present mock content as real.
- No predictions, success rates or "best option".
- No secrets in source, front-end responses, logs, screenshots or video.
- Keep `noindex` until the submission is in, then build with `--index`.
- Bryan: ask before any test costing more than US$30. Avoid em dashes in written material.
- Commits by Claude carry a `Co-Authored-By: Claude` trailer; use that to tell who changed what.

## 10. Cost

Measured on one own-question game: about 20 model calls, 16k input and 3.7k output tokens. With DeepSeek's published
`deepseek-flash` prices that is about US$0.005 per game off-peak and US$0.009 at peak (peak: weekdays 09-12 and 14-18
Beijing). 1000 games is roughly US$5 to 9, plus whatever the raced RKAPI and Paratera calls cost. This is an estimate
from token counts; check the billing dashboards. Who pays for the shared DeepSeek key should be confirmed.

## 11. To do, in order

Human only:
1. Confirm registration and team before **4 Dec 23:59**.
2. Read the product plan PDF; check the team names and link.
3. Have a Chinese reader and a Vietnamese reader check the text, the crisis screen and the 21 cards.
4. Test the live link from a mainland China network (page and `supabase.co` calls). This has not been tested.
5. Submit between 5 Dec 10:00 and 7 Dec 10:00.

Agent work:
1. Record or script a short public demo video (bonus). Follow `docs/DEMO_SCRIPT.md`.
2. Publish this repo to GitHub or Gitee (bonus). Ask Bryan first. History was scanned for the three `.env` key values and
   none was found; run a secret scanner again, and decide whether the Zhihu excerpts in `data/` should be public.
3. Zhihu OAuth login once the App ID and App Key exist: do the token exchange in the function, never in the page.
4. After submission: build with `--index`.
5. Rehearse the day of the demo: live results, hot list and quotas change daily.

## 12. Known limits

- Cards are single accounts; some are old or specific to one country or degree level (the card states the limit).
- Live search can still surface a seller whose name gives no hint.
- Zhihu search returns excerpts, not full posts.
- zh and vi texts are machine written, spot checked by an AI only.
- Safety gating is a model decision and cannot catch everything.
- AI stories are 4 moments with 5 generic scores, shallower than the authored ones.
- In-memory caches reset when the function restarts.

## 13. Prompt to paste into Antigravity

> Read `C:\w\zhihu-what-if\HANDOFF.md` completely before doing anything. Continue the WHAT IF? hackathon entry from
> section 11. First run `git log` in `C:\w\zhihu-what-if`, `C:\w\unfoldia-site` and `C:\w\v2push` (fetch first), then
> `python -m pytest -q` and check the live `health` route, and tell me what you found. Follow the rules in sections 4, 6
> and 9. A push to `main` in `v2push` deploys Unfoldia production: ask me before you do it. Never print or commit a
> secret. Do not present invented content as real Zhihu data. Report test results honestly.
