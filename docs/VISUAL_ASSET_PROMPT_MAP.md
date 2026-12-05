# WHAT IF - Visual Asset Prompt Map (Sunroom After Hours)

This catalog implements **Section 9 (Scenario-to-Visual Asset Pipeline)** of `docs/specs/WHAT_IF_Product_Gameplay_Master_Prompt.md` and aligns every visual slot with `docs/specs/WHAT_IF_Art_Direction_Sunroom_After_Hours.md`.

Every scenario runs live right now with **zero broken placeholders** via the procedural Three.js 3D diorama & articulated character engine (`static/world3d.js`) and deterministic 2D/SVG fallback engine (`static/art.js` + `static/bg.js`). Whenever bespoke 2D illustrations, 3D environment textures, character turnarounds, or short motion loops are commissioned or generated, use the canonical prompts below so recurring characters, props, lighting, and palettes stay 100% continuous.

---

## 1. Master Style Prefix & Guardrails

### 1.1 Universal Style Prefix (Prepend to All Prompts)
> Stylized 3D indie adventure art direction inspired by premium narrative games, warm architectural realism, clean sculpted geometry, expressive tactile materials (honey oak, travertine limestone, brushed brass, matte linen, ceramic, terracotta), sunlit atmospheric depth with foreground/midground/background layering, soft golden-hour directional sunlight and warm bounced interior fill, graded in the WHAT IF "Sunroom After Hours" palette: Cloud Ivory (`#F8F4EE`), Sunroom (`#F3E9DC`), Cobalt Blue (`#2878E8`), Persimmon (`#E98770`), Rose Mauve (`#D9A6B8`), Soft Ochre (`#D9B96F`), Sage Mist (`#A6B8B0`), and Ink Plum (`#303342`).

### 1.2 Universal Negative Prompt
> dark horror lighting, murky black shadows, neon cyberpunk purple-blue gradients (`#7C3AED`, `#8B5CF6`, `#0D0B21`), corporate SaaS vector flat art, stick figures, childish chibi proportions, capsule mannequins, stock photo watermarks, cluttered text overlays, uncanny photorealistic skin pores.

---

## 2. Scenario Category & 18-Stage Environment Matrix

| Category (`cat`) | Scenarios Covered | Live 3D Zones (`world3d.js`) | Live 2D/SVG Fallback (`art.js` / `bg.js`) | Bespoke Environment Prompt (16:9 Wide Stage, Left 65% Focal Composition) |
| :--- | :--- | :--- | :--- | :--- |
| **Career & Power** (`career_power`) | `jaycent_elyssa`, `career`, `ai_pivot`, `toxic_boss`, `manager_ic`, `parttime_mba` | `office_tower`, `boardroom`, `penthouse`, `studio`, `transit_bridge` | `office`, `boardroom`, `penthouse` / `office_day`, `meeting_day` | Sunlit corner executive loft and glass boardroom overlooking a warm dusk skyline; honey-oak desk in left-center midground, glass strategy wall with Cobalt (`#2878E8`) and Persimmon (`#E98770`) milestone cards, potted monstera in terracotta planter in foreground left, diagonal golden-hour window sunbeams across limestone floor, open right third for HUD. |
| **Love & Relationships** (`love_relationships`) | `love_money`, `ldr_move`, `ex_return`, `emotional_gap` | `cafe_table`, `night_apartment`, `airport_gate`, `hearth` | `cafe`, `apartment`, `terminal` / `cafe_day`, `street_dusk` | Cozy corner boutique cafe at golden hour; curved mullioned window on the left casting warm Rose Mauve (`#D9A6B8`) and Soft Ochre (`#D9B96F`) sun shafts across terracotta tiles, round oak bistro table with two ceramic espresso cups, walnut espresso bar with brass machine in background, warm pendant lamps glowing softly. |
| **Marriage & Family** (`marriage_family`) | `aging_parents`, `inlaw_boundary`, `family_support`, `childfree_kids` | `hearth`, `night_apartment`, `home_desk`, `harbor` | `hearth`, `apartment`, `harbor` / `living_day`, `living_night` | Warm Sunroom (`#F3E9DC`) family dining and living room; round walnut dining table with steaming Persimmon ceramic teapot, woven Afterglow rug, sheer-curtained bay window with morning light, framed heirloom painting on Cloud Ivory wall, lived-in bookshelf and warm brass floor lamp. |
| **Money & Survival** (`money_survival`) | `elan_split_bet`, `buy_rent`, `freelance_leap`, `debt_payoff`, `roommate_solo` | `ledger`, `lab`, `studio`, `night_apartment`, `home_desk` | `ledger`, `lab`, `studio` / `market_day`, `bedroom_day` | Bright financial and creative workshop studio; tactile wall-mounted runway board with physical Cobalt, Sage Mist, and Persimmon tiles, honey-oak workbench with laptop and ledger folios, sunlit window bay on left, warm brass task lamp, stacked moving boxes hinting at resource trade-offs. |
| **Ethics & Moral Dilemmas** (`ethics_dilemmas`) | `sam_board_coup`, `join_early`, `brick_cafe`, `cofounder_split`, `bootstrap_vc` | `boardroom`, `cafe_table`, `senate`, `ledger`, `office_tower` | `boardroom`, `cafe`, `senate` / `meeting_day`, `hall_day` | Architectural walnut-and-limestone boardroom and artisan cafe workshop; long walnut table with unsigned ivory contract folio and brass seal, tall mullioned windows letting in slanted late-afternoon amber light, subtle shadow contrast suggesting consequential governance stakes without gloomy darkness. |
| **Identity & Personal Life** (`identity_life`) | `masters`, `phd_work`, `double_major`, `gap_reset`, `late_bloom` | `campus_quad`, `archive`, `lab`, `horizon_overlook`, `studio` | `campus`, `archive`, `horizon` / `campus_day`, `campus_dusk` | Sunlit university courtyard and arched reading hall; warm limestone colonnade with terracotta bell dome, manicured Sage Mist (`#A6B8B0`) and olive trees, wooden campus bench with stacked notebooks, golden morning sunlight filtering across paved walkway. |
| **Unexpected Situations** (`unexpected_situations`) | `startup`, `tier1_home`, `civil_exam`, `digital_nomad` | `airport_gate`, `harbor`, `startup_apartment`, `archive`, `transit_bridge` | `terminal`, `harbor`, `viaduct` / `admin_day`, `country_dusk` | Bright international departure gate terminal at dawn; soaring travertine columns, panoramic tarmac glass showing aircraft tailfin against a Golden Hour Ombre sky (`#E98770` to `#E9D4A5`), Ink Plum split-flap departure board with Soft Ochre lettering, oak gate podium, Cobalt and Persimmon carry-on suitcases. |

---

## 3. Distinct Character Turnaround & Continuity Prompts

All characters use **stylized 3D proportions** (articulated hips, knees, shoulders, elbows, layered open-front garments, sculpted hair locks, sclera/iris/pupil eyes) synced with `window.WhatIfCharRegistry`.

1. **Jaycent (`jaycent_huang` - Senior Founder / Executive)**
   - **Runtime Spec**: `broad_exec`, `turtleneck_minimal` in Ink Plum (`#303342`) + Warm Chino trousers (`#D6C7B4`), silver-templed hair, rectangular glasses, gold watch.
   - **Turnaround Prompt**: *3-view orthographic character sheet (front, side, back) of an authoritative East Asian senior tech founder in his late 50s, broad tailored shoulders, architectural Ink Plum knit turtleneck tucked into warm sand pleated trousers, rectangular dark-frame glasses, silver-swept short hair, calm analytical expression, stylized 3D indie adventure character, neutral Cloud Ivory studio backdrop.*
2. **Elyssa (`elyssa_huang` - Institutional Investor / Strategist)**
   - **Runtime Spec**: `tall_lean`, `tailored_blazer` in Rose Berry (`#BA5A6A`) over Cloud Ivory silk blouse + Ink Plum tailored skirt, sleek dark bob cut, brass folio.
   - **Turnaround Prompt**: *3-view orthographic character sheet of an ambitious mid-30s institutional investor, tall lean silhouette, structured Rose Mauve/Berry tailored blazer with open lapels over Cloud Ivory blouse, Ink Plum midi skirt, sharp dark chin-length bob with side fringe, holding a Soft Ochre leather folio, warm confident expression.*
3. **Samual (`sam_founder` - AI Startup CEO)**
   - **Runtime Spec**: `tall_lean`, `hoodie_layers` with Cobalt (`#2878E8`) quilted gilet vest over Sunroom (`#F3E9DC`) hoodie + Persimmon (`#E98770`) cords, tousled brown hair, lanyard badge, leather crossbody satchel.
   - **Turnaround Prompt**: *3-view orthographic character sheet of a mid-30s startup founder, tall lean build, Cobalt Blue tailored utility vest layered over a warm Sunroom cream hoodie, charcoal chinos, Cloud Ivory sneakers, tousled chestnut hair, leather crossbody satchel and lanyard badge, thoughtful high-stakes expression.*
4. **Cafe / Indie Founder (`cafe_owner` - `brick_cafe`)**
   - **Runtime Spec**: `compact_energetic`, `apron_craft` in Espresso (`#8F5339`) bib apron with brass neck loop over rolled-sleeve Cloud Ivory shirt + raw denim trousers, high bun with Soft Ochre tie.
   - **Turnaround Prompt**: *3-view orthographic character sheet of a warm energetic young cafe founder, rolled-sleeve ivory linen shirt under an espresso-brown canvas craft apron with brass hardware and Persimmon pocket tab, cuffed indigo denim, dark hair in a high bun with ochre wrap, welcoming smile.*
5. **Graduate Researcher / Applicant (`researcher` - `masters` / `phd_work`)**
   - **Runtime Spec**: `tall_lean`, open crisp ivory coat / knit cardigan over Cobalt shirt, round brass glasses, crossbody satchel, lanyard.
   - **Turnaround Prompt**: *3-view orthographic character sheet of a mid-20s graduate researcher, open warm stone trench/lab coat over Cobalt Blue knit crew, slate trousers, round brass eyeglasses, brown leather messenger satchel across chest, observant expression.*
6. **Elder Parent (`elder_parent` - `aging_parents` / `family_support`)**
   - **Runtime Spec**: `relaxed_soft`, `cardigan_knit` shawl-collar terracotta cardigan (`#B86B52`) over Sunroom tee, Soft Ochre knit scarf, round glasses, silver hair.
   - **Turnaround Prompt**: *3-view orthographic character sheet of an elder parent in their late 60s, gentle relaxed posture, warm Persimmon-terracotta shawl-collar knit cardigan over cream shirt, Soft Ochre woven scarf, round wire glasses, soft silver hair, dignified reserved expression.*

---

## 4. Symbolic Centerpiece Props & Choice Choreography Loops (GIF / MP4)

| Slot ID | Scenario Moment | Live 3D Waypoint & Camera Action (`world3d.js`) | Short Motion Loop / GIF Prompt (3s Seamless Loop, 24fps) |
| :--- | :--- | :--- | :--- |
| `loop_departure_walk` | Choosing international relocation or study abroad (`career`, `masters`, `ldr_move`) | Protagonist walks `~2.4u` from `threshold` to `focal_left` / `desk_prop` at `airport_gate` under `tracking_pan` shot, pauses to check watch and nod (`nod_confirm`). | *3-second cinematic tracking shot in a sunlit departure terminal: stylized traveler with crossbody satchel walks purposefully across warm limestone tiles through golden morning sunbeams toward a split-flap departure board, pauses beside a Cobalt carry-on suitcase, and looks up toward the tarmac.* |
| `loop_boardroom_clause` | Signing, countering, or refusing high-stakes terms (`jaycent_elyssa`, `sam_board_coup`, `cofounder_split`) | Protagonist strides along floor arc to `desk_prop` in `boardroom`, plays `reach_interact` / `confront_gesture` while camera cuts from `tracking_pan` to `ots_dialogue` or `closeup_reaction`. | *3-second over-the-shoulder cinematic shot in a sunlit walnut boardroom: protagonist steps up to the conference table, extends an articulated hand toward an ivory agreement folio with a Persimmon wax seal, and exchanges a tense gaze with the counterpart across the table.* |
| `loop_cafe_boundary` | Relationship, co-founder, or financial honesty talk (`brick_cafe`, `love_money`, `ex_return`) | Duo actors adjust spacing (`duo_close` vs `duo_tension` vs `duo_split`) around `cafe_table` while `ots_dialogue` frames both faces clearly in left 65% viewport. | *3-second warm golden-hour medium two-shot inside a boutique corner cafe: sunlight streams through a mullioned window onto two steaming ceramic cups as the protagonist leans forward with expressive hand gestures during an honest conversation.* |
| `loop_pressure_shift` | Rising financial/burnout pressure or Non-Negotiable conflict (any scenario `tension >= 0.54`) | `updateEnvironmentPressure()` reveals stacked dossiers & mugs on desk, shifts directional sun toward `Persimmon` dusk, brightens warm interior lamps, and triggers `closeup_reaction` (`fov: 32`). | *3-second atmospheric lighting transition in a warm home study: afternoon sunbeams slowly deepen into Golden Hour Ombre (`#E98770`) while a brass floor lamp blooms with warm amber light over stacked folders and a glowing laptop.* |
| `loop_receipt_horizon` | Scenario finale & Decision Receipt (`"You made the choice. Now here's the bill."`) | Protagonist walks onto `horizon_overlook` terrace (`compass` prop), camera glides into calm golden-hour framing beside the right Decision Receipt panel. | *3-second wide-to-medium cinematic pan on a sunlit limestone overlook terrace at dawn: protagonist walks up the terrace steps to the brass railing overlooking distant Sage Mist hills and a glowing Soft Ochre compass astrolabe.* |

---

## 5. Runtime Fallback & Integrity Checklist

- **3D WebGL Active (`window.WhatIfWorld3D.available() === true`)**:
  - Renders full 18-stage `Sunroom After Hours` 3D dioramas, 2-segment articulated limbs, 5-shot damped camera rig, and multi-waypoint walking (`distance >= 1.35u` per choice commit, `~0.68u` preparatory step on choice hover).
- **WebGL Unavailable / Context Lost (`has3d === false`)**:
  - Automatically falls back to `static/art.js` (`scene()`, `choiceThumb()`, `charPortrait()`, `heroVisual()`, `beatVisual()`) with harmonized `Sunroom After Hours` category palettes, ensuring 100% playability and zero broken images offline.
