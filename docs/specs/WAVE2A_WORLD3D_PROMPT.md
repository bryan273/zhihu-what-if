Read `C:\w\zhihu-what-if\AGENTS.md`, `C:\w\zhihu-what-if\docs\specs\WHAT_IF_Art_Direction_Sunroom_After_Hours.md` (Parts 4, 5, 10, 11), and `C:\w\zhihu-what-if\docs\specs\WHAT_IF_Product_Gameplay_Master_Prompt.md` (Sections 8, 9, 10.2) completely before modifying any code.

You are owning **WAVE 2A: Stylized 3D World Overhaul, Distinct Characters, Real Waypoint Character Movement & 5-Shot Cinematic Camera Rig** in `C:\w\zhihu-what-if`.

### 1. Scope & File Ownership (Preserve Wave 1 UI & Game Engine)
- **Primary files you own**: `static/world3d.js`, `static/art.js`, `static/bg.js` (plus optional minimal hook calls from `static/game.js` ONLY to pass current scenario/location/choice-target/speaker/emotion into `world3d.js`).
- **DO NOT break Wave 1 ("SUNROOM AFTER HOURS")**: Do not alter the Landing Page, Character Dossier, Decision Receipt, or Option 2 Floating Glass (`33.7%`) layout in `static/index.html` and `static/game.css`. Keep all 17 Protected E2E selectors intact and **ZERO em-dashes**.

### 2. Core Upgrade Requirements (Eliminate Blocky Purple Capsule Mannequins & Static Stages)
1. **Rich Scenario-Specific Stylized 3D Environments (`Sunroom After Hours` Palette)**:
   - Replace the flat grey slab + generic arch with **distinct, bright, architectural 3D diorama worlds** tailored to scenario categories (never dark/gloomy horror lighting):
     * **Career / Office / Startup**: Sunlit modern workspace / co-working loft / glass boardroom with warm wood desks, potted plants, monitors, windows with golden-hour light shafts.
     * **Study Abroad / Campus / Airport**: Departure gate terminal / sunlit university quad / library hall with warm stone columns, departure board, luggage/books, trees.
     * **Relationships / Family / Home**: Warm sunroom apartment / cozy cafe window table / twilight city street crossing with warm pendant lamps, coffee cups, armchairs, framed art.
     * **Finance / Entrepreneurship**: Boutique cafe counter / artisan workshop / sunlit studio desk with architectural depth (foreground, midground, background).
   - Use bright directional golden-hour / daylight lighting, soft shadows, subtle atmospheric haze matching `Sunroom` (`#F3E9DC`), `Cloud Ivory` (`#F8F4EE`), `Cobalt Blue` (`#2878E8`), `Persimmon` (`#E98770`), `Rose Mauve` (`#D9A6B8`), `Soft Ochre` (`#D9B96F`), and `Sage Mist` (`#A6B8B0`).
   - Make the environment visually react to player progress/pressure (warm sunlight shifting toward golden dusk / amber lamp glow or cluttered props as stakes rise).
2. **Distinct Stylized Characters (Zero Purple Capsule Clone Recolors)**:
   - Upgrade procedural Three.js character rigs in `world3d.js` so protagonists and NPCs (`co-founder`, `parent`, `partner`, `recruiter`, `mentor`, `friend`) have **genuinely distinct silhouettes, body proportions, layered outfits (jacket/coat/collar/scarf/bag/glasses/distinct hair geometry), expressive head/eye/hand poses, and warm `Sunroom After Hours` clothing palettes** (retire the blocky purple capsule!).
   - Keep recurring characters visually consistent across beats within a scenario, and track cast variety so no two NPCs in the same scene look like recolored clones.
3. **Meaningful Waypoint Movement & Choice Choreography (NEVER Rotate-in-Place)**:
   - When the player hovers or commits a choice, the protagonist MUST **physically walk with animated stride (arm/leg swing, subtle torso bob, head turn) along scene waypoints** toward a meaningful destination/prop or NPC (e.g., walking toward the departure gate, approaching a colleague's desk, stepping to the cafe window, turning to face a partner during a tough talk) + play an **interaction gesture** (nod, reach, sit/lean, react) synchronized with the narrative beat!
   - Smoothly transition between scene locations when the story chapter changes.
4. **5-Shot Cinematic Camera Rig**:
   - Never present every turn from one static camera angle! Implement smooth damped camera transitions (`cubic-bezier`-like easing, framing character cleanly in the **left ~65% viewport** on desktop so the right `33.7%` Floating Glass card NEVER covers the protagonist!):
     1. **Wide Establishing Shot** (scene/chapter opening)
     2. **Medium Interaction Shot** (normal decision turn)
     3. **Over-the-Shoulder (OTS) Conversation Shot** (dialogue / NPC confrontation)
     4. **Close-Up Emotional Reaction Shot** (milestone / Non-Negotiable conflict / outcome reveal)
     5. **Cinematic Tracking / Decision Pan** (following character walking along waypoints after committing a choice)
   - Adapt camera framing cleanly on Tablet (`768x1024`) and Mobile (`390x844`) vertical viewports so the protagonist stays centered in the visible top stage above the bottom sheet.
5. **Visual Asset Prompt Map (Section 9 of Product Master Prompt)**:
   - Create `docs/VISUAL_ASSET_PROMPT_MAP.md` cataloging any future bespoke 2D/3D/GIF illustration slots per scenario category with ready prompts, while ensuring the live Three.js procedural scenes look polished and complete right now with zero broken placeholders.

### 3. Verification Before Finishing (Local Only - Do NOT Push Production)
1. Run `node scripts/check_cases.js en`, `zh`, `vi` (`exit code 0`).
2. Run `.\.venv\Scripts\python.exe -m pytest -q` (`exit code 0`, 54+ passed).
3. Run `.\.venv\Scripts\python.exe scripts/build_static.py` (`exit code 0`, `noindex` kept).
4. Run Playwright visual + motion verification at Desktop (`1366x768`), Tablet (`768x1024`), and Mobile (`390x844`) across at least 3 distinct scenario categories (`career`, `masters`, `love_money`/`brick_cafe`), verifying:
   - Distinct 3D environments & distinct characters (zero blocky purple capsules)
   - Measurable character world-position displacement (`distance > 0.5` units, not rotate-only!) + distinct camera angles across beats
   - 0 console/WebGL errors, 0 em-dashes, smooth framing with the right `33.7%` Floating Glass HUD.
5. Do NOT push `C:\w\unfoldia-site` or `C:\w\v2push`. Report results & embed screenshots in `walkthrough.md`, and emit an `UNREAD` card to Studio HQ Inbox (`report_to_inbox.py --project whatif ...`).
