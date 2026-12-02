# Demo script (4 min) and Q&A

Open https://getunfoldia.com/whatif/ (or http://127.0.0.1:5055/). Works offline from authored data; the live Zhihu block and Ask AI free text need the backend.

| Time | Do | Say |
|---|---|---|
| 0:00 | Home: point at the headline, click "Explore simulation" on case 1 | Big decisions are made with scattered advice. Here you walk through the consequences before you commit. |
| 0:25 | Setup: show 5 questions, "Prefer not to say", "Add more context" | Only questions that change the story. Stored only in this browser. |
| 0:45 | Knowledge: cards, badges, "Perspectives are not consensus", open one source drawer | Every perspective says where it comes from. Illustrative items are labelled, never passed off as Zhihu users. If a Zhihu key is configured, a live results block appears with original links. |
| 1:15 | Paths: three cards, no "recommended" badge. Tick Stress Test | Three genuinely different routes. Stress Test adds a hypothetical shock, not a prediction. |
| 1:35 | Simulation: play 3 events. Show status panel, "Why this matters" citations, branch map | Choices have trade-offs, not right answers. Indicators are illustrative aids. |
| 2:10 | Ask AI: "What information am I missing?" | Answers only from this scene, the profile and the attached evidence. |
| 2:30 | Finish. Click an earlier node in "Your path", confirm, choose differently, finish | What if: a new branch, the original stays. |
| 3:00 | Compare: two runs, shared-range charts, "what changed" | No winner and no composite score. |
| 3:25 | Blueprint: evidence to verify, experiments, 7/30/90 days, Copy/Print | Grounded in your actual choices. |
| 3:45 | Switch to 中文 / Tiếng Việt | Same product in three languages. |

## Likely questions
- **Is the evidence real Zhihu data?** Built-in cards are illustrative and labelled so. With ZHIHU_ACCESS_SECRET on the server, live results from the official API are shown beside them with links. No scraping.
- **Does it predict?** No. No success rates, no recommended path.
- **What stops hallucination?** The simulation is an authored event graph run by deterministic code. The model only answers Ask AI, and its cited evidence ids are validated server-side.
- **What if the backend is down?** The three cases still run; live search and free-text Ask AI degrade to labelled local answers.
- **Privacy?** No database. Profile and runs live in the browser.
- **Next?** More cases, curated real Zhihu excerpts with permission, user testing.
