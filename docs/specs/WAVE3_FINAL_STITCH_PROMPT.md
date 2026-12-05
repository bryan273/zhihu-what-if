# WHAT IF? V14 Wave 3: Final Stitch, Zhihu OAuth UI, Spotlight Case, Visual Polish & Submission Package

You are executing **Wave 3 (Final Stitch & Pre-Deploy QA)** in `C:\w\zhihu-what-if`.
Read `C:\w\zhihu-what-if\AGENTS.md` and `C:\w\zhihu-what-if\docs\ZHIHU_OAUTH_PLAN.md` first.

## Hard Constraints
- Work ONLY in `C:\w\zhihu-what-if`. NEVER touch `C:\w\v2push` or `C:\w\unfoldia-site` and NEVER push to any remote (Brain Agent handles final deploy after eyes-on audit).
- Keep `<meta name="robots" content="noindex">` intact.
- Preserve ALL 17 Protected E2E selectors and Wave 1 + Wave 2A + Wave 2B features.
- ZERO em-dashes (never output U+2014 `—` anywhere in code, docs, or JSON).
- ZERO legacy purple/indigo hex (`#0D0B21`, `#7C3AED`, `#8B5CF6`, `#F4F2FB`) AND ZERO legacy default blue (`#2563EB` / `#3B82F6` / `#1D4ED8`) on primary buttons, timeline pills, badges, or navbar brand logo. Everything must follow **Sunroom After Hours** (`Warm Linen #FAF7F1`, `Deep Espresso #1E1915`, `Persimmon #E8592C`, `Sage #3F7D58`, `Sunset Apricot #FDE6D4`).

## Exact 6 Deliverables
1. **Register Flagship Case `accounting_to_dev` as Spotlight #1 (`static/data/{en,zh,vi}/catalog.json`)**:
   - Wire `accounting_to_dev` (already built by Track P2 in `static/data/{en,zh,vi}/accounting_to_dev.json`) at the top/Spotlight #1 of `catalog.json` for `en`, `zh`, and `vi`, with proper title, tagline, tags, category, and 3D scene/art mapping so it plays end-to-end cleanly.
2. **Frontend Zhihu OAuth (`Sign in with Zhihu` / `知乎登录`) + Optional `Sync Zhihu Interests` (`同步知乎收藏与关注`)**:
   - Wire the top-right navbar `Sign in` button (localized EN/ZH/VI: `Sign in with Zhihu` / `知乎登录` / `Đăng nhập Zhihu`) to call `GET {API}/oauth/start?redirect_uri=...` and redirect cleanly to Zhihu OAuth.
   - Handle `?code=...&state=...` callback on page load: call `POST {API}/oauth/exchange`, store session token in `sessionStorage`/`localStorage` cleanly (with 1-click Sign Out), and strip `?code=&state=` from URL via `history.replaceState`.
   - In Character Dossier (`#/setup`), add an optional, non-blocking 1-click button **"Sync Zhihu Interests"** (visible when signed in, or showing subtle "Sign in with Zhihu to sync topics" hint when signed out) that calls `POST {API}/oauth/user-signals` (which aggregates the 5 official `知乎用户数据` endpoints: `contents`, `followees`, `favlists`, `favlist_contents`, `collections`) and pre-fills suggested topics/interests into the player's dossier with clear user control to edit/clear.
   - Must degrade gracefully when offline or in local mock mode (`0` uncaught errors, never force login to play!).
3. **Attribution & Brand Logo Polish**:
   - Copy `C:\w\zhihu-what-if\docs\submission\icons\icon_F3_512.png` to `static/img/whatif_icon.png` (and update `<link rel="icon">` + navbar brand icon to use `img/whatif_icon.png`, retiring the old blue square icon).
   - Add clean, tasteful **"Powered by Unfoldia Studio · Zhihu"** (`Unfoldia Studio · 知乎 联合驱动` in ZH) attribution in the landing footer and decision receipt footer.
4. **Eliminate Remaining Legacy Blue UI Accents & Legacy Em-Dashes**:
   - Inspect `static/game.css`, `static/index.html`, and `static/game.js`: replace all remaining blue primary CTA buttons (e.g. `Observe & step forward`), blue timeline step pills (`The First Regulars`), blue `DECISION CONCLUSION` / `UNRESOLVED FUTURE` badges, and any lingering blue-purple gradient stripe on `WHAT IF · RECEIPT` with the warm **Sunroom After Hours** Persimmon (`#E8592C`), Espresso (`#1E1915`), Sage (`#3F7D58`), and 4 Signature Ombre Gradients.
   - Replace all remaining U+2014 em-dashes in `static/data/{en,zh,vi}/*.json` (there are ~126 legacy ones in older JSON files) with clean commas or ` - ` so `EM_DASH=0` across the ENTIRE `static/` directory.
5. **Update Official Zhihu Hackathon Submission Plan (`docs/PRODUCT_PLAN_ZH.md` & `docs/submission/WhatIf_产品说明计划书.pdf`) to V14**:
   - Update `docs/PRODUCT_PLAN_ZH.md` to highlight V14 **Sunroom After Hours** design, 18 articulated 3D dioramas, 4-level Epistemic Provenance (`L1-L4`), Counter-Survivorship-Bias Intelligence Engine, Flagship Case `会计转码 (Accounting -> Dev)`, and ALL **5 official Zhihu capabilities** (`知乎搜索`, `知乎热榜`, `知乎直答`, `知乎 OAuth 登录`, `知乎用户数据`).
   - Regenerate `docs/submission/WhatIf_产品说明计划书.pdf` using `scripts/build_plan_pdf.py` (fixing any broken image paths if needed, using fresh V14 screenshots).
6. **Mandatory 4-Gate Verification & Studio HQ Inbox Report**:
   - Run `node scripts/check_cases.js en`, `zh`, `vi` (all PASS, including `accounting_to_dev`).
   - Run `.\.venv\Scripts\python.exe -m pytest -q` (all PASS).
   - Verify `EM_DASH=0` and `LEGACY_HEX=0` across all of `static/`.
   - Run Playwright Desktop (`1366x768`) + Mobile (`390x844`) verification capturing screenshots of: Landing (with Unfoldia+Zhihu credit & new icon), Spotlight `accounting_to_dev`, Character Dossier (with Zhihu Sync control), Breather Beat (verifying ZERO blue buttons/pills!), and `WHAT IF · RECEIPT` (verifying ZERO blue badges), plus `.mp4` journey video.
   - Report completion to Studio HQ Inbox via:
     `python "C:\Users\bryan\Documents\AgentOffice\Star-Office-UI\report_to_inbox.py" --project whatif --title "WHAT IF v14 Wave 3: Final Stitch, Zhihu OAuth UI, Polish & Submission PDF" --summary "<exact metrics>" --verdict "APPROVE" --proof "<walkthrough path>"`
   - Cancel any watchdog timers before finishing!
