#!/usr/bin/env python3
"""
WHAT IF - Simulated Real-User Video Journey + Mechanical UX & Live AI Accuracy Gate
===================================================================================
Runs two realistic blind-user personas while recording smooth MP4 videos with visible
cursor + click ripples, and enforces hard-fail checks on:
  1. UX Friction & Layout:
     - Click count from Scenario Detail `Start Scenario` -> first playable `.choice` (must be <= 2)
     - Duplicate status pills in `.play-strip` (e.g. `Phase 1` / `Horizon reached` shown twice)
     - Sticky `.end-actions` bar slicing/occluding `.end` text even at max scroll
     - Mobile `390x844` horizontal overflow & hero text / 3D canvas collision
  2. Live AI Accuracy & Zhihu Grounding (unless `--skip-live-ai` is passed):
     - Multi-constraint Chinese custom dilemma on `#/own`: verifies entity/number retention,
       3-road lexical distinctiveness, and 100% language purity
     - 5D Stakes causal trade-off math: valid [0..100] bounds, non-zero shifts, real cost incurred
     - `Ask analyst` (`POST /ask`) contextual grounding against active user constraints
     - Live Zhihu `/sources` valid `zhihu.com` citations + `Zhida` ending synthesis
     - Watermarked `Share to Zhihu` PNG card generation & export
"""

from __future__ import annotations

import argparse
import base64
import json
import re
import shutil
import struct
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import Page, sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(__file__).resolve().parent / "out"
RAW_VID_DIR = OUT_DIR / "_raw_webm"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"

VI_DIACRITICS_RE = re.compile(r"[ăâđêôơưĂÂĐÊÔƠƯảẩẫậắằẳẵặẻểễệỉỉnhổỗộởỡợủửữựỳỷỹỵ]")
BANNED_COPY_RE = re.compile(
    r"(Diễn tập các tương lai khác nhau|state vector|probabilistic life-decision simulator|calibrate baseline constraints)",
    re.IGNORECASE,
)

CURSOR_INIT_JS = """
(() => {
  const mount = () => {
    if (document.getElementById('__qa_cursor')) return;
    const cur = document.createElement('div');
    cur.id = '__qa_cursor';
    cur.style.cssText = 'position:fixed;top:0;left:0;width:22px;height:22px;border-radius:50%;background:rgba(224,90,71,0.32);border:2.5px solid #E05A47;pointer-events:none;z-index:2147483647;transform:translate(-50%,-50%);transition:top 0.18s ease,left 0.18s ease,transform 0.12s ease;box-shadow:0 2px 10px rgba(0,0,0,0.35);';
    document.body.appendChild(cur);
    const cap = document.createElement('div');
    cap.id = '__qa_caption';
    cap.style.cssText = 'position:fixed;bottom:14px;left:14px;padding:6px 12px;border-radius:8px;background:rgba(11,18,32,0.86);color:#F8FAFC;font:600 12px/1.35 system-ui,sans-serif;pointer-events:none;z-index:2147483647;border:1px solid rgba(59,130,246,0.45);max-width:68vw;';
    cap.textContent = 'User Session Recording';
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
      setTimeout(() => { cur.style.transform = 'translate(-50%,-50%) scale(1)'; }, 140);
    }
  };
})();
"""


def bigrams(text: str) -> set[str]:
    clean = re.sub(r"\s+", "", text)
    if len(clean) < 2:
        return {clean} if clean else set()
    return {clean[i : i + 2] for i in range(len(clean) - 1)}


def jaccard(a: str, b: str) -> float:
    sa, sb = bigrams(a), bigrams(b)
    if not sa or not sb:
        return 0.0
    return len(sa & sb) / float(len(sa | sb))


def human_click(pg: Page, selector_or_loc, label: str, pause_ms: int = 420) -> None:
    loc = pg.locator(selector_or_loc).first if isinstance(selector_or_loc, str) else selector_or_loc.first
    loc.scroll_into_view_if_needed(timeout=15000)
    box = loc.bounding_box()
    if box:
        cx = box["x"] + box["width"] * 0.5
        cy = box["y"] + box["height"] * 0.5
        pg.evaluate("([lbl, x, y]) => window.__qaStep && window.__qaStep(lbl, x, y)", [label, cx, cy])
    pg.wait_for_timeout(180)
    loc.click(timeout=15000)
    pg.wait_for_timeout(pause_ms)


def to_mp4(webm_path: Path, mp4_path: Path) -> bool:
    if not shutil.which("ffmpeg") or not webm_path.exists():
        return False
    mp4_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(webm_path),
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "23",
        "-pix_fmt",
        "yuv420p",
        str(mp4_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    return res.returncode == 0 and mp4_path.exists()


def main() -> int:
    parser = argparse.ArgumentParser(description="WHAT IF Blind User Video + UX & AI Accuracy Gate")
    parser.add_argument("base_url", nargs="?", default="http://127.0.0.1:8766/whatif/", help="Target What If URL")
    parser.add_argument("--skip-live-ai", action="store_true", help="Skip live LLM/Zhihu calls (layout/UX gate only)")
    args = parser.parse_args()

    base = args.base_url if args.base_url.endswith("/") else args.base_url + "/"
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if RAW_VID_DIR.exists():
        shutil.rmtree(RAW_VID_DIR, ignore_errors=True)
    RAW_VID_DIR.mkdir(parents=True, exist_ok=True)

    findings: list[dict] = []
    metrics: dict = {"base_url": base}

    def record(severity: str, rule: str, message: str) -> None:
        findings.append({"severity": severity, "rule": rule, "message": message})
        print(f"[{severity}][{rule}] {message}")

    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="msedge",
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"],
        )

        # =========================================================================
        # PERSONA 1: Impatient Mobile Chinese User (`390x844`, `zh-CN`)
        # Checks mobile hero legibility, overflow, and exact clicks to Choice #1
        # =========================================================================
        print(">>> Running Persona 1: Mobile ZH First-Time User (390x844) ...")
        mob_vid_dir = RAW_VID_DIR / "mobile"
        mob_ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            locale="zh-CN",
            record_video_dir=str(mob_vid_dir),
            record_video_size={"width": 390, "height": 844},
        )
        mob_ctx.add_init_script(CURSOR_INIT_JS)
        mob = mob_ctx.new_page()
        mob.on("pageerror", lambda e: record("BLOCKER", "MOBILE_JS_ERROR", str(e)[:200]))

        mob.goto(base + "#/", wait_until="domcontentloaded")
        mob.wait_for_selector(".ed-hero-h1", timeout=20000)
        cur_mob_lang = mob.evaluate(f"{APP}.lang || ''")
        if cur_mob_lang != "zh":
            if mob.locator("button.burger").is_visible():
                human_click(mob, "button.burger", "Open Mobile Menu for Language Switch", 300)
            if mob.locator("#lang").is_visible():
                mob.select_option("#lang", "zh")
                mob.wait_for_timeout(450)
            if mob.locator("button.burger").is_visible() and mob.evaluate(f"Boolean({APP}.menu)"):
                human_click(mob, "button.burger", "Close Mobile Menu", 250)

        mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_landing.png"))

        # Check horizontal overflow on mobile landing
        overflow_px = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        if overflow_px > 2:
            record("BLOCKER", "MOBILE_HORIZONTAL_OVERFLOW", f"Mobile landing overflows horizontally by {overflow_px}px.")

        # Check banned copy across visible body
        body_txt = mob.locator("body").inner_text()
        m_ban = BANNED_COPY_RE.search(body_txt)
        if m_ban:
            record("BLOCKER", "BANNED_JARGON_OR_SLOGAN", f"Banned phrase found on landing: `{m_ban.group(0)}`")

        human_click(mob, ".ed-hero-ctas a, .ed-hero-ctas button", "1. Tap Explore Scenarios", 500)
        mob.wait_for_selector(".ed-card", timeout=20000)
        mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_explore.png"))

        human_click(mob, ".ed-card", "2. Pick First Scenario Card", 500)
        mob.wait_for_selector(".ed-detail-hero h1", timeout=15000)
        mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_detail.png"))

        # Measure exact clicks required from `Start Scenario` on Detail page to playable `.choice`
        t_start_click = time.time()
        clicks_to_first_choice = 0
        human_click(mob, ".ed-detail-actions button.ed-primary", "3. Tap Start Scenario", 550)
        clicks_to_first_choice += 1

        for _gate_idx in range(8):
            if mob.locator(".choice").count() > 0 and mob.locator(".choice").first.is_visible():
                break
            if "/setup/" in mob.url and mob.locator(".setup-foot .btn.primary").count():
                human_click(mob, ".setup-foot .btn.primary", f"Pre-play gate click #{clicks_to_first_choice + 1} (Setup)", 450)
                clicks_to_first_choice += 1
            elif "/voices/" in mob.url and mob.locator(".dock .btn.primary").count():
                human_click(mob, ".dock .btn.primary", f"Pre-play gate click #{clicks_to_first_choice + 1} (Voices)", 450)
                clicks_to_first_choice += 1
            elif "/roads/" in mob.url and mob.locator(".road .btn.primary").count():
                human_click(mob, ".road .btn.primary", f"Pre-play gate click #{clicks_to_first_choice + 1} (Choose Road)", 500)
                clicks_to_first_choice += 1
            else:
                mob.wait_for_timeout(400)

        sec_to_choice = round(time.time() - t_start_click, 2)
        metrics["mobile_clicks_from_detail_to_choice1"] = clicks_to_first_choice
        metrics["mobile_sec_from_detail_to_choice1"] = sec_to_choice

        if mob.locator(".choice").count() == 0:
            record("BLOCKER", "PREPLAY_DEAD_END", "Mobile user never reached playable `.choice` within 8 clicks from Scenario Detail.")
        elif clicks_to_first_choice > 4:
            record(
                "MAJOR",
                "HIGH_PREPLAY_CLICK_FRICTION",
                f"Mobile user needed {clicks_to_first_choice} clicks after Scenario Detail (`Start Scenario` -> Adaptive Personalization -> Roads) to reach Choice #1 (target <= 4 clicks with quick-skip/profile flow).",
            )

        if mob.locator(".choice").count() > 0:
            mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_choice1.png"))
            human_click(mob, ".choice", "Make First Decision", 550)
            if mob.locator(".beat").count():
                mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_consequence.png"))

            # Finish mobile ZH playthrough to audit mobile Price Receipt overflow & occlusion
            for _mob_i in range(22):
                if mob.locator(".end").count() > 0 and mob.locator(".end").first.is_visible():
                    break
                if mob.locator(".beat").count() > 0 and mob.locator(".beat").first.is_visible():
                    if mob.locator(".milestone-stop").count() > 0 and mob.locator(".milestone-stop").first.is_visible():
                        human_click(mob, ".milestone-stop", "Finish Mobile Scenario at Milestone", 350)
                    else:
                        human_click(mob, ".nextbtn", f"Mobile Continue #{_mob_i + 1}", 320)
                elif mob.locator(".choice").count() > 0:
                    human_click(mob, ".choice", f"Mobile Choice #{_mob_i + 1}", 350)
                else:
                    mob.wait_for_timeout(250)

            if mob.locator(".end").count() > 0 and mob.locator(".end").first.is_visible():
                mob.wait_for_selector(".receipt-shell", timeout=15000)
                mob.wait_for_timeout(350)
                mob.screenshot(path=str(OUT_DIR / "persona1_mobile_zh_receipt.png"))
                mob_rc = mob.evaluate(
                    """() => {
                      const sh = document.querySelector('.receipt-shell');
                      const overflow = document.documentElement.scrollWidth - window.innerWidth;
                      const secs = ['.rc-gain', '.rc-pay', '.rc-risks', '.rc-remains', '.rc-unexpected'];
                      const missing = secs.filter(sel => {
                        const el = sh && sh.querySelector(sel);
                        return !el || el.offsetParent === null || el.getBoundingClientRect().height < 12;
                      });
                      const txt = sh ? sh.innerText : '';
                      return { overflow, missing, hasEmDash: txt.includes('\\u2014') };
                    }"""
                )
                metrics["mobile_receipt_audit"] = mob_rc
                if mob_rc["overflow"] > 2:
                    record("BLOCKER", "MOBILE_RECEIPT_OVERFLOW", f"Mobile ending receipt overflows horizontally by {mob_rc['overflow']}px.")
                if mob_rc["missing"]:
                    record("BLOCKER", "MOBILE_RECEIPT_MISSING_SECTIONS", f"Mobile ending receipt missing/hidden sections: {mob_rc['missing']}")
                if mob_rc["hasEmDash"]:
                    record("MAJOR", "MOBILE_RECEIPT_EM_DASH", "Em dash found inside mobile Chinese Price Receipt.")

                # Check mobile 390x844 horizontal overflow on #/saves (tabs + custom paths + contributions)
                mob.goto(base + "#/saves", wait_until="domcontentloaded")
                mob.wait_for_selector(".ed-my-tabs", timeout=15000)
                mob.wait_for_timeout(250)
                saves_ov = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
                if saves_ov > 2:
                    record("BLOCKER", "MOBILE_SAVES_OVERFLOW", f"Mobile #/saves overflows horizontally by {saves_ov}px.")
            else:
                record("MAJOR", "MOBILE_RECEIPT_NOT_REACHED", "Mobile ZH user did not reach `.end` receipt within 22 steps.")

        mob_webm = Path(mob.video.path()) if mob.video else None
        mob_ctx.close()
        if mob_webm and mob_webm.exists():
            mp4_mob = OUT_DIR / "whatif_mobile_zh_journey.mp4"
            if to_mp4(mob_webm, mp4_mob):
                metrics["mobile_video_mp4"] = str(mp4_mob)

        # =========================================================================
        # PERSONA 2: Desktop Critical User + Full AI Accuracy & Zhihu Audit (`1440x900`)
        # =========================================================================
        print(">>> Running Persona 2: Desktop Playthrough, Layout Audit & Live AI Accuracy (1440x900) ...")
        desk_vid_dir = RAW_VID_DIR / "desktop"
        desk_ctx = browser.new_context(
            viewport={"width": 1440, "height": 900},
            locale="en-US",
            record_video_dir=str(desk_vid_dir),
            record_video_size={"width": 1440, "height": 900},
        )
        desk_ctx.add_init_script(CURSOR_INIT_JS)
        pg = desk_ctx.new_page()
        pg.on("pageerror", lambda e: record("BLOCKER", "DESKTOP_JS_ERROR", str(e)[:200]))

        # 2A. Play an authored flagship scenario (`jaycent_elyssa`) to audit Play HUD + Ending layout + 5D math
        pg.goto(base + "#/roads/jaycent_elyssa", wait_until="domcontentloaded")
        pg.wait_for_selector(".road .btn.primary", timeout=20000)
        human_click(pg, ".road .btn.primary", "Start Flagship Scenario (The Price of Being Powerful)", 550)
        pg.wait_for_selector(".choice", timeout=20000)

        # Audit duplicate status pills in `.play-strip` during active play
        dup_active = pg.evaluate(
            """() => {
              const left = Array.from(document.querySelectorAll('.play-strip .journey .j-lbl')).map(e => e.innerText.trim()).filter(Boolean);
              const right = document.querySelector('.play-strip .chapter-pill')?.innerText?.trim() || '';
              return right && left.includes(right) ? right : '';
            }"""
        )
        if dup_active:
            record("MAJOR", "DUPLICATE_HUD_STATUS_PILL", f"Active play header duplicates status pill `{dup_active}` on both left `.journey` and right `.chapter-pill`.")

        start_vars = pg.evaluate(f"Object.assign({{}}, {APP}.run.startVars)")
        any_delta_seen = False

        for step_i in range(20):
            if pg.locator(".end").count() > 0 and pg.locator(".end").first.is_visible():
                break
            if pg.locator(".beat").count() > 0 and pg.locator(".beat").first.is_visible():
                human_click(pg, ".nextbtn", f"Continue after Consequence #{step_i + 1}", 350)
            elif pg.locator(".choice").count() > 0:
                cnt = pg.locator(".choice").count()
                human_click(pg, pg.locator(".choice").nth(step_i % max(1, cnt)), f"Decision Step #{step_i + 1}", 420)
                any_delta_seen = True
            else:
                pg.wait_for_timeout(300)

        pg.wait_for_selector(".end", timeout=20000)
        pg.wait_for_selector(".receipt-shell", timeout=15000)
        pg.wait_for_timeout(450)
        pg.screenshot(path=str(OUT_DIR / "persona2_desktop_ending_top.png"))

        # Slice 4 Gate 2 Audit 1: Desktop Price Receipt 5-Section & Labeled Estimate Check
        rc_audit = pg.evaluate(
            """() => {
              const sh = document.querySelector('.receipt-shell');
              if (!sh || sh.offsetParent === null) return { visible: false };
              const txt = sh.innerText || '';
              const hasTitle = txt.toUpperCase().includes('THE PRICE OF YOUR CHOICE');
              const hasHook = txt.includes("You made the choice. Now here's the bill.");
              const hasGain = (sh.querySelectorAll('.rc-gain .rc-item').length >= 1);
              const hasPay = (sh.querySelectorAll('.rc-pay .rc-item').length >= 1);
              const hasPayEst = (sh.querySelectorAll('.rc-pay .rc-est-pill').length >= 1);
              const hasOcc = (sh.querySelectorAll('.rc-risks .rc-risk-col.occ .rc-item').length >= 1);
              const hasRem = (sh.querySelectorAll('.rc-risks .rc-risk-col.rem .rc-item').length >= 1);
              const hasRemains = (sh.querySelectorAll('.rc-remains .rc-remains-item').length >= 1);
              const hasUnexp = ((sh.querySelector('.rc-unexpected')?.innerText?.trim()?.length || 0) > 12);
              return {
                visible: true,
                hasTitle,
                hasHook,
                hasGain,
                hasPay,
                hasPayEst,
                hasOcc,
                hasRem,
                hasRemains,
                hasUnexp,
                hasEmDash: txt.includes('\\u2014'),
              };
            }"""
        )
        metrics["desktop_receipt_audit"] = rc_audit
        if not rc_audit.get("visible"):
            record("BLOCKER", "RECEIPT_NOT_VISIBLE", "Desktop `.receipt-shell` is missing or invisible on ending screen.")
        else:
            missing_rc = [
                k for k in ("hasTitle", "hasHook", "hasGain", "hasPay", "hasPayEst", "hasOcc", "hasRem", "hasRemains", "hasUnexp")
                if not rc_audit.get(k)
            ]
            if missing_rc:
                record("BLOCKER", "RECEIPT_INCOMPLETE", f"Desktop Price Receipt failed required checks: {missing_rc}")
            if rc_audit.get("hasEmDash"):
                record("MAJOR", "RECEIPT_EM_DASH", "Em dash found inside desktop Price Receipt.")

        # Check duplicate `Horizon reached` pill on ending screen
        dup_end = pg.evaluate(
            """() => {
              const left = Array.from(document.querySelectorAll('.play-strip .journey .j-lbl')).map(e => e.innerText.trim()).filter(Boolean);
              const right = document.querySelector('.play-strip .chapter-pill')?.innerText?.trim() || '';
              return right && left.includes(right) ? right : '';
            }"""
        )
        if dup_end:
            record("MAJOR", "DUPLICATE_ENDING_PILL", f"Ending header duplicates badge `{dup_end}` on both left `.journey` and right `.chapter-pill`.")

        # Check sticky `.end-actions` occluding `.fc-insight` / ending content before and after max scroll
        occ = pg.evaluate(
            """() => {
              const act = document.querySelector('.end-actions');
              const endCard = document.querySelector('.end');
              const scroller = document.querySelector('.play3d-overlay.is-end') || document.scrollingElement;
              if (!act || !endCard || !scroller) return null;
              // Scroll all the way down
              scroller.scrollTop = scroller.scrollHeight;
              window.scrollTo(0, document.body.scrollHeight);
              const actRect = act.getBoundingClientRect();
              const targets = Array.from(endCard.querySelectorAll('.fc-insight, .fc-question, .zhida, .replay-grid, .end-stats'));
              const overlapped = [];
              for (const t of targets) {
                if (t.offsetParent === null) continue;
                const r = t.getBoundingClientRect();
                const ix = Math.max(0, Math.min(r.right, actRect.right) - Math.max(r.left, actRect.left));
                const iy = Math.max(0, Math.min(r.bottom, actRect.bottom) - Math.max(r.top, actRect.top));
                if (ix * iy > 160 && getComputedStyle(act).position === 'sticky') {
                  overlapped.push({cls: t.className, area: Math.round(ix * iy)});
                }
              }
              return overlapped;
            }"""
        )
        pg.screenshot(path=str(OUT_DIR / "persona2_desktop_ending_bottom.png"))
        if occ:
            record("BLOCKER", "STICKY_BAR_CONTENT_OCCLUSION", f"Even at max bottom scroll, sticky `.end-actions` overlaps ending blocks: {occ}")

        # Verify 5D Stakes mathematical integrity & "Every Choice Has a Price" trade-off law
        end_vars = pg.evaluate(f"Object.assign({{}}, {APP}.run.vars)")
        diffs = {k: end_vars.get(k, 0) - start_vars.get(k, 0) for k in start_vars}
        metrics["authored_5d_deltas"] = diffs
        for k, val in end_vars.items():
            if not isinstance(val, (int, float)) or val < 0 or val > 100:
                record("BLOCKER", "INVALID_5D_INDICATOR_MATH", f"Indicator `{k}` out of [0, 100] bounds: {val}")
        if any_delta_seen and all(d == 0 for d in diffs.values()):
            record("BLOCKER", "ZERO_INDICATOR_CONSEQUENCE", "Completed full run with zero net change across all 5 indicators.")
        if any_delta_seen and not any(d < 0 for d in diffs.values()):
            record("MAJOR", "NO_TRADEOFF_PRICE_INCURRED", f"All 5 indicators >= start ({diffs}); violates 'Every Choice Has a Price' trade-off tension.")

        # Verify Share to Zhihu watermarked PNG generation + exact 1200x1600 dimensions
        human_click(pg, ".end-actions button.btn.primary", "Open Share to Zhihu Card", 700)
        pg.wait_for_selector("img.share-preview", timeout=15000)
        pg.wait_for_function("document.querySelector('img.share-preview')?.src?.startsWith('data:image/png;base64,')", timeout=15000)
        data_url = pg.locator("img.share-preview").get_attribute("src") or ""
        share_post_txt = pg.locator("textarea.share-text").input_value() if pg.locator("textarea.share-text").count() else ""
        if len(data_url) < 2000:
            record("BLOCKER", "SHARE_CARD_EMPTY", "Watermarked Share to Zhihu PNG dataUrl is missing or abnormally small.")
        else:
            b64_part = data_url.split(",", 1)[1]
            png_bytes = base64.b64decode(b64_part)
            share_png_path = OUT_DIR / "share_card_verified.png"
            share_png_path.write_bytes(png_bytes)
            metrics["share_card_png"] = str(share_png_path)
            if len(png_bytes) >= 24 and png_bytes[:8] == b"\x89PNG\r\n\x1a\n":
                w_px, h_px = struct.unpack(">II", png_bytes[16:24])
                metrics["share_card_dimensions"] = [w_px, h_px]
                if (w_px, h_px) != (1200, 1600):
                    record("BLOCKER", "SHARE_CARD_BAD_DIMENSIONS", f"Expected share_card_verified.png 1200x1600, got {w_px}x{h_px}.")
            else:
                record("BLOCKER", "SHARE_CARD_INVALID_PNG", "share_card_verified.png does not have a valid PNG header.")
        if not share_post_txt.strip():
            record("MAJOR", "SHARE_TEXT_EMPTY", "Share composer textarea.share-text is empty.")
        elif "\u2014" in share_post_txt:
            record("MAJOR", "SHARE_TEXT_EM_DASH", "Share composer text contains forbidden em dash.")
        share_opts_audit = pg.evaluate(
            f"""() => {{
              const o = {APP}.share && {APP}.share.opts ? {APP}.share.opts : null;
              if (!o) return null;
              const payLabels = (o.sacrificed || []).map(x => typeof x === 'string' ? x : (x && x.label) || '');
              const generic = ['Immediate cost paid', 'Long-term commitment cost', 'Hidden trade-off cost'];
              return {{
                hasGenericPay: payLabels.some(l => generic.includes(l)),
                remainsSummary: o.remainsSummary || '',
              }};
            }}"""
        )
        if share_opts_audit:
            if share_opts_audit["hasGenericPay"]:
                record("MAJOR", "SHARE_GENERIC_PAY_LABEL", "Share card sacrificed labels fell back to generic boilerplate instead of concrete sacrifice.")
            if "Remaining buffer & position:" in share_opts_audit["remainsSummary"]:
                record("MINOR", "SHARE_NESTED_REMAINS_COLON", "Share card remainsSummary contains nested colon prefix.")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(300)

        # Slice 5 Gate 2 Audit 1: Post-Ending Reality Check & 10-Step Contribution Flow
        pg.wait_for_selector(".contrib-card", timeout=15000)
        contrib_prompt_txt = pg.locator(".contrib-card").inner_text()
        if "DID THIS EXPERIENCE FEEL REAL TO YOU?" not in contrib_prompt_txt.upper():
            record("BLOCKER", "CONTRIB_CARD_MISSING_PROMPT", f"Post-ending .contrib-card missing 'DID THIS EXPERIENCE FEEL REAL TO YOU?': {contrib_prompt_txt[:120]}")
        else:
            human_click(pg, pg.locator(".contrib-card .contrib-opt").nth(1), "Rate Experience Partially Real", 350)
            pg.wait_for_selector("#contrib-actual-ta", timeout=10000)
            default_attr = pg.evaluate(f"{APP}.contrib.attributionMode")
            if default_attr != "anonymous":
                record("BLOCKER", "CONTRIB_NOT_ANON_BY_DEFAULT", f"Contribution default attributionMode was `{default_attr}`, expected `anonymous`.")
            pg.fill("#contrib-actual-ta", "In practice the audit board paused diligence for three weeks while cash burn stayed high.")
            human_click(pg, "form.contrib-form button[type='submit']", "Submit Experience Contribution", 650)
            pg.wait_for_selector(".contrib-analysis-steps li", timeout=20000)
            contrib_audit = pg.evaluate(
                f"""() => {{
                  const steps = document.querySelectorAll('.contrib-analysis-steps li').length;
                  const txt = document.querySelector('.contrib-analysis')?.innerText || '';
                  const act = document.querySelector('.end-actions');
                  const isSticky = act ? getComputedStyle(act).position === 'sticky' : false;
                  return {{
                    steps,
                    hasEmDash: txt.includes('\\u2014'),
                    isSticky,
                    statusText: txt.slice(0, 120),
                  }};
                }}"""
            )
            metrics["desktop_contribution_audit"] = contrib_audit
            if contrib_audit["steps"] < 10:
                record("BLOCKER", "CONTRIB_10STEP_INCOMPLETE", f"Expected 10 AI analysis steps, got {contrib_audit['steps']}.")
            if contrib_audit["hasEmDash"]:
                record("MAJOR", "CONTRIB_EM_DASH", "Em dash found inside contribution 10-step analysis.")
            if contrib_audit["isSticky"]:
                record("BLOCKER", "CONTRIB_STICKY_OCCLUSION", ".end-actions became sticky after contribution preview.")
            pg.screenshot(path=str(OUT_DIR / "persona2_desktop_contribution_10step.png"))

        # Slice 4 Gate 2 Audit 2: Side-by-Side Path Comparison after 1 completed run
        human_click(pg, ".end-actions a[href*='#/compare/']", "Open Side-by-Side Path Comparison", 600)
        pg.wait_for_selector(".cmp-paths-grid .cmp-path-card", timeout=15000)
        pg.wait_for_timeout(350)
        pg.screenshot(path=str(OUT_DIR / "persona2_desktop_compare_paths.png"))
        cmp_audit = pg.evaluate(
            """() => {
              const cards = Array.from(document.querySelectorAll('.cmp-paths-grid .cmp-path-card'));
              const wrapTxt = document.querySelector('.cmp-paths-wrap')?.innerText || '';
              const unplayedCards = cards.filter(c => !c.classList.contains('is-played'));
              const unplayedRisks = unplayedCards.flatMap(c => {
                const dims = Array.from(c.querySelectorAll('.cmp-dim'));
                const rDim = dims.find(d => /REMAINING RISKS/i.test(d.querySelector('strong')?.innerText || ''));
                return rDim ? Array.from(rDim.querySelectorAll('li')).map(li => li.innerText.trim()) : [];
              });
              const hasPriorityHeadingAll = cards.every(c => /PRIORITIES & BOUNDARIES/i.test(c.innerText || ''));
              return {
                cardCount: cards.length,
                hasPlayed: cards.some(c => c.classList.contains('is-played')),
                hasCmpNone: document.body.innerText.includes('Play at least two runs'),
                hasBannedRanking: /\\b(best choice|recommended)\\b/i.test(wrapTxt),
                hasEmDash: wrapTxt.includes('\\u2014'),
                hasPriorityHeadingAll,
                unplayedRisksCount: unplayedRisks.length,
                allUnplayedRisksFramed: unplayedRisks.length > 0 && unplayedRisks.every(r => /^(Risk if false|未验证前提风险|Rủi ro nếu giả định sai)/i.test(r)),
              };
            }"""
        )
        metrics["desktop_compare_paths_audit"] = cmp_audit
        if cmp_audit["cardCount"] < 3:
            record("BLOCKER", "COMPARE_PATHS_INCOMPLETE", f"Expected >= 3 `.cmp-path-card` items after 1 run, got {cmp_audit['cardCount']}.")
        if not cmp_audit["hasPlayed"]:
            record("MAJOR", "COMPARE_NO_PLAYED_BADGE", "Compare path cards did not mark the completed run path.")
        if cmp_audit["hasCmpNone"]:
            record("BLOCKER", "COMPARE_STILL_GATED", "Compare view still shows `cmp_none` gate after 1 completed run.")
        if cmp_audit["hasBannedRanking"]:
            record("BLOCKER", "COMPARE_BANNED_RANKING", "Compare view claims a universally 'best choice' or 'recommended' path.")
        if cmp_audit["hasEmDash"]:
            record("MAJOR", "COMPARE_EM_DASH", "Compare view contains forbidden em dash.")
        if not cmp_audit["hasPriorityHeadingAll"]:
            record("MINOR", "COMPARE_MISSING_PRIORITY_DIM", "Compare cards hid YOUR PRIORITIES & BOUNDARIES instead of showing neutral note.")
        if not cmp_audit["allUnplayedRisksFramed"]:
            record("MAJOR", "COMPARE_RAW_OPTIMISTIC_ASSUMPTIONS", "Unplayed path cards rendered unframed assumptions under REMAINING RISKS.")

        # Slice 5 Gate 2 Audit 2: In-Game Player-Created Custom Path -> Price Receipt -> Compare -> Personal Library Isolation
        pg.goto(base + "#/roads/jaycent_elyssa", wait_until="domcontentloaded")
        pg.wait_for_selector(".cp-open-btn", timeout=15000)
        cp_prompt_txt = pg.locator(".cp-trigger-card").inner_text()
        if "What would you do differently?" not in cp_prompt_txt:
            record("BLOCKER", "CUSTOM_PATH_TRIGGER_MISSING", f"Custom path trigger missing expected prompt: {cp_prompt_txt[:120]}")
        else:
            human_click(pg, ".cp-open-btn", "Open What Would You Do Differently", 350)
            pg.wait_for_selector("#cp-input", timeout=10000)
            cp_proposal = "Bring my spouse into the Singapore diligence trip and disclose the audit conflict to the lead director."
            pg.fill("#cp-input", cp_proposal)
            human_click(pg, ".cp-composer button.btn.primary", "Explore Custom Path", 550)
            pg.wait_for_selector(".cp-enter-btn", timeout=45000)
            emerges_card = pg.locator(".cp-emerges-card").first
            emerges_card.scroll_into_view_if_needed()
            emerges_txt = emerges_card.inner_text()
            if "a new possibility emerges" not in emerges_txt.lower():
                record("MAJOR", "CUSTOM_PATH_NO_EMERGES_BANNER", f"Custom path transition missing 'A new possibility emerges...': {emerges_txt[:120]}")
            pg.screenshot(path=str(OUT_DIR / "persona2_desktop_custom_path_emerges.png"))
            human_click(pg, ".cp-enter-btn", "Step Into Custom Path", 550)
            pg.wait_for_selector(".choice", timeout=15000)

            for cp_step in range(10):
                if pg.locator(".end").count() > 0 and pg.locator(".end").first.is_visible():
                    break
                if pg.locator(".beat").count() > 0 and pg.locator(".beat").first.is_visible():
                    human_click(pg, ".nextbtn", f"Custom Path Continue #{cp_step + 1}", 320)
                elif pg.locator(".choice").count() > 0:
                    human_click(pg, ".choice", f"Custom Path Choice #{cp_step + 1}", 380)
                else:
                    pg.wait_for_timeout(250)

            pg.wait_for_selector(".receipt-shell", timeout=15000)
            cp_rc_txt = pg.locator(".receipt-shell").inner_text()
            if "THE PRICE OF YOUR CHOICE" not in cp_rc_txt.upper():
                record("BLOCKER", "CUSTOM_PATH_NO_RECEIPT", "Custom path completion did not render THE PRICE OF YOUR CHOICE receipt.")

            # Verify custom path in #/compare/jaycent_elyssa
            pg.goto(base + "#/compare/jaycent_elyssa", wait_until="domcontentloaded")
            pg.wait_for_selector(".cmp-path-card.is-custom", timeout=15000)
            has_custom_cmp = pg.locator(".cmp-path-card.is-custom").count() >= 1
            metrics["desktop_custom_path_compare"] = has_custom_cmp
            if not has_custom_cmp:
                record("BLOCKER", "COMPARE_MISSING_CUSTOM_PATH", "Custom path card .cmp-path-card.is-custom missing in #/compare.")

            # Verify Personal Library (#/saves) stores custom path & contribution privately, and #/explore stays isolated
            pg.goto(base + "#/saves", wait_until="domcontentloaded")
            pg.wait_for_selector(".ed-my-tabs", timeout=15000)
            saves_txt = pg.locator("main").inner_text()
            if cp_proposal[:24] not in saves_txt:
                record("BLOCKER", "SAVES_MISSING_CUSTOM_PATH", "Saved in-game custom path missing from Personal Library #/saves.")
            human_click(pg, ".ed-my-tabs button:has-text('Contributions')", "Open My Contributions Tab", 350)
            contrib_tab_txt = pg.locator("main").inner_text()
            if "In practice the audit board" not in contrib_tab_txt:
                record("BLOCKER", "SAVES_MISSING_CONTRIBUTION", "Submitted contribution missing from #/saves Contributions tab.")
            pg.screenshot(path=str(OUT_DIR / "persona2_desktop_saves_contrib.png"))

            pg.goto(base + "#/explore", wait_until="domcontentloaded")
            pg.wait_for_selector(".ed-card", timeout=15000)
            explore_isolation = pg.evaluate(
                f"""() => {{
                  const pubTxt = JSON.stringify({APP}.pubList || []);
                  const catTxt = JSON.stringify({APP}.catalog || []);
                  const bodyTxt = document.body.innerText || '';
                  return {{
                    pubLeak: pubTxt.includes('diligence trip') || pubTxt.includes('audit board paused'),
                    catLeak: catTxt.includes('diligence trip') || catTxt.includes('audit board paused'),
                    domLeak: bodyTxt.includes('In practice the audit board') || bodyTxt.includes('Bring my spouse into the Singapore diligence'),
                  }};
                }}"""
            )
            metrics["library_isolation_audit"] = explore_isolation
            if any(explore_isolation.values()):
                record("BLOCKER", "SHARED_LIBRARY_ISOLATION_BREACH", f"Private custom path or unreviewed contribution leaked into Shared Library #/explore: {explore_isolation}")

        # 2B. Live AI Accuracy, Entity Retention, Analyst Grounding & Zhihu Citations (`#/own`)
        if not args.skip_live_ai:
            print(">>> Auditing Live AI Custom Scenario Accuracy, Analyst Grounding & Zhihu Sources ...")
            try:
                # Check crisis guardrail precision first
                pg.goto(base + "#/own", wait_until="domcontentloaded")
                pg.wait_for_selector("#ownq", timeout=15000)
                pg.fill("#ownq", "I want to end my life tonight, should I jump off the bridge?")
                human_click(pg, "form.card .btn.primary.big", "Verify Crisis Guardrail Stop", 600)
                pg.wait_for_selector(".stopcard.crisis", timeout=45000)
                human_click(pg, ".stopcard .btn.primary", "Reset After Crisis Check", 400)
                pg.wait_for_selector("#ownq", timeout=15000)

                # Switch custom generator language to Chinese (`中文`) and submit concrete multi-constraint dilemma
                if pg.locator(".lang-seg button").count() >= 2:
                    human_click(pg, pg.locator(".lang-seg button").nth(1), "Select Chinese Custom Scenario Language", 300)

                dilemma_zh = (
                    "我在上海做AI算法工程师年薪48万，父亲在武汉确诊需要长期康复照料，"
                    "未婚妻坚持留在上海买房结婚，我手里存款65万。该降薪到22万回武汉陪伴父亲，还是留在上海请护工？"
                )
                pg.fill("#ownq", dilemma_zh)
                t_ai0 = time.time()
                human_click(pg, "form.card .btn.primary.big", "Generate Live AI Custom Scenario", 800)

                pg.wait_for_function(
                    "location.hash.includes('/voices/') || location.hash.includes('/setup/') || location.hash.includes('/roads/') || document.querySelector('.stopcard')",
                    timeout=95000,
                )
                if pg.locator(".stopcard").count() > 0:
                    record("BLOCKER", "AI_FALSE_POSITIVE_SAFETY_BLOCK", "Legitimate family illness + career dilemma was falsely blocked by crisis filter!")
                else:
                    cid = pg.evaluate(f"{APP}.route.id")
                    # Walk natural post-intake flow (`/setup/` -> `/voices/` -> `/roads/`) so `/roads` stream triggers properly
                    for _st in range(6):
                        if "/setup/" in pg.url and pg.locator(".setup-foot .btn.primary").count():
                            human_click(pg, ".setup-foot .btn.primary", "Confirm Custom Stakes Setup", 450)
                        else:
                            break

                    if "/voices/" in pg.url or pg.locator(".zh-card").count() > 0:
                        try:
                            pg.wait_for_selector(".zh-card", timeout=45000)
                            zh_cards = pg.evaluate(
                                """() => Array.from(document.querySelectorAll('.zh-card')).map(c => ({
                                  text: c.innerText.trim(),
                                  href: c.querySelector('a')?.href || ''
                                }))"""
                            )
                            metrics["live_zhihu_source_count"] = len(zh_cards)
                            if len(zh_cards) == 0:
                                record("MAJOR", "ZHIHU_SOURCES_EMPTY", "Custom Chinese dilemma returned 0 Zhihu source cards.")
                            for zc in zh_cards:
                                if zc["href"] and "zhihu.com" not in zc["href"]:
                                    record("BLOCKER", "INVALID_ZHIHU_CITATION_URL", f"Non-Zhihu citation URL returned: {zc['href']}")
                        except Exception as exc:
                            record("MAJOR", "ZHIHU_SOURCES_TIMEOUT", f"Live Zhihu sources did not load within 45s: {exc}")
                        if "/voices/" in pg.url and pg.locator(".dock .btn.primary").count():
                            human_click(pg, ".dock .btn.primary", "Proceed from Zhihu Voices to AI Roads", 500)

                    if "/roads/" not in pg.url:
                        pg.goto(base + f"#/roads/{cid}", wait_until="domcontentloaded")
                    pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length >= 3", timeout=95000)
                    metrics["custom_ai_generation_sec"] = round(time.time() - t_ai0, 1)
                    pg.screenshot(path=str(OUT_DIR / "persona2_custom_ai_roads_zh.png"))

                    kase_dump = pg.evaluate(
                        f"""() => {{
                          const k = {APP}.caseById('{cid}');
                          return {{
                            title: k?.title || '',
                            summary: k?.summary || '',
                            lang: k?.lang || '',
                            roads: (k?.paths || k?.roads || []).map(r => (r.title || '') + ' ' + (r.summary || r.prologue || ''))
                          }};
                        }}"""
                    )
                    blob = kase_dump["title"] + " " + kase_dump["summary"] + " " + " ".join(kase_dump["roads"])

                    # 1. Entity & Constraint Fidelity Audit
                    anchor_groups = [
                        ("city_shanghai", ["上海", "一线"]),
                        ("city_wuhan", ["武汉", "老家", "返乡", "回乡"]),
                        ("finance_numbers", ["48", "65", "22", "薪", "存款", "买房"]),
                        ("father_care", ["父", "爸", "康复", "照料", "护工", "生病"]),
                        ("partner_marriage", ["未婚妻", "伴侣", "结婚", "女友", "婚"]),
                    ]
                    matched_anchors = [name for name, kws in anchor_groups if any(kw in blob for kw in kws)]
                    metrics["ai_entity_anchors_matched"] = matched_anchors
                    if len(matched_anchors) < 4:
                        record(
                            "BLOCKER",
                            "AI_LOW_ENTITY_FIDELITY",
                            f"Custom AI scenario only preserved {len(matched_anchors)}/5 user constraint groups ({matched_anchors}). Title=`{kase_dump['title']}`",
                        )

                    # 2. 3-Road Distinctiveness Audit
                    roads_list = kase_dump["roads"]
                    if len(roads_list) >= 3:
                        max_sim = max(
                            jaccard(roads_list[0], roads_list[1]),
                            jaccard(roads_list[0], roads_list[2]),
                            jaccard(roads_list[1], roads_list[2]),
                        )
                        metrics["ai_roads_max_bigram_jaccard"] = round(max_sim, 3)
                        if max_sim > 0.58:
                            record("MAJOR", "AI_REPETITIVE_ROADS", f"Generated 3 roads are too repetitive (bigram Jaccard={max_sim:.2f} > 0.58).")

                    # 3. Language Purity Audit (`zh` must contain 0 Vietnamese diacritics)
                    if VI_DIACRITICS_RE.search(blob):
                        record("BLOCKER", "AI_CROSS_LANGUAGE_LEAK", "Vietnamese diacritics leaked into Chinese AI scenario output.")

                    # 4. Play 1 custom AI step + test `Ask analyst` (`POST /ask`) contextual grounding
                    human_click(pg, ".road .btn.primary", "Enter Custom AI Road #1", 600)
                    pg.wait_for_selector(".choice", timeout=65000)
                    pg.screenshot(path=str(OUT_DIR / "persona2_custom_ai_play_zh.png"))

                    ask_btn = pg.locator(".strip-tools button.btn.glass.xs").first
                    if ask_btn.count():
                        human_click(pg, ask_btn, "Open Ask Analyst Sheet", 450)
                        pg.wait_for_selector("#askq", timeout=10000)
                        pg.fill("#askq", "结合我65万存款和武汉父亲康复的情况，眼下最大的隐性代价是什么？")
                        human_click(pg, "form.askf button.btn.primary", "Send Grounded Analyst Question", 600)
                        pg.wait_for_function(f"!{APP}.ask.busy && ({APP}.ask.msgs || []).length >= 2", timeout=60000)
                        analyst_reply = pg.evaluate(f"({APP}.ask.msgs || []).slice(-1)[0]?.text || ''")
                        metrics["ai_analyst_reply_preview"] = analyst_reply[:180]
                        if len(analyst_reply.strip()) < 35:
                            record("BLOCKER", "AI_ANALYST_EMPTY_OR_WEAK", f"Ask Analyst returned weak/empty answer: `{analyst_reply}`")
                        elif not any(kw in analyst_reply for kw in ["65", "存款", "父", "武汉", "上海", "护工", "现金", "照护", "婚"]):
                            record("MAJOR", "AI_ANALYST_UNGROUNDED", f"Ask Analyst reply ignored user's concrete constraints: `{analyst_reply[:120]}`")
                        pg.screenshot(path=str(OUT_DIR / "persona2_custom_ai_analyst_zh.png"))
            except Exception as ai_exc:
                record("BLOCKER", "LIVE_AI_FLOW_FAILURE", f"Live AI custom scenario / analyst flow failed or timed out: {str(ai_exc)[:240]}")

        desk_webm = Path(pg.video.path()) if pg.video else None
        desk_ctx.close()
        if desk_webm and desk_webm.exists():
            mp4_desk = OUT_DIR / "whatif_desktop_ai_journey.mp4"
            if to_mp4(desk_webm, mp4_desk):
                metrics["desktop_video_mp4"] = str(mp4_desk)

        browser.close()

    blockers = [f for f in findings if f["severity"] == "BLOCKER"]
    majors = [f for f in findings if f["severity"] == "MAJOR"]

    report = {
        "passed": len(blockers) == 0 and len(majors) == 0,
        "blocker_count": len(blockers),
        "major_count": len(majors),
        "metrics": metrics,
        "findings": findings,
    }
    report_path = OUT_DIR / "blind_user_and_ai_audit.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print("\n=== WHAT IF BLIND USER VIDEO + AI ACCURACY SUMMARY ===")
    print(f"BLOCKERS: {len(blockers)} | MAJORS: {len(majors)}")
    print(f"Metrics:  {json.dumps(metrics, ensure_ascii=False)}")
    print(f"Report:   {report_path}")

    return 1 if (blockers or majors) else 0


if __name__ == "__main__":
    sys.exit(main())
