# Demo script (5 min) and Q&A

Open https://getunfoldia.com/whatif/ . Rehearse once on the same day: Zhihu results and the hot list change.

| Time | Do | Say |
|---|---|---|
| 0:00 | Home: headline, scroll to "Hot on Zhihu today" | Big decisions are made with scattered advice. Here you walk through them first. |
| 0:25 | "Your own question": type one, or tap a hot topic, press build | AI writes three different roads in a few seconds; the first moment is ready before you finish reading. |
| 0:50 | "What people report": real Zhihu cards, open one original | Real posts, summarised into the player's language, always with the link. Perspectives, not a verdict. |
| 1:30 | Choose a road, play two moments; point at the Zhihu card beside the result | Every choice costs something. The next moment is written from your choice. |
| 2:40 | Finish; "Ask Zhihu Zhida for a second opinion" | A second model, from Zhihu, says what to check first. It does not decide for you. |
| 3:15 | Tap an earlier dot, rewind, choose differently; Compare | What if: a new branch, the original stays. |
| 3:50 | My plan | Small experiments for this week, this month, three months. |
| 4:20 | Switch to 中文 / Tiếng Việt; open a ready-made story | Same product in three languages; ready-made stories run on a deterministic engine, and every evidence card behind them is a real Zhihu post. |

## Likely questions
- **Is it real Zhihu data?** The cards under "Real posts from Zhihu" are results of the official search API, with links. The summaries are AI-written. The 21 evidence cards in the ready-made stories are also real posts, collected through the same API on 3 Dec; the story itself (people, amounts, deadlines) is a written simulation. No scraping.
- **Does it predict?** No. No success rates, no recommended road.
- **What stops hallucination?** A summary is written only from the returned excerpt and sits next to the original link. For the stored cards the quoted sentence is checked to appear in the post and a second model call checks the summary against it. Ready-made stories are an authored event graph run by code. Generated stories are labelled AI.
- **What about sensitive questions?** Self-harm, danger, serious harm, medicine changes and non-decisions are not turned into a game; self-harm shows help lines. The model makes this call, so it cannot be guaranteed.
- **What if Zhihu or the model is down?** A clear message with retry; ready-made stories still play.
- **Privacy?** No accounts. Saves stay in the browser. Questions go to the model and to Zhihu's API.
- **Next?** Zhihu login, more stories, user testing.
