Read `C:\w\zhihu-what-if\AGENTS.md`, `C:\w\zhihu-what-if\docs\specs\WHAT_IF_Art_Direction_Sunroom_After_Hours.md`, and `C:\w\zhihu-what-if\docs\specs\WHAT_IF_Product_Gameplay_Master_Prompt.md` completely before changing anything. Also skim `HANDOFF.md` for architecture and safety rules.

You are owning **WAVE 1: Complete Visual Identity ("SUNROOM AFTER HOURS"), Game Title Landing Page, Character Dossier UI, Compact Game HUD & Signature Decision Receipt** in `C:\w\zhihu-what-if`.

### 1. Audit First (Do Not Blindly Wipe Working Logic)
Inspect `static/game.css`, `static/art.css`, `static/fonts.css`, `static/index.html`, `static/i18n4.js`, and `static/share.js`.
- Preserve all working Alpine.js state, routes, event handlers (`game.js`, `engine.js`), 33 scenarios, safety gates, and the **Option 2 Floating Glass desktop play/outcome layout** (~30-35% right panel over full-bleed 3D stage).
- Leave Three.js 3D waypoint pathfinding (`world3d.js`) and backend engine logic (`engine.js`, `whatif-ai`) untouched for Wave 2, except minimal CSS/theme hook colors if needed so the canvas background harmonizes with `Sunroom After Hours`.
- Keep all Protected E2E selectors intact while restyling: `button.burger`, `#lang`, `.setup-foot .btn.primary`, `.dock .btn.primary`, `.road .btn.primary`, `.choice`, `.beat`, `.milestone-stop`, `.end`, `.receipt-shell`, `.cmp-path-card.is-custom`, `img.share-preview`, `textarea.share-text`, `.contrib-card`, `.contrib-opt`, `.cp-trigger-card`, `.cp-emerges-card`.

### 2. Establish Design Tokens & Gradient Language (`static/game.css`, `static/art.css`, `static/fonts.css`)
- Retire all legacy dark-indigo / purple-violet SaaS colors (`#0D0B21`, `#151236`, `#7C3AED`, `#8B5CF6`, `#F4F2FB`).
- Implement the **SUNROOM AFTER HOURS** token system:
  - `--zhihu-blue: #1772F6`, `--cobalt: #2878E8`, `--persimmon: #E98770`, `--rose-mauve: #D9A6B8`, `--soft-ochre: #D9B96F`, `--sage-mist: #A6B8B0`, `--sunroom: #F3E9DC`, `--afterglow: #E9DDE4`, `--ink-plum: #303342`, `--cloud-ivory: #F8F4EE`.
- Implement the **4 Signature Ombre Gradients** (smooth, atmospheric, editorial; never slapped onto every button or card, and always with WCAG-compliant text contrast):
  1. `Signature Cobalt Ombre`: `#1772F6 -> #6C91E8 -> #D9A6B8`
  2. `Golden Hour Ombre`: `#E98770 -> #E8B28B -> #E9D4A5`
  3. `After Hours Ombre`: `#7775B9 -> #A58BBE -> #D9A6B8`
  4. `World Transition Ombre`: `#A6B8B0 -> #7BA9BD -> #2878E8`
  Plus contextual scenario atmosphere tokens (Career, Relationships, Finance, Transformation, Discovery).
- Typography hierarchy: Display (`Space Grotesk`), Body (`Inter` / `Be Vietnam Pro` + CJK stack), Numerical & Receipt (`IBM Plex Mono` with `tabular-nums`).

### 3. Transform Key Surfaces (`static/index.html`, `static/i18n4.js`, `static/share.js`)
1. **Landing Page (`#/` - Surface 1)**:
   - Make it feel immediately like a **premium cinematic indie adventure game Title Screen**, NOT a SaaS homepage, chatbot, or quiz app.
   - Feature rich visual world/scene composition, strong title treatment (`WHAT IF` + `"Every Choice Has a Price."`), `Signature Cobalt Ombre` atmospheric accents, and an unmistakable **Enter the Experience / Start** CTA.
   - Clearly & honestly communicate the Zhihu relationship above the fold: *"Zhihu provides real experiences. What If turns those experiences into interactive scenarios."* + *"What If doesn't tell you what to do. It lets you experience your choices."* (Never imply an official Zhihu partnership.)
   - Replace generic SaaS feature grids with narrative visual storytelling beats (`Enter a Scenario`, `Meet the People`, `Explore Your Choices`, `Experience the Consequences`, `Discover Your Price`), each with distinct visual rhythm.
2. **Explore / Scenario Library (`#/explore`) & Roads (`ROADS` / `VOICES`)**:
   - Style scenario cards, category headers, real Zhihu evidence cards (preserving author + link + provenance clarity), and the 3 Strategic Roads as an art-directed indie game chapter/world selector rather than corporate dashboard cards.
3. **Player Profile / Character Dossier (`SETUP`)**:
   - Style onboarding as an evocative **Character Dossier** (`Personal Background`, `Goals`, `Resources & Constraints`, `Willing to Sacrifice`, `Refuse to Lose`).
   - Enforce progressive disclosure: essential inputs upfront, optional personalization inside an expandable `"Make this experience more personal"` section, visible readiness/progress, and a prominent 1-click `"Skip and start playing"` action that never blocks entry.
4. **In-Game HUD (`PLAY`) & Decision Receipt (`END` + `share.js`)**:
   - Refine the compact game HUD (`Cobalt Blue` primary, `Persimmon` consequential actions, `Rose Mauve` narrative/character moments, `Soft Ochre` discovery, `Ink Plum` / `Cloud Ivory` / `Sunroom` surfaces) while keeping the 3D world visually dominant on desktop (~30-35% right floating panel) and adapting cleanly on Tablet (`768x1024`) and Mobile (`390x844`).
   - Design the iconic **Decision Receipt** finale (`"You made the choice. Now here's the bill."`): concise top-level highlights (`Your Chosen Path`, `What You Gained`, `What You Paid`, `Risks Accepted`, `Opportunities Forgone`, `What Remains`, `Long-Term Implications`) in crisp `IBM Plex Mono` + signature ombre accents, with expandable accordions for full reasoning/provenance and side-by-side path comparison. Update `static/share.js` canvas PNG card to match `Sunroom After Hours`.
5. **Motion & Localization (`EN` / `中文` / `Tiếng Việt`)**:
   - Add purposeful cinematic CSS transitions (scene reveal, dialogue entrance, choice selection, receipt bill reveal; zero cartoonish bounce).
   - Localize new/updated Landing, Dossier, HUD, and Receipt strings cleanly across `en`, `zh`, and `vi` in `static/i18n4.js`.
   - **STRICT RULE**: Zero em-dashes anywhere in HTML, JS, CSS comments/content, or i18n strings.

### 4. Verification Before Finishing (Local Only - Do NOT Push Production)
1. Run `node scripts/check_cases.js en`, `node scripts/check_cases.js zh`, `node scripts/check_cases.js vi` (`exit code 0`).
2. Run `python -m pytest -q` (`exit code 0`).
3. Run `python scripts/build_static.py` (`exit code 0`, keeping `noindex`).
4. Verify zero em-dashes in modified user-facing files and inspect live rendered screenshots at Desktop (`1366x768`), Tablet (`768x1024`), and Mobile (`390x844`) via local server `http://127.0.0.1:8766/whatif/` if Playwright/browser is available.
5. Do NOT touch or push `C:\w\unfoldia-site` or `C:\w\v2push`, and never print `.env` secrets. Summarize what changed and show verification results.
