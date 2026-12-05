Read `C:\w\zhihu-what-if\AGENTS.md`, `C:\w\zhihu-what-if\docs\specs\WHAT_IF_Product_Gameplay_Master_Prompt.md` (Sections 3, 4, 5, 6, 7, 10.3, 11, 13, 14), and `HANDOFF.md` completely before modifying any code.

You are owning **WAVE 2B: Profile-Driven Simulation Impact, Journey Pacing, 4-Level Epistemic Provenance, Missing Path Creation & Consent-Aware Community Loop** in `C:\w\zhihu-what-if`.

### 1. Scope & Strict Wave 1 + Wave 2A Preservation
- **Primary files you own**: `static/engine.js`, `static/game.js`, `static/i18n4.js` (new/updated strings across EN/ZH/VI), `tests/test_probabilistic_engine.py` (plus minimal additive slots inside `static/index.html` / `static/game.css` ONLY if needed for provenance/consent/breather controls, strictly styled in `Sunroom After Hours` tokens).
- **DO NOT break Wave 1 (`Sunroom After Hours` UI + 33.7% Floating Glass) or Wave 2A (`world3d.js` 18 dioramas, articulated cast, waypoint walking, 5-shot camera)**!
- Keep all **17 Protected E2E selectors** intact (`button.burger`, `#lang`, `.setup-foot .btn.primary`, `.dock .btn.primary`, `.road .btn.primary`, `.choice`, `.beat`, `.milestone-stop`, `.end`, `.receipt-shell`, `.cmp-path-card.is-custom`, `img.share-preview`, `textarea.share-text`, `.contrib-card`, `.contrib-opt`, `.cp-trigger-card`, `.cp-emerges-card`) and **ZERO em-dashes** anywhere.
- **Production safety**: Test any `whatif-ai` edge function changes locally ONLY (`scripts/e2e/localfn/run.py`), and **NEVER push `C:\w\v2push` or `C:\w\unfoldia-site`**.

### 2. Core Upgrade Requirements (Product Master Prompt Sections 3-7 & 14)
1. **Personalization Dossier Must Materially Change the Simulation (Section 3.3)**:
   - Audit how `setup` / Character Dossier fields (`Background/Country`, `Savings/Resources`, `Constraints/Responsibilities`, `Risk Tolerance`, `Willing to Sacrifice`, `Refuse to Lose / Non-Negotiables`) flow into `engine.js` & `game.js`.
   - Ensure two players choosing the exact same road with materially different profiles (e.g., *High Savings + No Dependants* vs *Tight Savings + Family Obligations*) receive **measurably different** starting resource pressure, unlocked/locked option availability (with clear reason labels), consequence severity, and mid-game dilemmas that directly test their stated **Non-Negotiables**.
   - Ensure `"Skip and start playing"` works cleanly without blocking or inventing unstated personal facts (label defaults clearly as illustrative assumptions).
   - Allow players to review, edit, and clear/delete their saved local profile cleanly.
2. **Simulate the Real-Life Journey & Pacing (Not a Quiz / Not a Checklist - Sections 4 & 10.3)**:
   - Audit the pacing of turns in `game.js` / `engine.js`: ensure players get breathing room via **short non-question observation / dialogue / environmental discovery beats** (e.g., a concise `"Observe / Continue"` cinematic breather or character perspective moment between heavy decisions, so not every single beat ends with a multiple-choice quiz!).
   - Keep a balanced mix of **Action**, **Decision**, and **Reflection** prompts grounded in practical real-life stages (preparation, adaptation, unexpected disruption, turning point) without turning into a dry procedural checklist.
3. **4-Level Epistemic Provenance Transparency (Section 5.2)**:
   - Strictly distinguish and surface clear inspectable provenance labels (without cluttering main story prose with platform logos):
     * **L1 · Sourced Experience** (real Zhihu post with author + clickable original link)
     * **L2 · AI Synthesis** (recurring pattern synthesized across multiple sources)
     * **L3 · Reasoned Bridge** (intermediate practical step inferred between start & outcome)
     * **L4 · Hypothetical Scenario** (plausible gameplay event/branch simulated for exploration)
   - Never fabricate testimonials, URLs, or claim simulated scores are guaranteed real-world predictions.
4. **Missing Path Creation & Receipt Replay Comparison (Sections 6 & 11)**:
   - Verify & polish the in-game `"What would you do differently?"` custom path flow (`.cp-trigger-card` -> `.cp-emerges-card`): clearly label custom-generated paths as simulations informed by available evidence, preserve original authored branches, and ensure custom runs save cleanly and appear side-by-side in **Alternative Path Comparison** (`.cmp-path-card.is-custom`) with Receipt highlights (`Your Chosen Path`, `What You Gained`, `What You Paid`, `Risks Accepted`, `Opportunities Forgone`, `What Remains`, `Long-Term Implications`).
5. **Consent-Aware Post-Experience Community Contribution Loop (Section 7)**:
   - Verify & upgrade the post-ending `.contrib-card` workflow so players can:
     * Rate whether the scenario felt accurate/relevant to reality
     * Specify their perspective (`Personal experience` vs `Observed someone else` vs `General opinion`)
     * Contribute a missing event, correction, constraint, or alternative outcome
     * Explicitly select **Consent / Attribution preference** (`Keep private on my device` / `Allow anonymous review to improve future scenarios` / `Allow attributed review`) — never auto-publishing unreviewed user contributions as verified facts, and keeping them strictly separated from L1 Sourced Experiences.
   - Localize all new/updated strings across `en`, `zh`, and `vi` in `static/i18n4.js`.

### 3. Verification Before Finishing (Local Only - Do NOT Push Production)
1. Run `node scripts/check_cases.js en`, `zh`, `vi` (`exit code 0`).
2. Add targeted unit tests in `tests/test_probabilistic_engine.py` proving:
   - Two contrasting Dossier profiles produce measurably different resource states / option unlocks / Non-Negotiable conflict triggers on the same road.
   - 4-Level Provenance classification (`L1`..`L4`) and Consent-Aware Contribution schema behave deterministically.
   - Run `.\.venv\Scripts\python.exe -m pytest -q` (`exit code 0`, all tests passing).
3. Run `.\.venv\Scripts\python.exe scripts/build_static.py` (`exit code 0`, `noindex` preserved) and verify **0 em-dashes** in modified files.
4. Run Playwright verification (`Desktop 1366x768` + `Mobile 390x844`) exercising: Skip flow, Contrasting Profile impact, Breather/Dialogue beat, Provenance drawer (`L1-L4`), Custom Path -> Receipt -> Compare, and Consent-Aware Contribution submission with **0 console errors**.
5. Write `walkthrough.md` and emit an `UNREAD` summary card to Studio HQ Inbox (`python "C:\Users\bryan\Documents\AgentOffice\Star-Office-UI\report_to_inbox.py" --project whatif ...`). Do NOT push to production.
