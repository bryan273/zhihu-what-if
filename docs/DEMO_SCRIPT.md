# Demo script (5 min) and Q&A (3 min)

Open the app in the audience's language. Keep a second tab ready on "Or open a recorded demo session" in case the LLM is slow.

| Time | Do | Say |
|---|---|---|
| 0:00 | Step 1: type "Should I stay in China after graduation?", category Career, click Analyze | Big decisions are made with scattered advice. Here you walk through the consequences first. |
| 0:40 | Step 2: answer the questions | The Decision Analyst asks only what changes the outcome. |
| 1:10 | Step 3: show evidence cards and perspectives | Positive, negative and real-experience views. Note the demo-data label: this prototype uses a labelled dataset, an authorised Zhihu source plugs into the same interface. |
| 1:50 | Step 4: show three paths and the evaluation | Three genuinely different paths. An evaluator checks that they differ. |
| 2:30 | Step 5: play 2 events on one path, point at the provenance tags | Evidence-based or hypothetical, always labelled. The system never predicts. |
| 3:30 | Finish a second path quickly, or switch to the recorded demo | |
| 4:00 | Step 6: comparison and blueprint, press Export | Risks, assumptions, small experiments, 7/30/90-day plan. |
| 4:40 | Switch language to 中文 or Tiếng Việt | Same flow in three languages. |

## Likely questions
- **Is the data real Zhihu data?** No. Labelled demo dataset; official API terms unconfirmed; no scraping.
- **Does it predict?** No. It explores consequences. No scores or probabilities.
- **What stops hallucination?** Evidence ids are validated in code, unsourced claims are demoted to hypothetical, outputs are schema-checked, an evaluator checks scenarios.
- **What if the model is down?** Provider chain with fallback, clear error with retry, recorded demo session.
- **Privacy?** No database; the session lives in the browser.
- **Next?** Authorised Zhihu retrieval, more topics, saved sessions, user testing.
