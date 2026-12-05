# WHAT IF (V14 Master Upgrade - Sunroom After Hours) - Mandatory Art Direction, Product & QA Contract

Every agent (Claude Opus, Antigravity Carbon/Neon, subagents, and `/teamwork` workers) operating in `C:\w\zhihu-what-if` MUST obey these rules without exception.

## 1. Canonical Master Specifications (Single Source of Truth)
Read these before modifying any code:
1. **`docs/specs/WHAT_IF_Art_Direction_Sunroom_After_Hours.md`** - **PRIMARY VISUAL & ART DIRECTION AUTHORITY** ("SUNROOM AFTER HOURS" warm-bright palette, 4 Signature Ombre Gradients, Game Title Landing Page, HUD, Dossier, Decision Receipt, Motion, Responsive). **Supersedes all older dark indigo / purple-violet color notes.**
2. **`docs/specs/WHAT_IF_Product_Gameplay_Master_Prompt.md`** - **PRIMARY PRODUCT, GAMEPLAY & PROVENANCE AUTHORITY** (Zhihu-to-What-If honest positioning, Progressive Personalization that changes simulation, Journey Pacing vs Quiz/Checklist, 4-Level Epistemic Provenance, Waypoint Character Movement, Missing Path Creation, Consent-Aware Community Loop, 16-item DoD).
3. **`docs/specs/prompt_whatif_master_spec.txt`** & **`HANDOFF.md`** - Supplementary implementation details, architecture, Zhihu API quotas, safety gates, and deployment rules. (Whenever visual colors conflict, `WHAT_IF_Art_Direction_Sunroom_After_Hours.md` wins.)

## 2. Locked Visual Identity: "SUNROOM AFTER HOURS" & 4 Signature Ombres
- **Core Principle**: A vibrant, bright, warm, sophisticated cinematic indie adventure game ("Every Choice Has a Price."). NEVER a dark horror scene, corporate SaaS homepage, quiz app, or generic purple-blue AI gradient template.
- **Locked Brand Palette**:
  - `Zhihu Blue`: `#1772F6` (Brand recognition & knowledge connection - never dominate every screen)
  - `Cobalt Blue`: `#2878E8` (Primary interactive brand color)
  - `Persimmon`: `#E98770` (Consequential decisions, actions, emotional moments)
  - `Rose Mauve`: `#D9A6B8` (Characters, narrative, emotional storytelling)
  - `Soft Ochre`: `#D9B96F` (Discovery, rewards, opportunities)
  - `Sage Mist`: `#A6B8B0` (Calm environments & secondary visual elements)
  - `Sunroom`: `#F3E9DC` (Warm light surfaces)
  - `Afterglow`: `#E9DDE4` (Soft transitional surfaces)
  - `Ink Plum`: `#303342` (Typography, high-contrast dark HUD surfaces)
  - `Cloud Ivory`: `#F8F4EE` (Readable light surfaces & backgrounds)
- **Locked 4 Signature Ombre Gradients** (smooth, atmospheric, controlled; never on every button/card):
  1. `Signature Cobalt Ombre`: `#1772F6 -> #6C91E8 -> #D9A6B8` (Main brand expression, landing hero support, transitions, loading)
  2. `Golden Hour Ombre`: `#E98770 -> #E8B28B -> #E9D4A5` (Warm narrative scenes, discovery, positive transitions)
  3. `After Hours Ombre`: `#7775B9 -> #A58BBE -> #D9A6B8` (Emotional scenarios, reflection, alternative paths)
  4. `World Transition Ombre`: `#A6B8B0 -> #7BA9BD -> #2878E8` (Entering worlds, scenario transitions, unlocking paths)
- **Typography**: Display: `Space Grotesk` (or `Sora`); Body: `Inter` / `Manrope` / `Be Vietnam Pro` + CJK stack; Numbers/Receipt: `IBM Plex Mono` (`tabular-nums`).
- **Banned Legacy Visuals**: Retire legacy dark-purple SaaS tokens (`#0D0B21`, `#151236`, `#7C3AED`, `#8B5CF6`, `#F4F2FB`), stick-figure/clone recolor mannequins, oversized SaaS feature grids, and static-rotation-only choices.

## 3. Production Safety, Epistemic Honesty & Protected E2E Hooks
- **Production Safety**: Pushing `main` in `C:\w\v2push` deploys Unfoldia production. Test backend changes locally first (`scripts/e2e/localfn/run.py` on `127.0.0.1:8799`). **NEVER push `C:\w\v2push` or `C:\w\unfoldia-site` without Bryan's explicit approval.** Keep `<meta name="robots" content="noindex">`.
- **Secrets & Privacy**: Never print, log, or commit `.env` secrets (`ZHIHU_ACCESS_SECRET`, `DEEPSEEK_KEY`, `RKAPI_KEY`). Consent-aware community contributions must stay isolated from verified sources until reviewed.
- **4-Level Epistemic Provenance**: Strictly distinguish (1) `Sourced Experience` (real Zhihu post with author + link), (2) `AI Synthesis`, (3) `Reasoned Bridge`, and (4) `Hypothetical Scenario` (simulated gameplay). Never claim official Zhihu partnership or present simulated numbers as real predictions.
- **Zero Em-Dashes**: Never use em-dashes in UI copy, i18n strings, AI outputs, or user reports.
- **Protected Functional & E2E Class Hooks**: Preserve Alpine.js state/bindings in `static/index.html` + `game.js` (including the Option 2 Floating Glass desktop play/outcome layout) and keep these E2E selector hooks intact while restyling:
  `button.burger`, `#lang`, `.setup-foot .btn.primary`, `.dock .btn.primary`, `.road .btn.primary`, `.choice`, `.beat`, `.milestone-stop`, `.end`, `.receipt-shell`, `.cmp-path-card.is-custom`, `img.share-preview`, `textarea.share-text`, `.contrib-card`, `.contrib-opt`, `.cp-trigger-card`, `.cp-emerges-card`.

## 4. Sequential Wave Execution Plan
1. **Wave 1 (Claude Opus - Art Direction, Design System & Game Title Landing Page)**:
   - Implement `Sunroom After Hours` CSS tokens + 4 Signature Ombres in `static/game.css` & `static/art.css`, transform Landing Page (`#/`), Explore/Scenario Library (`#/explore`), Progressive Character Dossier (`SETUP` + `Skip and start playing`), Compact Game HUD (`PLAY`, keeping 30-35% desktop Floating Glass panel), and Signature **Decision Receipt** (`"You made the choice. Now here's the bill."`) across EN/ZH/VI (`static/i18n4.js`, `static/share.js`).
2. **Wave 2A (3D World, Distinct Characters, Waypoint Movement & Cinematic Camera)**:
   - Upgrade `static/world3d.js`, `static/art.js`, `static/bg.js` with bright scenario-specific environments (golden-hour, daylight campus, warm cafe, modern office, city dusk), distinct character silhouettes/proportions, real waypoint walking/interactions on choices, and 5-shot camera transitions (wide, medium, OTS, close-up, pan) + documented asset prompt map.
3. **Wave 2B (Gameplay Journey Pacing, Profile Impact, 4-Level Provenance & Community Loop)**:
   - Upgrade `static/engine.js`, `static/game.js`, scenario flows, and local-tested AI prompts so Dossier profile & Non-Negotiables materially alter options/pressure/consequences, pacing mixes observation/cinematic beats with Action/Decision/Reflection choices, 4-level provenance is inspectable, and Missing Path + Consent-Aware Contribution work end-to-end.
4. **Wave 3 (Responsive Polish & 4-Gate Adversarial Video QA)**:
   - Verify Desktop (`1366x768`), Tablet (`768x1024`), and Mobile (`390x844`); pass `node scripts/check_cases.js en|zh|vi`, `pytest -q`, `python scripts/build_static.py`, `python scripts/e2e/run_all_whatif_gates.py`, and `safety_api.py`; pass independent fresh-context **Blind Critic** (`0 BLOCKER, 0 MAJOR`); deliver `.mp4` videos + report to Studio HQ Inbox.

## 5. Recurring Engineering Guardrails (Auto-Learned)
- **Vietnamese Diacritic Regex Purity**: When detecting Vietnamese text via regex character classes (such as in `inferCaseLang`), include ONLY non-ASCII Vietnamese diacritic codepoints (`/[ăâđêôơưĂÂĐÊÔƠƯảẩẫậắằẳẵặẻểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỷỹỵ]/`) and never accidentally leave ASCII letters (`n`, `h`, `o`, `i`) inside `[...]`, which would misclassify English strings as Vietnamese.
- **Language Switch Drawer Lifecycle**: `app.setLang(lang)` in `static/game.js` runs `this.loadCases().then(() => this.parse())`, which asynchronously closes modal drawers (`evidenceDrawer.open`, `causal.open`, `ask.open`). Always await `app.ready === true` before reopening or querying modal drawers in Playwright E2E scripts.
