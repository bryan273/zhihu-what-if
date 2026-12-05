# WHAT IF (V13 Master Upgrade) - Mandatory Quality, Game Authenticity & AI Reasoning Contract

Every agent, subagent, and `/teamwork` worker operating in `C:\w\zhihu-what-if` MUST obey these rules without exception.

## 1. Canonical Master Specification (Read in Full Before Coding)
The complete, authoritative 3-part specification (`1,990` lines) is stored locally at:
- **`docs/specs/prompt_whatif_master_spec.txt`** (Part 1: Core Game Experience, Adaptive Personalization & Signature Price Receipt; Part 2: Game Authenticity, Character/Environment Diversity & 4-Level Deep AI Causal Reasoning; Part 3: Player-Created Paths & Community Experience Contribution).
- Also read `HANDOFF.md` for architecture, safety, and deployment rules.

## 2. Production Safety & Trust Boundaries
- **`C:\w\v2push` Protection**: Pushing `main` in `C:\w\v2push` deploys Unfoldia production. Test any backend/edge-function changes locally first (`scripts/e2e/localfn/run.py` on `127.0.0.1:8799`) and **NEVER push `C:\w\v2push` or `C:\w\unfoldia-site` to remote production without Bryan's explicit approval.**
- **Secrets & Privacy**: Never print, log, or commit `.env` secrets (`ZHIHU_ACCESS_SECRET`, `DEEPSEEK_KEY`, `RKAPI_KEY`). Never auto-publish private user scenarios, custom paths, or experience contributions into the Shared Scenario Library without explicit opt-in/review. Keep `<meta name="robots" content="noindex">`.
- **Epistemic Honesty (4-Level Provenance Law)**: Strictly separate (1) Source-Supported Facts, (2) Supported Inferences, (3) Plausible Hypotheses, and (4) Simulated Gameplay Events. Never fabricate real user quotes/URLs or claim simulated numbers are guaranteed real-world predictions.
- **Formatting**: Zero em-dashes in UI copy, AI post-processing, or user reports. Never reuse `"Diễn tập các tương lai khác nhau trước khi cam kết."`. Never self-award fake scores ("9.8/10").

## 3. Mandatory 5-Slice Architecture (Never Shortcut the 1,990-Line Spec)
To prevent shallow placeholders, build and gate all 3 parts of `docs/specs/prompt_whatif_master_spec.txt` across **5 sequential slices** (each slice must pass Gates 1-3 before starting the next):

1. **Slice 1 - Immersive Narrative Game Visuals, Diverse Characters & Distinct Locations**:
   - Replace dull/corporate UI and repetitive capsule mannequins + cartoon props in `game.css`, `art.js`, and `world3d.js` with an **expressive, playful, modern, 3D-dimensional narrative game aesthetic** (deep indigo, vivid violet, electric blue, warm coral/lavender accents, expressive display typography, clean mobile text-contrast zones).
   - Build a **Character Diversity & Continuity System** (varied age, silhouette, posture, facial structure, outfit, personality, speaking style; persistent identity across scenes; anti-repetition tracking) + **Scenario-Specific Game Environments** (cramped startup apartment, boardroom, restaurant, home desk, corridor) and varied decision mechanics (negotiation, resource allocation, time-pressure, incomplete info).
   - Fix all HUD layout bugs: zero duplicate status pills in `.play-strip` (`Phase 1` / `Horizon reached`), zero sticky `.end-actions` occluding bottom content.

2. **Slice 2 - Adaptive Personalization, Decision Profile & Non-Negotiable Story Conflicts**:
   - Implement fast, adaptive scenario-specific personalization (`What Do You Have?`, `What Must You Protect?`, `What Are You Willing to Trade?`, `What Do You Want to Gain?` + `"Prefer not to say"` / quick-skip) producing an editable **Personal Decision Profile** (`Current Position`, `What Matters`, `Willing to Trade`, `Refuse to Sacrifice`).
   - Wire this profile directly into opening context, realistic option availability, consequence severity, AND mid-game dilemmas that actively test the player's stated **Non-Negotiables**.

3. **Slice 3 - Deep AI Multi-Case Causal Reasoning & 4-Level Provenance**:
   - Upgrade scenario & custom-dilemma reasoning to reconstruct missing intermediate steps (`Initial Conditions -> Decision -> Intermediate Events -> Turning Points -> Consequences`), surface overlooked blind spots through character perspectives (co-founder vs family vs investor), generate counterfactual branches, and maintain strict memory/resource consistency + 4-level provenance view without cluttering narrative prose with platform logos.

4. **Slice 4 - Signature Ending: `"THE PRICE OF YOUR CHOICE"` Receipt & Path Comparison**:
   - Build the iconic game ending moment (**"You made the choice. Now here's the bill."** - checkout/receipt metaphor ONLY on the ending reveal) itemizing: `What You Gain`, `What You Pay` (with estimated quantity/duration/severity clearly labeled), `Risks You Accepted` (materialized vs remaining), `What Remains`, and `The Unexpected Price` (tied to the player's Non-Negotiables), plus side-by-side **Alternative Path Comparison** and updated `Share to Zhihu` PNG card (`WHAT IF` brand, zero old simulator jargon).

5. **Slice 5 - Player-Created Paths (`"What would you do differently?"`) & Experience Contribution Loop**:
   - At road selection and decision points, let players propose their own natural-language choice (`"None of these paths feels right. What would you do differently?"` -> `"A new possibility emerges..."`), generating a full **playable continuation branch** grounded in their profile/constraints (saved & comparable in Personal Library, never a detached chatbot).
   - Post-ending lightweight feedback (`"Did this experience feel real to you?"` / `"Have you personally experienced a situation like this?"`) -> optional conversational Experience Contribution (`What was different?`, `What actually happened?`, `What should the scenario include?`) with AI pattern/contradiction analysis and strict Personal vs Shared Library isolation.

## 4. Mandatory 4-Gate Verification Pipeline
1. **Gate 1 (Static, Unit Tests & Build):** `node scripts/check_cases.js en|zh|vi`, `pytest -q`, `scripts/build_static.py` (`exit code 0`).
2. **Gate 2 (Mechanical UX + Live AI Accuracy + Feature Gate):** `python scripts/e2e/run_all_whatif_gates.py` (`exit code 0`: zero sticky occlusion, zero duplicate pills, valid Price Receipt sections, working in-game Custom Path branch, working Post-Scenario Contribution flow, 5/5 AI entity fidelity, distinct branches, grounded `Ask analyst`, valid Zhihu provenance, clean `Share` PNG).
3. **Gate 3 (Adversarial Multi-Persona Blind Critic):** Separate read-only `blind-critic` worker audits screenshots, AI outputs, character/environment variety, and `.mp4` videos against `docs/specs/prompt_whatif_master_spec.txt`. Must return `VERDICT: APPROVE (0 BLOCKER, 0 MAJOR)`.
4. **Gate 4 (Video-First `.mp4` Deliverables for Bryan):** Smooth recorded user-session videos (`scripts/e2e/out/whatif_desktop_ai_journey.mp4` and `scripts/e2e/out/whatif_mobile_zh_journey.mp4`) with visible cursor & click ripples showing Personalization -> Diverse Scene Play -> Player-Created Custom Path -> Price Receipt ("Here's the bill") -> Experience Contribution, approved by `blind-critic` before notifying Bryan.
