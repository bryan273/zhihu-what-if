# WHAT IF? v5 Demo Script & Judge Q&A

Live URL: https://getunfoldia.com/whatif/
Public Repo: https://github.com/bryan273/zhihu-what-if
*(Rehearse once on demo day: live Zhihu search results, hot topics, and daily quotas refresh daily.)*

## Walkthrough Flow (~2 to 4 min)

| Time | Action on Screen | Key Talking Point |
|---|---|---|
| 0:00 | **Home Observatory Hero** -> scroll through the 3 built-in scenarios (`30 / 32 / 36 nodes`) to **Hot on Zhihu today** | Big life choices are usually made from scattered advice. In WHAT IF?, you rehearse diverging futures under uncertainty first, grounded in real Zhihu accounts. |
| 0:20 | **Custom scenario (`#/own`)**: pick scenario language (`English` / `简体中文` / `Tiếng Việt`), enter a dilemma, click *Build simulation* | Choose your target language once up front. AI streams three distinct strategic paths in seconds while locking that scenario to your chosen language. |
| 0:45 | **What people report (`#/voices`)**: inspect live Zhihu posts + scope limits + original `zhihu.com` links | Official Zhihu Search API retrieves first-hand posts, drops promotional/agency accounts, and summarises each into your language while keeping author attribution and original links. |
| 1:15 | **Play a Built-in Probabilistic Case (`masters` or `startup`)**: calibrate baseline -> launch path -> make a choice -> inspect **Two-Beat Outcome Resolution** & **Simulation Model Inspector** | Every choice shifts state and conditional odds, then the seeded engine samples how the external world responds. Qualitative likelihood bands and illustrative model modifiers stay transparent, never claiming real-world forecasts. |
| 2:00 | **Horizon Reached (Ending)**: click **Request second opinion from Zhihu Zhida** | Zhihu Zhida (`zhida-fast-1p5`) highlights two concrete facts to verify first and one overlooked cost, without deciding for you. |
| 2:30 | **4 Replay Modes & Compare**: click **Fresh future** or **Same world, new choices** (or tap a past checkpoint dot to **Branch from here**), then open **Compare trajectories** | Same decision, different worlds: compare seeds, first divergence points, and 6-dimensional state curves side by side without overwriting your original run. |
| 3:05 | **Action Plan (`#/plan`) & Multilingual Switch (`中文` / `Tiếng Việt`)** | Leave with a concrete 7/30/90-day experiment checklist, backed by 21 verified real Zhihu evidence cards across English, Chinese, and Vietnamese. |

## Judge Q&A Reference

- **Is the Zhihu content real?** Yes. Live cards come directly from the official Zhihu Search (`zhihu_search`), Hot List (`hot_list`), and Zhida (`zhida-fast-1p5`) APIs. The 21 built-in evidence cards are also real Zhihu posts collected via the official API, verified verbatim, and linked to `zhihu.com`. Zero scraping.
- **How does the probability engine work without hallucinating?** Built-in scenarios run on a pure client/Node JavaScript engine (`static/engine.js` v2.0) with 98 authored nodes and 648 conditional outcomes. Hard prerequisites block impossible states (for example, Work First never enters a university semester unless re-entry, admission, funding, and visa gates clear), while `mulberry32` dual-stream seeds ensure exact reproducibility. Weights are explicitly labelled as illustrative simulation assumptions, never real-world statistics.
- **Why only generate one language on custom scenarios?** Users select their desired scenario language up front on `#/own`. The app generates and locks that custom scenario in one language (`kase.lang`), saving latency and API tokens while keeping built-in scenarios pre-authored in all three languages (`en`, `zh`, `vi`).
- **How are sensitive inputs handled?** Inputs involving self-harm, immediate danger, harming others, or changing medication are stopped before building a simulation; crisis inputs surface emergency and psychological support helplines (`12356`, `120`, `110`).
