#!/usr/bin/env python3
"""
Wave 2B End-to-End Desktop (1366x768) & Mobile (390x844) Verification + Video Proof
===================================================================================
Verifies:
  1. Dossier "Skip and start playing" -> Illustrative baseline assumptions + Clear saved dossier
  2. Contrasting Dossier profiles on the same road -> different starting HUD pressure,
     unlocked profile choice vs locked choice reason, and mid-game Non-Negotiable warning
  3. Non-question Observation / Dialogue Breather beat (.breather-beat) + Stage/Kind pacing
  4. 4-Level Epistemic Provenance (L1..L4) across EN, ZH, VI + strict L1 isolation
  5. Missing Path Creation (.cp-emerges-card with L4 simulation notice) -> 7-Highlight Receipt -> #/compare (.cmp-path-card.is-custom + .cmp-rc-mini)
  6. Consent-Aware Community Contribution (perspective + private_device/anonymous_review/attributed_review)
  7. Mobile 390x844 layout hygiene (<= 2px horizontal overflow) + 0 console/page errors + 0 em-dashes
"""

from __future__ import annotations

import functools
import http.server
import json
import shutil
import subprocess
import sys
import threading
from pathlib import Path
from playwright.sync_api import Page, sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parent / "out" / "wave2b"
RAW_VID_DIR = OUT_DIR / "_raw_webm"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"

CURSOR_INIT_JS = """
(() => {
  const mount = () => {
    if (document.getElementById('__qa_cursor')) return;
    const cur = document.createElement('div');
    cur.id = '__qa_cursor';
    cur.style.cssText = 'position:fixed;top:0;left:0;width:22px;height:22px;border-radius:50%;background:rgba(217,91,67,0.30);border:2.5px solid #D95B43;pointer-events:none;z-index:2147483647;transform:translate(-50%,-50%);transition:top 0.16s ease,left 0.16s ease,transform 0.12s ease;box-shadow:0 2px 10px rgba(0,0,0,0.28);';
    document.body.appendChild(cur);
    const cap = document.createElement('div');
    cap.id = '__qa_caption';
    cap.style.cssText = 'position:fixed;bottom:14px;left:14px;padding:6px 12px;border-radius:8px;background:rgba(31,29,34,0.88);color:#FDFBF7;font:600 12px/1.35 system-ui,sans-serif;pointer-events:none;z-index:2147483647;border:1px solid rgba(217,91,67,0.45);max-width:68vw;';
    cap.textContent = 'Wave 2B Verification';
    document.body.appendChild(cap);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  window.__qaStep = (label, x, y) => {
    mount();
    const cap = document.getElementById('__qa_caption');
    if (cap && label) cap.textContent = label;
    const cur = document.getElementById('__qa_cursor');
    if (cur && typeof x === 'number' && typeof y === 'number') {
      cur.style.left = x + 'px';
      cur.style.top = y + 'px';
      cur.style.transform = 'translate(-50%,-50%) scale(0.75)';
      setTimeout(() => { cur.style.transform = 'translate(-50%,-50%) scale(1)'; }, 130);
    }
  };
})();
"""


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def human_click(pg: Page, selector_or_loc, label: str, pause_ms: int = 380) -> None:
    loc = pg.locator(selector_or_loc).first if isinstance(selector_or_loc, str) else selector_or_loc.first
    loc.wait_for(state="visible", timeout=15000)
    loc.scroll_into_view_if_needed(timeout=15000)
    box = loc.bounding_box()
    if box:
        cx = box["x"] + box["width"] * 0.5
        cy = box["y"] + box["height"] * 0.5
        pg.evaluate("([lbl, x, y]) => window.__qaStep && window.__qaStep(lbl, x, y)", [label, cx, cy])
    pg.wait_for_timeout(150)
    loc.click(timeout=15000)
    pg.wait_for_timeout(pause_ms)


def assert_layout_and_copy_clean(pg: Page, stage_name: str) -> None:
    metrics = pg.evaluate(
        """() => {
          const docEl = document.documentElement;
          const overflowX = Math.max(0, docEl.scrollWidth - docEl.clientWidth);
          const text = document.body ? document.body.innerText : '';
          return {
            overflowX,
            hasEmDash: text.includes(String.fromCharCode(0x2014)),
          };
        }"""
    )
    assert metrics["overflowX"] <= 2, f"[{stage_name}] Horizontal overflow {metrics['overflowX']}px > 2px"
    assert not metrics["hasEmDash"], f"[{stage_name}] Forbidden em-dash rendered in visible UI text"


def to_mp4(webm_path: Path, mp4_path: Path) -> bool:
    if not shutil.which("ffmpeg") or not webm_path.exists():
        return False
    mp4_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-i", str(webm_path),
        "-c:v", "libx264", "-preset", "fast", "-crf", "24",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(mp4_path),
    ]
    res = subprocess.run(cmd, capture_output=True)
    return res.returncode == 0 and mp4_path.exists()


def run_desktop_flow(browser, base_url: str, report: dict) -> None:
    ctx = browser.new_context(
        viewport={"width": 1366, "height": 768},
        record_video_dir=str(RAW_VID_DIR),
        record_video_size={"width": 1366, "height": 768},
    )
    ctx.add_init_script(CURSOR_INIT_JS)
    pg = ctx.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" and "favicon" not in m.text.lower() else None)
    pg.on("pageerror", lambda e: page_errors.append(str(e)))

    # 1. Skip Dossier -> Assumed Baseline Banner
    pg.goto(f"{base_url}#/setup/brick_cafe", wait_until="networkidle")
    pg.wait_for_selector(".setup-foot .btn.primary", timeout=15000)
    pg.evaluate(f"{APP}.setLang('en')")
    pg.wait_for_timeout(250)
    assert_layout_and_copy_clean(pg, "desktop_setup_initial")

    human_click(pg, ".dossier-skip-foot", "1. Skip Dossier -> Illustrative Baseline Assumptions", 550)
    pg.wait_for_selector(".roads-assumed-bar", timeout=10000)
    assumed_txt = pg.locator(".roads-assumed-bar").inner_text()
    assert "Illustrative baseline assumptions" in assumed_txt, f"Unexpected assumed bar: {assumed_txt}"
    assert_layout_and_copy_clean(pg, "desktop_roads_skipped")
    pg.screenshot(path=str(OUT_DIR / "wave2b_01_skip_assumed_baseline.png"))

    # 2A. Contrasting Profile A: High Cushion + Strong Network + No Dependants
    pg.goto(f"{base_url}#/setup/brick_cafe", wait_until="networkidle")
    pg.wait_for_selector(".setup-foot .btn.primary", timeout=15000)
    pg.evaluate(
        f"""() => {{
          const a = {APP};
          a.setPillarOpt('have', 'runwayBand', 'long');
          a.setPillarOpt('have', 'networkStrength', 'strong');
          a.setup.draft.have.obligations = [];
          a.setup.draft.protect.nonNegotiables = [];
          if (Array.isArray(a.kase.profile)) {{
            for (const fl of a.kase.profile) {{
              if (fl.type === 'select' && fl.options && fl.options.length) {{
                a.setOpt(fl, fl.options[fl.options.length - 1][0]);
              }}
            }}
          }}
        }}"""
    )
    pg.wait_for_timeout(250)
    human_click(pg, ".setup-foot .btn.primary", "2A. Start with High-Cushion Dossier", 500)
    pg.wait_for_selector(".road .btn.primary", timeout=10000)
    human_click(pg, ".road .btn.primary", "2A. Enter Road A (High Cushion)", 650)
    pg.wait_for_selector(".choice", timeout=15000)

    prof_a_state = pg.evaluate(
        f"""() => {{
          const a = {APP};
          return {{
            startVars: Object.assign({{}}, a.run.startVars),
            unlockedCount: document.querySelectorAll('.c-unlock-pill').length,
            lockedCount: document.querySelectorAll('.choice-locked').length,
          }};
        }}"""
    )
    assert prof_a_state["unlockedCount"] >= 1, f"Expected unlocked choice on High Cushion profile: {prof_a_state}"
    assert_layout_and_copy_clean(pg, "desktop_play_profile_high")
    pg.screenshot(path=str(OUT_DIR / "wave2b_02_profile_high_unlocked.png"))

    # 2B. Contrasting Profile B: Tight Runway + Family Dependants & Debt + Non-Negotiables
    pg.goto(f"{base_url}#/setup/brick_cafe", wait_until="networkidle")
    pg.wait_for_selector(".setup-foot .btn.primary", timeout=15000)
    pg.evaluate(
        f"""() => {{
          const a = {APP};
          a.setPillarOpt('have', 'runwayBand', 'short');
          a.setPillarOpt('have', 'networkStrength', 'limited');
          a.setup.draft.have.obligations = ['dependents', 'debt'];
          a.setup.draft.protect.nonNegotiables = ['family_time', 'financial_floor'];
          if (Array.isArray(a.kase.profile)) {{
            for (const fl of a.kase.profile) {{
              if (fl.type === 'select' && fl.options && fl.options.length) {{
                a.setOpt(fl, fl.options[0][0]);
              }}
            }}
          }}
        }}"""
    )
    pg.wait_for_timeout(250)
    human_click(pg, ".setup-foot .btn.primary", "2B. Start with Tight-Runway & Family Obligations Dossier", 500)
    pg.wait_for_selector(".roads-profile-bar", timeout=10000)
    human_click(pg, ".road .btn.primary", "2B. Enter Road A (Tight Runway + Obligations)", 650)
    pg.wait_for_selector(".choice", timeout=15000)

    prof_b_state = pg.evaluate(
        f"""() => {{
          const a = {APP};
          const lockEl = document.querySelector('.choice-locked .c-lock-reason');
          return {{
            startVars: Object.assign({{}}, a.run.startVars),
            lockedCount: document.querySelectorAll('.choice-locked').length,
            lockedTitle: (document.querySelector('.choice-locked strong')?.innerText || '').trim(),
            lockReasonText: lockEl ? lockEl.innerText.trim() : '',
          }};
        }}"""
    )
    assert prof_a_state["startVars"] != prof_b_state["startVars"], (
        f"Contrasting profiles did not change startVars: {prof_a_state['startVars']} vs {prof_b_state['startVars']}"
    )
    assert prof_b_state["lockedCount"] >= 1 and len(prof_b_state["lockReasonText"]) > 5, (
        f"Expected locked choice with clear reason on Tight profile: {prof_b_state}"
    )
    assert "Deploy reserve cushion" in prof_b_state["lockedTitle"], (
        f"Expected English locked choice title in EN mode, got: {prof_b_state['lockedTitle']}"
    )
    assert_layout_and_copy_clean(pg, "desktop_play_profile_tight")
    pg.screenshot(path=str(OUT_DIR / "wave2b_03_profile_tight_locked.png"))

    # 3. Play Step 1 -> Outcome Beat -> Non-Question Breather Beat -> Step 2 (Mid-game Non-Negotiable Conflict + Kind Pill)
    human_click(pg, ".choice", "3. Commit Step 1 Choice", 650)
    pg.wait_for_selector(".game-dock.beat:not(.breather-beat) .nextbtn", timeout=10000)
    assert_layout_and_copy_clean(pg, "desktop_step1_beat")

    human_click(pg, ".game-dock.beat .nextbtn", "3B. Advance into Scene Observation Breather Beat", 600)
    pg.wait_for_selector(".breather-beat", timeout=10000)
    breather_info = pg.evaluate(
        """() => ({
          choiceButtonsVisible: document.querySelectorAll('.breather-beat .choice').length,
          envText: (document.querySelector('.breather-beat .breather-env')?.innerText || '').trim(),
          kicker: (document.querySelector('.breather-beat .beat-head')?.innerText || '').trim(),
        })"""
    )
    assert breather_info["choiceButtonsVisible"] == 0, "Breather beat must not render quiz choices"
    assert len(breather_info["envText"]) > 10, f"Breather beat missing observation text: {breather_info}"
    assert_layout_and_copy_clean(pg, "desktop_breather_beat")
    pg.screenshot(path=str(OUT_DIR / "wave2b_04_breather_beat.png"))

    human_click(pg, ".breather-cta-btn", "3C. Continue from Breather into Step 2", 550)
    pg.wait_for_selector(".choice", timeout=10000)
    step2_state = pg.evaluate(
        """() => ({
          kindPill: (document.querySelector('.gd-kind-pill')?.innerText || '').trim(),
          nnWarns: Array.from(document.querySelectorAll('.c-nn-warn')).filter((el) => el.offsetParent !== null).map((el) => el.innerText.trim()),
        })"""
    )
    assert step2_state["kindPill"] in ("Action", "Decision", "Reflection"), f"Missing kind pill: {step2_state}"
    assert len(step2_state["nnWarns"]) >= 1, f"Expected mid-game Non-Negotiable warning on Step 2: {step2_state}"

    # 4. Open 4-Level Evidence & Provenance Drawer across EN, ZH, VI
    prov_by_lang = {}
    for lg in ("en", "zh", "vi"):
        pg.evaluate(f"{APP}.setLang('{lg}')")
        pg.wait_for_function(f"() => {APP}.ready === true", timeout=15000)
        pg.wait_for_timeout(250)
        if not pg.locator(".ev-drawer-list").is_visible():
            human_click(pg, ".strip-ev-btn", f"4. Open 4-Level Provenance Drawer ({lg.upper()})", 350)
        pg.wait_for_selector(".prov-honesty-foot", timeout=10000)
        pills = pg.evaluate(
            """() => Array.from(document.querySelectorAll('.modal-card .prov-bar .prov-pill')).map((b) => b.innerText.trim())"""
        )
        honesty = pg.locator(".prov-honesty-foot").inner_text().strip()
        prov_by_lang[lg] = {"pills": pills, "honestyLen": len(honesty)}
        assert_layout_and_copy_clean(pg, f"desktop_prov_drawer_{lg}")
    pg.evaluate(f"{APP}.setLang('en')")
    pg.wait_for_function(f"() => {APP}.ready === true", timeout=15000)
    pg.wait_for_timeout(250)
    human_click(pg, ".strip-ev-btn", "4A. Capture Provenance Drawer (EN)", 350)
    pg.wait_for_selector(".prov-honesty-foot", timeout=10000)
    assert any("L1" in p and "Sourced Experience" in p for p in prov_by_lang["en"]["pills"])
    assert any("L2" in p and "AI Synthesis" in p for p in prov_by_lang["en"]["pills"])
    assert any("L3" in p and "Reasoned Bridge" in p for p in prov_by_lang["en"]["pills"])
    assert any("L4" in p and "Hypothetical Scenario" in p for p in prov_by_lang["en"]["pills"])
    assert all(prov_by_lang[lg]["honestyLen"] > 20 for lg in ("en", "zh", "vi"))
    pg.screenshot(path=str(OUT_DIR / "wave2b_05_provenance_l1_l4.png"))
    human_click(pg, ".modal-card button.x", "4B. Close Provenance Drawer", 350)

    # 5. Missing Path Creation -> L4 Simulation Framing -> Play to 7-Highlight Receipt -> Compare
    human_click(pg, ".cp-play-trigger", "5. Open Missing Path Composer", 350)
    pg.locator(".cp-inline-panel textarea.cp-textarea").fill(
        "Test a 60-day weekend coffee counter pop-up inside an existing bakery with a strict cash-burn cap and preserved family dinners"
    )
    pg.wait_for_timeout(200)
    human_click(pg, ".cp-inline-panel .btn.primary", "5B. Submit Custom Path Proposal", 650)
    if pg.locator(".cp-clarify-box").is_visible():
        human_click(pg, ".cp-clarify-box .btn.ghost", "5B-2. Proceed with Stated Assumptions", 650)
    pg.wait_for_selector(".cp-emerges-card .cp-enter-btn", timeout=15000)
    emerges_info = pg.evaluate(
        """() => ({
          provBadge: (document.querySelector('.cp-emerges-card .cm-prov.l4')?.innerText || '').trim(),
          simNote: (document.querySelector('.cp-emerges-card .cp-sim-note')?.innerText || '').trim(),
        })"""
    )
    assert "L4" in emerges_info["provBadge"], f"Missing L4 badge on custom path: {emerges_info}"
    assert len(emerges_info["simNote"]) > 20, f"Missing simulation notice on custom path: {emerges_info}"
    assert_layout_and_copy_clean(pg, "desktop_custom_path_emerges")
    pg.screenshot(path=str(OUT_DIR / "wave2b_06_custom_path_emerges_l4.png"))

    human_click(pg, ".cp-emerges-card .cp-enter-btn", "5C. Enter Forked Custom Path Branch", 600)
    for step_guard in range(10):
        if pg.locator(".receipt-shell").is_visible():
            break
        if pg.locator(".breather-cta-btn").is_visible():
            human_click(pg, ".breather-cta-btn", f"Advance Breather {step_guard}", 450)
        elif pg.locator(".game-dock.beat .nextbtn").is_visible():
            human_click(pg, ".game-dock.beat .nextbtn", f"Advance Beat {step_guard}", 500)
        elif pg.locator(".choice").first.is_visible():
            human_click(pg, ".choice", f"Pick Custom Branch Choice {step_guard}", 550)
        else:
            pg.wait_for_timeout(350)

    pg.wait_for_selector(".receipt-shell", timeout=15000)
    receipt_lines = pg.evaluate(
        """() => Array.from(document.querySelectorAll('.receipt-shell .rc-ledger .rc-line')).map((li) => ({
          k: li.querySelector('.rc-line-k')?.innerText.trim() || '',
          v: li.querySelector('.rc-line-v')?.innerText.trim() || '',
        }))"""
    )
    assert len(receipt_lines) == 7 and all(r["v"] for r in receipt_lines), (
        f"Expected all 7 Signature Receipt highlights populated, got {len(receipt_lines)}: {receipt_lines}"
    )
    # Expand full ledger accordions to verify detailed sections
    for acc_idx in range(pg.locator("details.rc-acc > summary").count()):
        pg.locator("details.rc-acc > summary").nth(acc_idx).click()
        pg.wait_for_timeout(150)
    assert pg.locator(".rc-gain").is_visible() and pg.locator(".rc-pay").is_visible()
    assert pg.locator(".rc-risks").is_visible() and pg.locator(".rc-remains").is_visible()
    assert_layout_and_copy_clean(pg, "desktop_receipt_expanded")
    pg.screenshot(path=str(OUT_DIR / "wave2b_07_receipt_7_highlights.png"))

    # 6. Consent-Aware Community Contribution Loop (Perspective + Private-on-Device Consent)
    pg.locator(".contrib-card").scroll_into_view_if_needed()
    human_click(pg, ".contrib-card .contrib-opt:nth-child(2)", "6. Rate Scenario Realism (Partially)", 400)
    pg.wait_for_selector(".contrib-form", timeout=10000)
    pg.evaluate(
        f"""() => {{
          const a = {APP};
          a.setContribPerspective('observed_other');
          a.toggleContribTag('includeTags', 'practical_constraint');
          a.toggleContribTag('includeTags', 'alt_outcome');
          a.setConsentScope('private_device');
        }}"""
    )
    pg.locator("#contrib-actual-ta").fill(
        "Observed a close friend test a weekend espresso counter inside a neighborhood bakery first; landlord utility sub-metering delayed opening by three weeks."
    )
    pg.wait_for_timeout(200)
    assert_layout_and_copy_clean(pg, "desktop_contrib_form")
    pg.screenshot(path=str(OUT_DIR / "wave2b_08_contrib_consent_form.png"))

    human_click(pg, ".contrib-form button[type='submit']", "6B. Submit Private-on-Device Contribution", 550)
    pg.wait_for_selector(".contrib-analysis", timeout=10000)
    contrib_saved = pg.evaluate(
        f"""() => {{
          const c = {APP}.contrib.result;
          return {{
            consentScope: c?.consentScope,
            moderationStatus: c?.moderationStatus,
            isVerifiedL1: c?.isVerifiedL1,
            provenanceLevel: c?.provenanceLevel,
            stepsLen: c?.analysis?.steps10?.length || 0,
          }};
        }}"""
    )
    assert contrib_saved == {
        "consentScope": "private_device",
        "moderationStatus": "private",
        "isVerifiedL1": False,
        "provenanceLevel": 4,
        "stepsLen": 10,
    }, f"Unexpected saved contribution record: {contrib_saved}"

    # 7. Compare Paths (#/compare) -> Custom Path + Receipt Highlights Side-by-Side
    human_click(pg, ".rc-compare-cta", "7. Compare Played Custom Path vs Authored Roads", 600)
    pg.wait_for_selector(".cmp-path-card.is-custom", timeout=10000)
    cmp_state = pg.evaluate(
        """() => ({
          totalCards: document.querySelectorAll('.cmp-path-card').length,
          customCards: document.querySelectorAll('.cmp-path-card.is-custom').length,
          rcMiniVisible: document.querySelectorAll('.cmp-path-card.is-custom .cmp-rc-mini').length,
          l4BadgeVisible: document.querySelectorAll('.cmp-path-card.is-custom .cm-prov.l4').length,
        })"""
    )
    assert cmp_state["totalCards"] >= 4 and cmp_state["customCards"] >= 1, f"Missing custom path in compare: {cmp_state}"
    assert cmp_state["rcMiniVisible"] >= 1 and cmp_state["l4BadgeVisible"] >= 1, f"Missing receipt mini/L4 badge: {cmp_state}"
    assert_layout_and_copy_clean(pg, "desktop_compare")
    pg.screenshot(path=str(OUT_DIR / "wave2b_09_compare_custom_receipt.png"))

    # 8. Clear Saved Dossier + Verify Public Catalog Isolation
    pg.goto(f"{base_url}#/roads/brick_cafe", wait_until="networkidle")
    pg.wait_for_selector(".roads-profile-bar .danger-link", timeout=10000)
    human_click(pg, ".roads-profile-bar .danger-link", "8. Clear Saved Dossier from Device", 450)
    pg.wait_for_selector(".roads-assumed-bar", timeout=10000)
    isolation_check = pg.evaluate(
        f"""() => ({{
          hasSavedAfterClear: {APP}.hasSavedProfile('brick_cafe'),
          savedContribCount: {APP}.myContributions().length,
          pubLeakCount: ({APP}.pubList || []).filter((x) => x && (x.isCustomPath || x.consentScope)).length,
        }})"""
    )
    assert isolation_check["hasSavedAfterClear"] is False
    assert isolation_check["savedContribCount"] >= 1
    assert isolation_check["pubLeakCount"] == 0

    assert not console_errors, f"Desktop console errors: {console_errors}"
    assert not page_errors, f"Desktop page errors: {page_errors}"

    raw_vid = Path(pg.video.path()) if pg.video else None
    ctx.close()
    mp4_out = OUT_DIR / "wave2b_desktop_journey.mp4"
    if raw_vid and to_mp4(raw_vid, mp4_out):
        report["desktopVideo"] = str(mp4_out)
    report["desktop"] = {
        "profAStartVars": prof_a_state["startVars"],
        "profBStartVars": prof_b_state["startVars"],
        "lockReason": prof_b_state["lockReasonText"],
        "nnWarnsStep2": step2_state["nnWarns"],
        "receiptHighlightCount": len(receipt_lines),
        "compareState": cmp_state,
        "contribSaved": contrib_saved,
    }


def run_mobile_flow(browser, base_url: str, report: dict) -> None:
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844},
        is_mobile=True,
        has_touch=True,
        record_video_dir=str(RAW_VID_DIR),
        record_video_size={"width": 390, "height": 844},
    )
    ctx.add_init_script(CURSOR_INIT_JS)
    pg = ctx.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    pg.on("console", lambda m: console_errors.append(m.text) if m.type == "error" and "favicon" not in m.text.lower() else None)
    pg.on("pageerror", lambda e: page_errors.append(str(e)))

    pg.goto(f"{base_url}#/setup/jaycent_elyssa", wait_until="networkidle")
    pg.wait_for_selector(".setup-foot .btn.primary", timeout=15000)
    assert_layout_and_copy_clean(pg, "mobile_setup")

    human_click(pg, ".dossier-skip-foot", "Mobile 1. Skip Dossier", 500)
    pg.wait_for_selector(".roads-assumed-bar", timeout=10000)
    assert_layout_and_copy_clean(pg, "mobile_roads")

    human_click(pg, ".road .btn.primary", "Mobile 2. Start Road A", 650)
    pg.wait_for_selector(".choice", timeout=15000)
    assert_layout_and_copy_clean(pg, "mobile_play_step1")

    human_click(pg, ".choice", "Mobile 3. Pick Choice 1", 600)
    pg.wait_for_selector(".game-dock.beat .nextbtn", timeout=10000)
    human_click(pg, ".game-dock.beat .nextbtn", "Mobile 4. Enter Breather", 600)
    pg.wait_for_selector(".breather-beat", timeout=10000)
    assert_layout_and_copy_clean(pg, "mobile_breather")
    pg.screenshot(path=str(OUT_DIR / "wave2b_10_mobile_breather_390x844.png"))

    human_click(pg, ".breather-cta-btn", "Mobile 5. Continue from Breather", 500)
    for step_guard in range(14):
        if pg.locator(".receipt-shell").is_visible():
            break
        if pg.locator(".milestone-stop").is_visible():
            human_click(pg, ".milestone-stop", "Mobile Milestone Finish", 550)
        elif pg.locator(".breather-cta-btn").is_visible():
            human_click(pg, ".breather-cta-btn", f"Mobile Breather {step_guard}", 450)
        elif pg.locator(".game-dock.beat .nextbtn").is_visible():
            human_click(pg, ".game-dock.beat .nextbtn", f"Mobile Beat {step_guard}", 450)
        elif pg.locator(".choice").first.is_visible():
            human_click(pg, ".choice", f"Mobile Choice {step_guard}", 500)
        else:
            pg.wait_for_timeout(300)

    pg.wait_for_selector(".receipt-shell", timeout=15000)
    assert_layout_and_copy_clean(pg, "mobile_receipt")
    pg.screenshot(path=str(OUT_DIR / "wave2b_11_mobile_receipt_390x844.png"))

    assert not console_errors, f"Mobile console errors: {console_errors}"
    assert not page_errors, f"Mobile page errors: {page_errors}"

    raw_vid = Path(pg.video.path()) if pg.video else None
    ctx.close()
    mp4_out = OUT_DIR / "wave2b_mobile_journey.mp4"
    if raw_vid and to_mp4(raw_vid, mp4_out):
        report["mobileVideo"] = str(mp4_out)
    report["mobile"] = {"status": "PASS", "viewport": "390x844"}


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    RAW_VID_DIR.mkdir(parents=True, exist_ok=True)

    dist_dir = REPO_ROOT / "dist"
    handler = functools.partial(QuietHandler, directory=str(dist_dir))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    base_url = f"http://127.0.0.1:{port}/whatif/"

    report: dict = {"baseUrl": base_url}
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        with sync_playwright() as p:
            try:
                browser = p.chromium.launch(headless=True, args=["--use-gl=angle", "--use-angle=swiftshader"])
            except Exception:
                browser = p.chromium.launch(channel="chrome", headless=True, args=["--use-gl=angle", "--use-angle=swiftshader"])
            try:
                run_desktop_flow(browser, base_url, report)
                run_mobile_flow(browser, base_url, report)
            finally:
                browser.close()
    finally:
        srv.shutdown()

    report_path = OUT_DIR / "wave2b_qa_report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print("WAVE2B_E2E_PASS", json.dumps(report, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
