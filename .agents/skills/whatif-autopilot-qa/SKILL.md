---
name: whatif-autopilot-qa
description: >-
  Zero-typing 5-slice execution, real-persona UX, AI causal reasoning accuracy, and
  video-first review pipeline for the full 1,990-line WHAT IF master redesign spec
  (docs/specs/prompt_whatif_master_spec.txt in C:\w\zhihu-what-if). Use whenever the
  user runs /teamwork, /swarm, /plan, or /grill-me on WHAT IF.
---

# WHAT IF V13 - Master Spec 5-Slice Autopilot & Adversarial QA Skill

Always read [AGENTS.md](../../../AGENTS.md), [docs/specs/prompt_whatif_master_spec.txt](../../../docs/specs/prompt_whatif_master_spec.txt) (all 3 parts, lines 1-1990), and [HANDOFF.md](../../../HANDOFF.md) first. Report to Bryan in concise Bahasa Indonesia (or English when he speaks English), with zero em-dashes.

---

## `/teamwork` (`/swarm`) Closed-Loop Execution Protocol

Do **NOT** ask Bryan to re-paste or summarize `prompt_whatif_master_spec.txt` and do **NOT** interrupt him mid-run.

### Step 1: Coordinator Setup & Automatic Model Routing
1. Load `swarm_pane` (`C:\Users\bryan\.gemini\antigravity\builtin\skills\swarm_pane\SKILL.md`) before adding workers.
2. Call `swarm(action="title", title="WHAT IF V13 Full Game & AI Upgrade")`.
3. Call `swarm(action="models")` to inspect available models:
   - **Carbon / Pro-tier model (default):** Assign to `builder` and `blind-critic`.
   - **Neon / Flash-tier model (if listed):** Assign to `qa-runner`.
   - Use `swarm(action="model", ...)` automatically if any worker hits quota/capacity.
4. Maintain a `1800s` watchdog (`schedule(DurationSeconds=1800, TimerCondition="any")`) whenever background work is running, and cancel all timers when 100% complete.

### Step 2: Spawn Focused Workers Across the 5 Mandatory Slices
Execute strictly one slice at a time (**Slice 1 -> Slice 2 -> Slice 3 -> Slice 4 -> Slice 5** from `AGENTS.md` Section 3) so the 1,990-line spec is never rushed into shallow placeholders:
1. **`builder`** (`workspace: "share"`, Carbon/Pro model):
   - Reads the exact corresponding sections of `docs/specs/prompt_whatif_master_spec.txt` for the active Slice.
   - Implements real, deep architecture and UI/3D/AI logic in `C:\w\zhihu-what-if` (testing any local function updates via `scripts/e2e/localfn/run.py` without pushing `C:\w\v2push` or `C:\w\unfoldia-site` unless Bryan approves).
2. **`qa-runner`** (`workspace: "inherit"`, Neon/Flash model):
   - Runs `python scripts/e2e/run_all_whatif_gates.py` + `v12_redesign_qa.py` + `v5_full_qa.py` after each slice.
   - Verifies `0` console/page errors, `0` sticky overlaps, `0` duplicate pills, real AI entity/causal accuracy, and fresh `.mp4` user-journey videos (`whatif_desktop_ai_journey.mp4`, `whatif_mobile_zh_journey.mp4`). Sends failures straight back to `@builder`.
3. **`blind-critic`** (`workspace: "inherit"`, Carbon/Pro model, strictly read-only):
   - Grades each slice strictly against `docs/specs/prompt_whatif_master_spec.txt`:
     - Does it genuinely feel like a **playful, expressive, dimensional narrative game** (not a dull corporate dashboard or repetitive capsule dolls)?
     - Are characters visually/behaviorally distinct and consistent across scenes, with situation-specific environments?
     - Does Adaptive Personalization + Non-Negotiables materially alter choices, events, and **The Price Receipt ("Here's the bill")**?
     - Do **Player-Created Custom Paths** (`"What would you do differently?"`) play as true in-game branches, and does **Post-Scenario Contribution** separate Personal vs Shared Library cleanly?
   - Can also invoke the `browser` subagent as a blind first-time player. Rejects (`VERDICT: REJECT`) back to `@builder` until `0 BLOCKER, 0 MAJOR`.

### Step 3: Final Video-First Handoff
- Only notify Bryan once **all 5 slices** pass Gates 1-4 and `blind-critic` signs off (`VERDICT: APPROVE`).
- Deliver a concise **Defect-First + Spec Coverage & AI Accuracy Summary** plus links to `scripts/e2e/out/whatif_desktop_ai_journey.mp4`, `scripts/e2e/out/whatif_mobile_zh_journey.mp4`, and `scripts/e2e/out/share_card_verified.png` so Bryan can review everything by video first.
