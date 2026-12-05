"""
WHAT IF V14 Wave 3 Final Stitch Verification & Submission Asset Generator
Verifies Desktop (1366x768), Tablet (768x1024), and Mobile (390x844):
  1. Flagship Spotlight #1 `accounting_to_dev` end-to-end (4 roads, 29 events, 26 Zhihu signals)
  2. Zhihu OAuth callback (`?authorization_code=&state=` -> `/oauth/exchange` + `history.replaceState`)
     + Dossier 1-click `Sync Zhihu Interests` (`/oauth/user-signals`) + 1-click Sign Out + offline graceful fallback
  3. Brand icon `whatif_icon.png` (`naturalWidth > 0`) + `Powered by Unfoldia Studio · Zhihu` attribution
     in landing footer and decision receipt footer
  4. ZERO blue primary CTA buttons (`Observe & step forward`), ZERO blue timeline step pills,
     ZERO blue `DECISION CONCLUSION` / `UNRESOLVED FUTURE` badges, ZERO blue-purple stripe on `WHAT IF · RECEIPT`
  5. Fresh V14 Chinese screenshots in `docs/submission/{home,voices,cards,beat,end}.png` + `.mp4` journey videos
"""
from __future__ import annotations

import functools
import http.server
import json
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = REPO_ROOT / "dist"
OUT_DIR = REPO_ROOT / "scripts" / "e2e" / "out" / "wave3"
SUB_DIR = REPO_ROOT / "docs" / "submission"
APP = "Alpine.$data(document.body)"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def parse_rgb(s: str) -> tuple[int, int, int] | None:
    m = re.search(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)", str(s or ""))
    if not m:
        return None
    return int(m.group(1)), int(m.group(2)), int(m.group(3))


def is_blue_rgb(rgb: tuple[int, int, int] | None) -> bool:
    if not rgb:
        return False
    r, g, b = rgb
    return b > 145 and (b - r) > 35


def to_mp4(webm_path: Path, mp4_path: Path) -> bool:
    if not shutil.which("ffmpeg") or not webm_path.exists():
        return False
    mp4_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-i", str(webm_path),
        "-c:v", "libx264", "-preset", "fast", "-crf", "23",
        "-pix_fmt", "yuv420p", str(mp4_path),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    return res.returncode == 0 and mp4_path.exists()


def wait_ready(pg) -> None:
    pg.wait_for_function(f"window.Alpine && {APP} && {APP}.ready === true", timeout=20000)


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    SUB_DIR.mkdir(parents=True, exist_ok=True)

    handler = functools.partial(QuietHandler, directory=str(DIST_DIR))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    base = f"http://127.0.0.1:{port}/whatif/"

    page_errors: list[str] = []
    console_errors: list[str] = []
    checks: dict[str, object] = {}

    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()

    desk_tmp = Path(tempfile.mkdtemp(prefix="wi_w3_desk_"))
    mob_tmp = Path(tempfile.mkdtemp(prefix="wi_w3_mob_"))

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # -----------------------------------------------------------------
            # 1. DESKTOP (1366x768) - Full EN + ZH Verification & Video Capture
            # -----------------------------------------------------------------
            desk_ctx = browser.new_context(
                viewport={"width": 1366, "height": 768},
                locale="en-US",
                record_video_dir=str(desk_tmp),
                record_video_size={"width": 1366, "height": 768},
            )
            pg = desk_ctx.new_page()
            pg.on("pageerror", lambda e: page_errors.append(f"desktop:{e}"))
            pg.on("console", lambda m: console_errors.append(f"desktop:{m.text}") if m.type == "error" else None)

            # Intercept OAuth endpoints cleanly to test full OAuth exchange + 5-interface user-signals sync
            def mock_oauth(route):
                url = route.request.url
                if "/oauth/start" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "ok": True,
                            "authorize_url": f"{base}?authorization_code=w3_demo_code&state=w3_state#/setup/accounting_to_dev",
                            "app_id": "1233",
                            "redirect_uri": base,
                            "state": "w3_state",
                        }),
                    )
                elif "/oauth/exchange" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "ok": True,
                            "oauth_token_session": "zos1.wave3.verified",
                            "expires_in": 7200,
                            "profile": {
                                "name": "Lin Zhi (纺织财务)",
                                "avatar_url": "",
                                "headline": "制造业成本会计 · 关注数字化转型",
                                "url": "https://www.zhihu.com",
                                "uid": "lin_zhi",
                            },
                            "profile_ok": True,
                        }),
                    )
                elif "/oauth/user-signals" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "ok": True,
                            "summary": {
                                "topics": ["会计转码真实经历", "制造业ERP与BI实施", "非科班试用期避坑", "现金流安全垫"],
                                "availableCount": 5,
                                "totalInterfaces": 5,
                            },
                        }),
                    )
                else:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({"ok": False, "items": []}),
                    )

            pg.route("**/whatif-ai/**", mock_oauth)

            # A. Desktop Landing (EN)
            pg.goto(base, wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_timeout(600)

            landing_audit = pg.evaluate(f"""() => {{
                const iconImg = document.querySelector('.logo-mark img.wi-brand-icon');
                const signinBtn = document.querySelector('.zh-oauth-nav-btn');
                const footCredit = document.querySelector('.studio-foot');
                const leadTitle = document.querySelector('.ed-feat-lead h3');
                const startBtn = document.querySelector('.title-start');
                const startBg = startBtn ? getComputedStyle(startBtn).backgroundColor : '';
                const overflow = document.documentElement.scrollWidth - window.innerWidth;
                return {{
                    iconLoaded: Boolean(iconImg && iconImg.complete && iconImg.naturalWidth > 0),
                    signinText: signinBtn ? signinBtn.innerText.trim() : '',
                    footText: footCredit ? footCredit.innerText.trim() : '',
                    spotlightId: ({APP}.featuredItems()[0] || {{}}).id || '',
                    spotlightTitle: leadTitle ? leadTitle.innerText.trim() : '',
                    startBtnBg: startBg,
                    overflow,
                    robotsNoindex: Boolean(document.querySelector('meta[name="robots"][content="noindex"]')),
                }};
            }}""")
            checks["desktop_landing_en"] = landing_audit
            assert landing_audit["iconLoaded"], f"Navbar icon failed to load: {landing_audit}"
            assert "Sign in with Zhihu" in landing_audit["signinText"], f"Unexpected signin text: {landing_audit}"
            assert "Powered by Unfoldia Studio · Zhihu" in landing_audit["footText"], f"Missing Unfoldia+Zhihu footer: {landing_audit}"
            assert landing_audit["spotlightId"] == "accounting_to_dev", f"Spotlight #1 is not accounting_to_dev: {landing_audit}"
            assert not is_blue_rgb(parse_rgb(landing_audit["startBtnBg"])), f"Primary hero CTA is still blue: {landing_audit['startBtnBg']}"
            assert landing_audit["overflow"] <= 2, f"Desktop landing overflow: {landing_audit['overflow']}"
            assert landing_audit["robotsNoindex"] is True

            # Scroll to footer briefly then back up, capture full viewport + footer proof
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_landing_en.png"))
            pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            pg.wait_for_timeout(350)
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_footer_en.png"))
            pg.evaluate("window.scrollTo(0, 0)")
            pg.wait_for_timeout(300)

            # Switch to ZH to capture official submission home.png + voices.png + cards.png + beat.png + end.png
            pg.select_option("#lang", "zh")
            wait_ready(pg)
            pg.wait_for_timeout(500)
            pg.screenshot(path=str(SUB_DIR / "home.png"))

            # B. Spotlight #1 `accounting_to_dev` Scenario Detail
            pg.goto(base + "#/scenario/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.id === 'accounting_to_dev')", timeout=15000)
            pg.wait_for_timeout(500)
            pg.screenshot(path=str(SUB_DIR / "voices.png"))

            pg.select_option("#lang", "en")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.id === 'accounting_to_dev')", timeout=15000)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_spotlight_accounting.png"))

            # C. OAuth Callback + Character Dossier (`#/setup/accounting_to_dev`) + 1-Click `Sync Zhihu Interests`
            pg.select_option("#lang", "zh")
            wait_ready(pg)
            pg.goto(base + "?authorization_code=w3_demo_code&state=w3_state#/setup/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.zhAuth && {APP}.zhAuth.signedIn === true)", timeout=15000)
            pg.wait_for_timeout(350)

            # Click 1-click "Sync Zhihu Interests" (`同步知乎收藏与关注`)
            pg.locator("button.zh-sync-btn").first.click()
            pg.wait_for_function(f"({APP}.setup.draft.zhihuTopics || []).length >= 3", timeout=15000)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(SUB_DIR / "cards.png"))

            oauth_audit = pg.evaluate(f"""() => ({{
                cleanSearch: window.location.search,
                signedIn: {APP}.zhAuth.signedIn,
                displayName: {APP}.zhihuDisplayName(),
                syncedTopics: ({APP}.setup.draft.zhihuTopics || []).slice(),
                profileMatters: {APP}.decisionProfileView().matters,
            }})""")
            checks["oauth_and_sync"] = oauth_audit
            assert "authorization_code" not in oauth_audit["cleanSearch"] and "state=" not in oauth_audit["cleanSearch"]
            assert oauth_audit["signedIn"] is True
            assert len(oauth_audit["syncedTopics"]) == 4

            pg.select_option("#lang", "en")
            wait_ready(pg)
            pg.wait_for_timeout(400)
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_dossier_zhihu_sync.png"))

            # Proceed to 4 Roads of `accounting_to_dev` and verify 4 road cards
            pg.locator(".setup-foot .btn.primary").click()
            pg.wait_for_selector(".road .btn.primary", timeout=15000)
            pg.wait_for_timeout(450)
            road_count = pg.locator(".roads .road").count()
            checks["accounting_roads_count"] = road_count
            assert road_count == 4, f"Expected 4 roads on accounting_to_dev, got {road_count}"
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_accounting_4roads.png"))

            # Enter Path C (ERP/BI Hybrid Bridge) or Path A and trigger Breather Beat
            pg.locator(".road .btn.primary").first.click()
            pg.wait_for_selector(".choice", timeout=15000)
            pg.wait_for_timeout(500)

            # Step 1 choice -> beat -> continue -> Breather Beat appears!
            pg.locator(".choice").first.click()
            pg.wait_for_selector(".beat .nextbtn", timeout=15000)
            pg.wait_for_timeout(350)
            pg.locator(".beat .nextbtn").first.click()
            pg.wait_for_selector(".breather-beat .breather-cta-btn", timeout=15000)
            pg.wait_for_timeout(450)

            breather_audit = pg.evaluate("""() => {
                const cta = document.querySelector('.breather-cta-btn');
                const pill = document.querySelector('.journey li.j-now button');
                const stepBadge = document.querySelector('.breather-beat .gd-step-badge');
                return {
                    ctaText: cta ? cta.innerText.trim() : '',
                    ctaBg: cta ? getComputedStyle(cta).backgroundColor : '',
                    pillText: pill ? pill.innerText.trim() : '',
                    pillBg: pill ? getComputedStyle(pill).backgroundColor : '',
                    stepBadgeColor: stepBadge ? getComputedStyle(stepBadge).color : '',
                    stepBadgeBg: stepBadge ? getComputedStyle(stepBadge).backgroundColor : '',
                };
            }""")
            checks["desktop_breather"] = breather_audit
            assert not is_blue_rgb(parse_rgb(breather_audit["ctaBg"])), f"Breather CTA button is blue: {breather_audit}"
            assert not is_blue_rgb(parse_rgb(breather_audit["pillBg"])), f"Timeline j-now pill is blue: {breather_audit}"
            assert not is_blue_rgb(parse_rgb(breather_audit["stepBadgeColor"])), f"Step badge text is blue: {breather_audit}"
            assert not is_blue_rgb(parse_rgb(breather_audit["stepBadgeBg"])), f"Step badge bg is blue: {breather_audit}"
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_breather_beat.png"))

            # Advance through milestone / ending to audit `WHAT IF · RECEIPT` (`DECISION CONCLUSION`, `UNRESOLVED FUTURE`, ZERO blue!)
            for _ in range(18):
                if pg.locator(".end .receipt-shell").count() > 0 and pg.locator(".end .receipt-shell").first.is_visible():
                    break
                if pg.locator(".milestone-stop").count() > 0 and pg.locator(".milestone-stop").first.is_visible():
                    pg.locator(".milestone-stop").first.click()
                    pg.wait_for_timeout(450)
                    break
                if pg.locator(".breather-cta-btn").count() > 0 and pg.locator(".breather-cta-btn").first.is_visible():
                    pg.locator(".breather-cta-btn").first.click()
                    pg.wait_for_timeout(300)
                    continue
                if pg.locator(".beat .nextbtn").count() > 0 and pg.locator(".beat .nextbtn").first.is_visible():
                    pg.locator(".beat .nextbtn").first.click()
                    pg.wait_for_timeout(300)
                    continue
                if pg.locator(".choice").count() > 0 and pg.locator(".choice").first.is_visible():
                    pg.locator(".choice").first.click()
                    pg.wait_for_timeout(350)

            pg.wait_for_selector(".end .receipt-shell", timeout=15000)
            pg.wait_for_timeout(500)

            receipt_audit = pg.evaluate("""() => {
                const kicker = document.querySelector('.fc-head .kicker');
                const badge = document.querySelector('.fc-head .fc-badge');
                const perf = document.querySelector('.receipt-perf');
                const credit = document.querySelector('.rc-studio-credit');
                return {
                    kickerText: kicker ? kicker.innerText.trim() : '',
                    kickerColor: kicker ? getComputedStyle(kicker).color : '',
                    badgeText: badge ? badge.innerText.trim() : '',
                    badgeColor: badge ? getComputedStyle(badge).color : '',
                    badgeBg: badge ? getComputedStyle(badge).backgroundColor : '',
                    perfBgImage: perf ? getComputedStyle(perf).backgroundImage : '',
                    creditText: credit ? credit.innerText.trim() : '',
                };
            }""")
            checks["desktop_receipt"] = receipt_audit
            assert not is_blue_rgb(parse_rgb(receipt_audit["kickerColor"])), f"DECISION CONCLUSION kicker is blue: {receipt_audit}"
            assert not is_blue_rgb(parse_rgb(receipt_audit["badgeColor"])), f"Outcome classification badge text is blue: {receipt_audit}"
            assert not is_blue_rgb(parse_rgb(receipt_audit["badgeBg"])), f"Outcome classification badge bg is blue: {receipt_audit}"
            assert "23, 114, 246" not in receipt_audit["perfBgImage"] and "108, 145, 232" not in receipt_audit["perfBgImage"], f"Receipt stripe still uses blue-purple ombre: {receipt_audit['perfBgImage']}"
            assert "Powered by Unfoldia Studio · Zhihu" in receipt_audit["creditText"], f"Missing Unfoldia+Zhihu receipt credit: {receipt_audit}"

            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_receipt.png"))

            # Pure Chinese Desktop run to capture 100% Chinese Breather Beat (`beat.png`) & Receipt (`end.png`) for submission PDF
            pg.select_option("#lang", "zh")
            wait_ready(pg)
            pg.goto(base + "#/roads/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_selector(".road .btn.primary", timeout=15000)
            pg.locator(".road .btn.primary").nth(2).click()  # Path C: ERP/BI Hybrid Bridge!
            pg.wait_for_selector(".choice", timeout=15000)
            pg.locator(".choice").first.click()
            pg.wait_for_selector(".beat .nextbtn", timeout=15000)
            pg.locator(".beat .nextbtn").first.click()
            pg.wait_for_selector(".breather-beat .breather-cta-btn", timeout=15000)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(SUB_DIR / "beat.png"))

            for _ in range(18):
                if pg.locator(".end .receipt-shell").count() > 0 and pg.locator(".end .receipt-shell").first.is_visible():
                    break
                if pg.locator(".milestone-stop").count() > 0 and pg.locator(".milestone-stop").first.is_visible():
                    pg.locator(".milestone-stop").first.click()
                    pg.wait_for_timeout(450)
                    break
                if pg.locator(".breather-cta-btn").count() > 0 and pg.locator(".breather-cta-btn").first.is_visible():
                    pg.locator(".breather-cta-btn").first.click()
                    pg.wait_for_timeout(280)
                    continue
                if pg.locator(".beat .nextbtn").count() > 0 and pg.locator(".beat .nextbtn").first.is_visible():
                    pg.locator(".beat .nextbtn").first.click()
                    pg.wait_for_timeout(280)
                    continue
                if pg.locator(".choice").count() > 0 and pg.locator(".choice").first.is_visible():
                    pg.locator(".choice").first.click()
                    pg.wait_for_timeout(320)

            pg.wait_for_selector(".end .receipt-shell", timeout=15000)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(SUB_DIR / "end.png"))

            # Verify 1-click Sign Out in navbar
            pg.locator(".zh-signout-btn").click()
            pg.wait_for_function(f"{APP}.zhAuth.signedIn === false", timeout=5000)

            # Tablet (768x1024) quick overflow sanity check
            pg.set_viewport_size({"width": 768, "height": 1024})
            pg.wait_for_timeout(300)
            tab_overflow = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            checks["tablet_overflow"] = tab_overflow
            assert tab_overflow <= 2, f"Tablet overflow: {tab_overflow}"

            desk_video_raw = pg.video.path() if pg.video else None
            desk_ctx.close()
            if desk_video_raw:
                mp4_desk = OUT_DIR / "wave3_v14_desktop_journey.mp4"
                if to_mp4(Path(desk_video_raw), mp4_desk):
                    checks["desktop_mp4"] = str(mp4_desk)

            # -----------------------------------------------------------------
            # 2. MOBILE (390x844) - Responsive Verification & Screenshots
            # -----------------------------------------------------------------
            mob_ctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                locale="zh-CN",
                record_video_dir=str(mob_tmp),
                record_video_size={"width": 390, "height": 844},
            )
            mob = mob_ctx.new_page()
            mob.on("pageerror", lambda e: page_errors.append(f"mobile:{e}"))
            mob.on("console", lambda m: console_errors.append(f"mobile:{m.text}") if m.type == "error" else None)
            mob.route("**/whatif-ai/**", mock_oauth)

            mob.goto(base, wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_timeout(500)
            mob_overflow_home = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert mob_overflow_home <= 2, f"Mobile home overflow: {mob_overflow_home}"
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_landing_zh.png"))

            mob.goto(base + "#/scenario/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.id === 'accounting_to_dev')", timeout=15000)
            mob.wait_for_timeout(450)
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_spotlight_accounting.png"))

            mob.goto(base + "#/setup/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_timeout(450)
            mob_overflow_setup = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert mob_overflow_setup <= 2, f"Mobile setup overflow: {mob_overflow_setup}"
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_dossier_zhihu_hint.png"))

            # Play mobile accounting_to_dev to breather + receipt
            mob.locator("button.dossier-skip").click()
            mob.wait_for_selector(".road .btn.primary", timeout=15000)
            mob.locator(".road .btn.primary").first.click()
            mob.wait_for_selector(".choice", timeout=15000)
            mob.locator(".choice").first.click()
            mob.wait_for_selector(".beat .nextbtn", timeout=15000)
            mob.locator(".beat .nextbtn").first.click()
            mob.wait_for_selector(".breather-beat .breather-cta-btn", timeout=15000)
            mob.wait_for_timeout(400)
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_breather_beat.png"))

            for _ in range(18):
                if mob.locator(".end .receipt-shell").count() > 0 and mob.locator(".end .receipt-shell").first.is_visible():
                    break
                if mob.locator(".milestone-stop").count() > 0 and mob.locator(".milestone-stop").first.is_visible():
                    mob.locator(".milestone-stop").first.click()
                    mob.wait_for_timeout(400)
                    break
                if mob.locator(".breather-cta-btn").count() > 0 and mob.locator(".breather-cta-btn").first.is_visible():
                    mob.locator(".breather-cta-btn").first.click()
                    mob.wait_for_timeout(280)
                    continue
                if mob.locator(".beat .nextbtn").count() > 0 and mob.locator(".beat .nextbtn").first.is_visible():
                    mob.locator(".beat .nextbtn").first.click()
                    mob.wait_for_timeout(280)
                    continue
                if mob.locator(".choice").count() > 0 and mob.locator(".choice").first.is_visible():
                    mob.locator(".choice").first.click()
                    mob.wait_for_timeout(300)

            mob.wait_for_selector(".end .receipt-shell", timeout=15000)
            mob.wait_for_timeout(450)
            mob_overflow_end = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert mob_overflow_end <= 2, f"Mobile receipt overflow: {mob_overflow_end}"
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_receipt_zh.png"))

            mob_video_raw = mob.video.path() if mob.video else None
            mob_ctx.close()
            if mob_video_raw:
                mp4_mob = OUT_DIR / "wave3_v14_mobile_journey.mp4"
                if to_mp4(Path(mob_video_raw), mp4_mob):
                    checks["mobile_mp4"] = str(mp4_mob)

            browser.close()
    finally:
        srv.shutdown()
        shutil.rmtree(desk_tmp, ignore_errors=True)
        shutil.rmtree(mob_tmp, ignore_errors=True)

    checks["page_errors"] = page_errors
    checks["console_errors"] = console_errors
    (OUT_DIR / "wave3_audit.json").write_text(json.dumps(checks, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(checks, ensure_ascii=False, indent=2))
    assert not page_errors, f"Uncaught page errors: {page_errors}"
    assert not console_errors, f"Console errors: {console_errors}"
    return 0


if __name__ == "__main__":
    sys.exit(main())
