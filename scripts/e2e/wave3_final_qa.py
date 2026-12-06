"""
WHAT IF v15 Wave 3 Final Verification & Submission Asset Generator
Verifies Desktop (1440x900 & 1366x768), Tablet (768x1024), and Mobile (390x844):
  1. Multicolor Ombre Identity (#7C83D8 -> #A58BC4 -> #D9A6B8 -> #E8A78F -> #E8C69B, grounded #5B5EA6/#494C8E/#7D5472,
     #1772F6 strictly on Zhihu badge dot, zero forbidden legacy hexes, zero U+2014)
  2. All 6 Featured Spotlights visible on Home across en, zh, vi (`accounting_to_dev`, `ex_return`, `masters`,
     `inlaw_boundary`, `buy_rent`, `aging_parents`), zero demoted billionaire parodies in spotlight grid
  3. Adaptive setup questions: `ex_return` & `inlaw_boundary` hide runway/debt/contract/dependents chips
  4. 3D Diorama ResizeObserver (`#hero3d canvas`) + `#play3d` non-occlusion framing above `.game-dock` on 1440x900, 1366x768, 390x844
  5. Zhihu OAuth callback + persistent Admin dashboard (`wi_adm_tok` in localStorage & sessionStorage),
     `wi_pending_own_q` deferred resume, 4-stage `.ai-prog` progress bar, and L1 Zhihu citation relevance/author checks
  6. Editorial `.foot` + `.studio-foot` visibility + fresh v15 Chinese `docs/submission/{home,voices,cards,beat,end}.png` + `.mp4` videos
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

SPOTLIGHT_IDS = [
    "accounting_to_dev",
    "ex_return",
    "masters",
    "inlaw_boundary",
    "buy_rent",
    "aging_parents",
]
DEMOTED_IDS = {"jaycent_elyssa", "sam_board_coup", "elan_split_bet"}
FORBIDDEN_RGB_TRIPLES = {
    (23, 114, 246),   # #1772F6 (Zhihu badge only, never general buttons/headers)
    (37, 99, 235),    # #2563EB
    (59, 130, 246),   # #3B82F6
    (29, 78, 216),    # #1D4ED8
    (124, 58, 237),   # #7C3AED
    (139, 92, 246),   # #8B5CF6
    (13, 11, 33),     # #0D0B21
    (21, 18, 54),     # #151236
    (232, 89, 44),    # #E8592C (v14 orange replaced by v15 ombre)
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        pass


def parse_rgb(s: str) -> tuple[int, int, int] | None:
    m = re.search(r"rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)", str(s or ""))
    if not m:
        return None
    return int(m.group(1)), int(m.group(2)), int(m.group(3))


def is_forbidden_legacy_rgb(rgb: tuple[int, int, int] | None) -> bool:
    if not rgb:
        return False
    return rgb in FORBIDDEN_RGB_TRIPLES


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


def check_home_spotlights(pg, lang: str) -> dict:
    pg.select_option("#lang", lang)
    wait_ready(pg)
    pg.wait_for_timeout(450)
    res = pg.evaluate(f"""() => {{
        const a = {APP};
        const lead = document.querySelector('.ed-feat-lead');
        const minis = Array.from(document.querySelectorAll('.ed-feat-mini'));
        const links = Array.from(document.querySelectorAll('.ed-feat-grid a[href]')).map(el => el.getAttribute('href') || '');
        return {{
            featuredIds: a.featuredItems().map(x => x.id),
            leadVisible: Boolean(lead && lead.offsetParent !== null),
            miniVisibleCount: minis.filter(el => el.offsetParent !== null).length,
            links,
            hasEmDash: document.body.innerText.includes('\\u2014'),
        }};
    }}""")
    assert res["featuredIds"] == SPOTLIGHT_IDS, f"[{lang}] featuredIds mismatch: {res['featuredIds']}"
    assert res["leadVisible"] is True, f"[{lang}] lead spotlight card not visible"
    assert res["miniVisibleCount"] == 5, f"[{lang}] expected 5 mini spotlight cards, got {res['miniVisibleCount']}"
    for href in res["links"]:
        for bad_id in DEMOTED_IDS:
            assert bad_id not in href, f"[{lang}] demoted scenario {bad_id} appeared in spotlight grid: {href}"
    assert res["hasEmDash"] is False, f"[{lang}] forbidden em dash found in rendered DOM text"
    return res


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
            # 1. DESKTOP (1440x900 primary + 1366x768 + 768x1024)
            # -----------------------------------------------------------------
            desk_ctx = browser.new_context(
                viewport={"width": 1440, "height": 900},
                locale="en-US",
                record_video_dir=str(desk_tmp),
                record_video_size={"width": 1440, "height": 900},
            )
            pg = desk_ctx.new_page()
            pg.on("pageerror", lambda e: page_errors.append(f"desktop:{e}"))
            pg.on("console", lambda m: console_errors.append(f"desktop:{m.text}") if m.type == "error" else None)

            def mock_api(route):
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
                            "oauth_token_session": "zos1.wave3.v15.verified",
                            "expires_in": 7200,
                            "profile": {
                                "name": "Bryan 郑明恩",
                                "avatar_url": "",
                                "headline": "WHAT IF Studio Lead",
                                "url": "https://www.zhihu.com",
                                "uid": "bryan_zh_uid",
                            },
                            "profile_ok": True,
                            "is_admin": True,
                            "admin_token": "adm_w3_v15_token",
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
                elif "/admin" in url and "/admin/login" not in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "ok": True,
                            "days": 7,
                            "totals": {"calls": 18, "cost_usd": 0.142, "errors": 0},
                            "users": [],
                            "zhihu_users": [
                                {"uid": "bryan_zh_uid", "name": "Bryan 郑明恩", "is_admin": True, "last_login": "2026-12-06T08:00:00Z"}
                            ],
                            "zhihu_users_count": 1,
                            "contributions": [],
                        }),
                    )
                elif "/intake" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "reframedTitle": "Relocate for partner vs career track",
                            "category": "love_relationships",
                            "contextNote": "High-stakes cross-city commitment tradeoff.",
                            "hiddenTensions": ["Career momentum vs daily presence", "Asymmetric relocation risk"],
                            "coreTradeoffMatrix": [
                                {"pathLabel": "Move Now", "upside": "Shared daily life", "sacrifice": "Local network", "hiddenCost": "Silent resentment if job stalls"}
                            ],
                            "indicators": [
                                {"id": "trust", "label": "Trust", "icon": "heart", "hint": "Mutual reliability"},
                                {"id": "growth", "label": "Growth", "icon": "trending", "hint": "Career trajectory"},
                                {"id": "autonomy", "label": "Autonomy", "icon": "door", "hint": "Personal agency"},
                                {"id": "energy", "label": "Energy", "icon": "clock", "hint": "Emotional bandwidth"},
                            ],
                            "profile": [],
                        }),
                    )
                elif "/sources" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "items": [
                                {
                                    "id": "zh_rel_1",
                                    "title": "为了伴侣跨城值得吗？过来人的三年复盘",
                                    "title_local": "Three-year review of relocating for a partner",
                                    "excerpt": "Before moving, align on career fallback and timeline boundaries.",
                                    "url": "https://www.zhihu.com/question/555001/answer/888001",
                                    "author": "林晚舟",
                                    "votes": 420,
                                    "provenanceLevel": 1,
                                    "relevance_score": 0.91,
                                    "type": "experience",
                                    "claim": "Relocation works best when both sides set a 12-month review checkpoint.",
                                    "context": "Cross-city couples in tier-1/tier-2 hubs",
                                    "limit": "Sample skewed toward dual-income white-collar respondents",
                                }
                            ],
                            "multiCaseSynthesis": {
                                "commonPatterns": [{"text": "Explicit 12-month checkpoints reduce asymmetric resentment", "level": 2}],
                                "differingCircumstances": [],
                                "turningPoints": [],
                                "unexpectedConsequences": [],
                                "competingInterpretations": [],
                                "missingInformation": [],
                            },
                            "queries": ["跨城 伴侣 放弃工作"],
                        }),
                    )
                elif "/roads" in url:
                    ndjson = "\n".join([
                        json.dumps({"t": "meta", "title": "Relocate for partner vs career track", "category": "love_relationships"}),
                        json.dumps({"t": "road", "title": "Move with 12-month job safety net", "summary": "Secure remote or local offer first.", "best": "Shared daily rhythm", "cost": "Job search delay", "assume": "Employer supports hybrid transition", "prologue": "You set a clear timeline before packing.", "zone": "home_desk", "mood": "dusk", "actorMode": "duo_close", "prop": "compass"}),
                        json.dumps({"t": "road", "title": "Long-distance 6-month trial", "summary": "Keep current role while testing frequency.", "best": "Career continuity", "cost": "Travel fatigue", "assume": "Both sustain monthly visits", "prologue": "High-speed rail tickets become routine.", "zone": "transit_bridge", "mood": "dusk", "actorMode": "solo", "prop": "compass"}),
                        json.dumps({"t": "road", "title": "Decline relocation & stay rooted", "summary": "Prioritize established career base.", "best": "Stability", "cost": "Relationship strain", "assume": "Partner may not relocate either", "prologue": "A difficult evening call settles the choice.", "zone": "home_desk", "mood": "dusk", "actorMode": "duo_tension", "prop": "heart_whole"}),
                        json.dumps({"t": "model", "causalMap": {"nodes": [], "edges": []}, "counterfactuals": [], "multiCaseSynthesis": {}}),
                    ]) + "\n"
                    route.fulfill(status=200, content_type="text/plain; charset=utf-8", body=ndjson)
                elif "/health" in url:
                    route.fulfill(
                        status=200,
                        content_type="application/json",
                        body=json.dumps({
                            "ok": True,
                            "v": 15,
                            "llm": True,
                            "zhihu": True,
                            "zhihu_oauth": True,
                        }),
                    )
                else:
                    route.fulfill(status=200, content_type="application/json", body=json.dumps({"ok": True, "v": 15, "llm": True, "zhihu": True, "zhihu_oauth": True, "items": []}))

            pg.route("**/whatif-ai/**", mock_api)

            # A. Desktop Landing (1440x900) - Ombre Identity, 6 Spotlights, Editorial Footer, 3D ResizeObserver
            pg.goto(base, wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_timeout(650)

            landing_audit = pg.evaluate(f"""() => {{
                const rootCs = getComputedStyle(document.documentElement);
                const iconImg = document.querySelector('.logo-mark img.wi-brand-icon');
                const signinBtn = document.querySelector('.zh-oauth-nav-btn');
                const zhDot = document.querySelector('.zh-badge-dot');
                const foot = document.querySelector('.foot');
                const footCredit = document.querySelector('.studio-foot');
                const startBtn = document.querySelector('.title-start');
                const heroCanvas = document.querySelector('#hero3d canvas');
                const overflow = document.documentElement.scrollWidth - window.innerWidth;
                return {{
                    iconLoaded: Boolean(iconImg && iconImg.complete && iconImg.naturalWidth > 0),
                    signinText: signinBtn ? signinBtn.innerText.trim() : '',
                    zhDotBg: zhDot ? getComputedStyle(zhDot).backgroundColor : '',
                    footVisible: Boolean(foot && foot.offsetParent !== null),
                    footText: footCredit ? footCredit.innerText.trim() : '',
                    ombreVar: rootCs.getPropertyValue('--ombre-signature').trim(),
                    blueVar: rootCs.getPropertyValue('--blue').trim(),
                    blueHoverVar: rootCs.getPropertyValue('--blue-hover').trim(),
                    startBtnBg: startBtn ? getComputedStyle(startBtn).backgroundColor : '',
                    hasHeroCanvas: Boolean(heroCanvas),
                    heroCanvasW: heroCanvas ? heroCanvas.getBoundingClientRect().width : 0,
                    heroCanvasH: heroCanvas ? heroCanvas.getBoundingClientRect().height : 0,
                    overflow,
                    robotsNoindex: Boolean(document.querySelector('meta[name="robots"][content="noindex"]')),
                }};
            }}""")
            checks["desktop_landing_1440"] = landing_audit
            assert landing_audit["iconLoaded"], f"Navbar icon failed to load: {landing_audit}"
            assert "Sign in with Zhihu" in landing_audit["signinText"], f"Unexpected signin text: {landing_audit}"
            assert landing_audit["footVisible"] is True, "Editorial footer .foot is not visible"
            assert "Powered by Unfoldia Studio · Zhihu" in landing_audit["footText"], f"Missing Unfoldia+Zhihu footer: {landing_audit}"
            assert "#7c83d8" in landing_audit["ombreVar"].lower() and "#e8c69b" in landing_audit["ombreVar"].lower(), (
                f"Missing 5-stop --ombre-signature: {landing_audit['ombreVar']}"
            )
            assert parse_rgb(landing_audit["zhDotBg"]) == (23, 114, 246), f"Zhihu dot lost #1772F6: {landing_audit['zhDotBg']}"
            assert not is_forbidden_legacy_rgb(parse_rgb(landing_audit["startBtnBg"])), (
                f"Primary hero CTA uses forbidden legacy RGB: {landing_audit['startBtnBg']}"
            )
            assert landing_audit["overflow"] <= 2, f"1440x900 landing overflow: {landing_audit['overflow']}"
            assert landing_audit["robotsNoindex"] is True

            # Verify 6 featured spotlights in EN, ZH, VI
            checks["spotlights_en"] = check_home_spotlights(pg, "en")
            checks["spotlights_vi"] = check_home_spotlights(pg, "vi")
            checks["spotlights_zh"] = check_home_spotlights(pg, "zh")

            # Capture official Chinese submission home.png at 1440x900
            pg.screenshot(path=str(SUB_DIR / "home.png"))
            pg.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            pg.wait_for_timeout(350)
            pg.screenshot(path=str(OUT_DIR / "wave3_desktop_footer_1440.png"))
            pg.evaluate("window.scrollTo(0, 0)")
            pg.wait_for_timeout(250)

            # Verify 1366x768 layout + ResizeObserver hero canvas adaptation
            pg.set_viewport_size({"width": 1366, "height": 768})
            pg.wait_for_timeout(350)
            resize_1366 = pg.evaluate("""() => {
                const c = document.querySelector('#hero3d canvas');
                return {
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                    w: c ? c.getBoundingClientRect().width : 0,
                    h: c ? c.getBoundingClientRect().height : 0,
                };
            }""")
            checks["desktop_1366"] = resize_1366
            assert resize_1366["overflow"] <= 2, f"1366x768 landing overflow: {resize_1366['overflow']}"
            if landing_audit["hasHeroCanvas"] and landing_audit["heroCanvasW"] > 0:
                assert resize_1366["w"] <= 1366 and resize_1366["h"] > 100

            # Restore 1440x900 for submission shots
            pg.set_viewport_size({"width": 1440, "height": 900})
            pg.wait_for_timeout(250)

            # B. Adaptive Setup Domain Purity Check (`ex_return` & `inlaw_boundary`)
            pg.select_option("#lang", "en")
            wait_ready(pg)
            for rel_cid in ("ex_return", "inlaw_boundary"):
                pg.goto(base + f"#/setup/{rel_cid}", wait_until="domcontentloaded")
                wait_ready(pg)
                pg.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.id === '{rel_cid}')", timeout=15000)
                pg.wait_for_timeout(350)
                rel_audit = pg.evaluate(f"""() => {{
                    const a = {APP};
                    const cfg = a.setupConfigFor(a.kase);
                    const txt = document.body.innerText;
                    return {{
                        showRunway: cfg.showRunway,
                        showObligations: cfg.showObligations,
                        showNetwork: cfg.showNetwork,
                        hasDebtText: /debt\\s*\\/\\s*mortgage|fixed loans/i.test(txt),
                        hasContractText: /non-compete|contract lock/i.test(txt),
                        hasDependentsText: /supporting dependents/i.test(txt),
                    }};
                }}""")
                checks[f"adaptive_{rel_cid}"] = rel_audit
                assert rel_audit["showRunway"] is False, f"{rel_cid} showed runway: {rel_audit}"
                assert rel_audit["showObligations"] is False, f"{rel_cid} showed corporate obligations: {rel_audit}"
                assert rel_audit["hasDebtText"] is False, f"{rel_cid} leaked debt/mortgage prompt: {rel_audit}"
                assert rel_audit["hasContractText"] is False, f"{rel_cid} leaked contract lock prompt: {rel_audit}"
                assert rel_audit["hasDependentsText"] is False, f"{rel_cid} leaked dependents prompt: {rel_audit}"

            # C. Spotlight #1 `accounting_to_dev` Scenario Detail (`voices.png` in ZH)
            pg.select_option("#lang", "zh")
            wait_ready(pg)
            pg.goto(base + "#/scenario/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.id === 'accounting_to_dev')", timeout=15000)
            pg.wait_for_timeout(500)
            pg.screenshot(path=str(SUB_DIR / "voices.png"))

            # D. OAuth Admin Exchange + Dual Storage Persistence + Admin View + `cards.png`
            pg.goto(base + "?authorization_code=w3_demo_code&state=w3_state#/setup/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.zhAuth && {APP}.zhAuth.signedIn === true)", timeout=15000)
            pg.wait_for_timeout(350)

            pg.locator("button.zh-sync-btn").first.click()
            pg.wait_for_function(f"({APP}.setup.draft.zhihuTopics || []).length >= 3", timeout=15000)
            pg.wait_for_timeout(450)
            pg.screenshot(path=str(SUB_DIR / "cards.png"))

            oauth_audit = pg.evaluate(f"""() => ({{
                cleanSearch: window.location.search,
                signedIn: {APP}.zhAuth.signedIn,
                isAdmin: {APP}.zhAuth.isAdmin,
                admTokLocal: localStorage.getItem('wi_adm_tok'),
                admTokSess: sessionStorage.getItem('wi_adm_tok'),
                zhOauthLocal: Boolean(localStorage.getItem('wi_zh_oauth')),
                zhOauthSess: Boolean(sessionStorage.getItem('wi_zh_oauth')),
                syncedTopics: ({APP}.setup.draft.zhihuTopics || []).slice(),
            }})""")
            checks["oauth_admin_and_sync"] = oauth_audit
            assert "authorization_code" not in oauth_audit["cleanSearch"] and "state=" not in oauth_audit["cleanSearch"]
            assert oauth_audit["signedIn"] is True and oauth_audit["isAdmin"] is True
            assert oauth_audit["admTokLocal"] == "adm_w3_v15_token" and oauth_audit["admTokSess"] == "adm_w3_v15_token"
            assert oauth_audit["zhOauthLocal"] is True and oauth_audit["zhOauthSess"] is True
            assert len(oauth_audit["syncedTopics"]) == 4

            # Verify Admin dashboard shows Zhihu OAuth user
            pg.locator(".zh-admin-btn").click()
            pg.wait_for_function(f"{APP}.route.name === 'admin'", timeout=10000)
            pg.wait_for_timeout(400)
            adm_audit = pg.evaluate("""() => ({
                hasZhUsersPanel: Boolean(document.querySelector('.adm-zh-users')),
                txt: document.body.innerText,
            })""")
            checks["admin_zh_users"] = {"hasZhUsersPanel": adm_audit["hasZhUsersPanel"], "hasBryan": "Bryan" in adm_audit["txt"]}
            assert adm_audit["hasZhUsersPanel"] is True and "Bryan" in adm_audit["txt"]

            # E. Verify `wi_pending_own_q` resume + 4-stage `.ai-prog` + L1 Citation Relevance
            pg.evaluate("""() => {
                sessionStorage.setItem('wi_pending_own_q', JSON.stringify({
                    question: 'Should I relocate to another city for my partner?',
                    category: 'love_relationships',
                    mode: 'own',
                    ts: Date.now(),
                }));
            }""")
            pg.goto(base + "?authorization_code=w3_resume_code&state=w3_state#/own", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_function(f"Boolean({APP}.hasCase && {APP}.kase.custom && ({APP}.kase.paths || []).length === 3)", timeout=20000)
            pg.wait_for_timeout(350)
            own_resume_audit = pg.evaluate(f"""() => {{
                const a = {APP};
                const srcs = (a.src && a.src().items) || [];
                return {{
                    route: a.route.name,
                    title: a.kase.title,
                    pathCount: (a.kase.paths || []).length,
                    srcCount: srcs.length,
                    srcUrlsValid: srcs.every(x => /^https:\\/\\/([a-z0-9-]+\\.)*zhihu\\.com\\//.test(x.url || '')),
                    srcAuthorsPresent: srcs.every(x => Boolean(x.author)),
                    pendingCleared: !sessionStorage.getItem('wi_pending_own_q'),
                }};
            }}""")
            checks["own_pending_resume"] = own_resume_audit
            assert own_resume_audit["pathCount"] == 3
            assert own_resume_audit["srcCount"] >= 1 and own_resume_audit["srcUrlsValid"] and own_resume_audit["srcAuthorsPresent"]
            assert own_resume_audit["pendingCleared"] is True

            # Verify 4-stage .ai-prog DOM renders cleanly on #/own
            pg.goto(base + "#/own", wait_until="domcontentloaded")
            wait_ready(pg)
            prog_dom_audit = pg.evaluate(f"""() => {{
                const a = {APP};
                a.own.busy = true;
                if (typeof a.setProgStage === 'function') a.setProgStage(2, 45, 'Zhihu Lived-Experience Search');
                return new Promise(resolve => setTimeout(() => {{
                    const box = document.querySelector('.ai-prog');
                    const stage = document.querySelector('.ai-prog-stage');
                    const timer = document.querySelector('.ai-prog-timer');
                    const fill = document.querySelector('.ai-prog-fill');
                    const res = {{
                        hasBox: Boolean(box),
                        stageText: stage ? stage.innerText.trim() : '',
                        timerText: timer ? timer.innerText.trim() : '',
                        fillWidth: fill ? fill.style.width : '',
                    }};
                    a.own.busy = false;
                    resolve(res);
                }}, 120));
            }}""")
            checks["ai_prog_dom"] = prog_dom_audit
            assert prog_dom_audit["hasBox"] is True and prog_dom_audit["stageText"] and prog_dom_audit["timerText"]

            # F. Play `accounting_to_dev` in ZH -> 3D framing above `.game-dock`, Breather (`beat.png`), Receipt (`end.png`)
            pg.select_option("#lang", "zh")
            wait_ready(pg)
            pg.goto(base + "#/roads/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(pg)
            pg.wait_for_selector(".road .btn.primary", timeout=15000)
            road_count = pg.locator(".roads .road").count()
            checks["accounting_roads_count"] = road_count
            assert road_count == 4, f"Expected 4 roads on accounting_to_dev, got {road_count}"
            pg.locator(".road .btn.primary").nth(2).click()  # Path C
            pg.wait_for_selector(".choice", timeout=15000)
            pg.wait_for_timeout(450)

            play_1440 = pg.evaluate("""() => {
                const stage = document.querySelector('#play3d');
                const dock = document.querySelector('.game-dock');
                const sRect = stage ? stage.getBoundingClientRect() : null;
                const dRect = dock ? dock.getBoundingClientRect() : null;
                return {
                    hasStage: Boolean(sRect && sRect.width > 0 && sRect.height > 0),
                    hasDock: Boolean(dRect && dRect.width > 0 && dRect.height > 0),
                    dockLeftClearance: (sRect && dRect) ? (dRect.left - sRect.left) : 0,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            }""")
            checks["play_framing_1440"] = play_1440
            assert play_1440["hasStage"] and play_1440["hasDock"]
            assert play_1440["dockLeftClearance"] >= 300, f"Play 3D scene occluded horizontally on 1440x900: {play_1440}"
            assert play_1440["overflow"] <= 2

            # Verify #/play .game-dock non-occlusion at 1366x768 as well
            pg.set_viewport_size({"width": 1366, "height": 768})
            pg.wait_for_timeout(300)
            play_1366 = pg.evaluate("""() => {
                const stage = document.querySelector('#play3d');
                const dock = document.querySelector('.game-dock');
                const sRect = stage ? stage.getBoundingClientRect() : null;
                const dRect = dock ? dock.getBoundingClientRect() : null;
                return {
                    hasStage: Boolean(sRect && sRect.width > 0 && sRect.height > 0),
                    hasDock: Boolean(dRect && dRect.width > 0 && dRect.height > 0),
                    dockLeftClearance: (sRect && dRect) ? (dRect.left - sRect.left) : 0,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            }""")
            checks["play_framing_1366"] = play_1366
            assert play_1366["hasStage"] and play_1366["hasDock"]
            assert play_1366["dockLeftClearance"] >= 260, f"Play 3D scene occluded horizontally on 1366x768: {play_1366}"
            assert play_1366["overflow"] <= 2
            pg.set_viewport_size({"width": 1440, "height": 900})
            pg.wait_for_timeout(250)

            # Step 1 -> Beat -> Breather (`beat.png`)
            pg.locator(".choice").first.click()
            pg.wait_for_selector(".beat .nextbtn", timeout=15000)
            pg.wait_for_timeout(300)
            pg.locator(".beat .nextbtn").first.click()
            pg.wait_for_selector(".breather-beat .breather-cta-btn", timeout=15000)
            pg.wait_for_timeout(450)

            breather_audit = pg.evaluate("""() => {
                const cta = document.querySelector('.breather-cta-btn');
                const pill = document.querySelector('.journey li.j-now button');
                const stepBadge = document.querySelector('.breather-beat .gd-step-badge');
                return {
                    ctaBg: cta ? getComputedStyle(cta).backgroundColor : '',
                    pillBg: pill ? getComputedStyle(pill).backgroundColor : '',
                    stepBadgeColor: stepBadge ? getComputedStyle(stepBadge).color : '',
                    stepBadgeBg: stepBadge ? getComputedStyle(stepBadge).backgroundColor : '',
                };
            }""")
            checks["desktop_breather"] = breather_audit
            for key in ("ctaBg", "pillBg", "stepBadgeColor", "stepBadgeBg"):
                assert not is_forbidden_legacy_rgb(parse_rgb(breather_audit[key])), (
                    f"Breather {key} uses forbidden legacy color: {breather_audit[key]}"
                )
            pg.screenshot(path=str(SUB_DIR / "beat.png"))

            # Advance to Receipt (`end.png`)
            for _ in range(18):
                if pg.locator(".end .receipt-shell").count() > 0 and pg.locator(".end .receipt-shell").first.is_visible():
                    break
                if pg.locator(".milestone-stop").count() > 0 and pg.locator(".milestone-stop").first.is_visible():
                    pg.locator(".milestone-stop").first.click()
                    pg.wait_for_timeout(400)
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

            receipt_audit = pg.evaluate("""() => {
                const kicker = document.querySelector('.fc-head .kicker');
                const badge = document.querySelector('.fc-head .fc-badge');
                const perf = document.querySelector('.receipt-perf');
                const credit = document.querySelector('.rc-studio-credit');
                return {
                    kickerColor: kicker ? getComputedStyle(kicker).color : '',
                    badgeColor: badge ? getComputedStyle(badge).color : '',
                    badgeBg: badge ? getComputedStyle(badge).backgroundColor : '',
                    perfBgImage: perf ? getComputedStyle(perf).backgroundImage : '',
                    creditText: credit ? credit.innerText.trim() : '',
                };
            }""")
            checks["desktop_receipt"] = receipt_audit
            for key in ("kickerColor", "badgeColor", "badgeBg"):
                assert not is_forbidden_legacy_rgb(parse_rgb(receipt_audit[key])), (
                    f"Receipt {key} uses forbidden legacy color: {receipt_audit[key]}"
                )
            assert "23, 114, 246" not in receipt_audit["perfBgImage"], f"Receipt stripe still uses legacy Zhihu blue: {receipt_audit['perfBgImage']}"
            assert "Unfoldia Studio" in receipt_audit["creditText"]
            pg.screenshot(path=str(SUB_DIR / "end.png"))

            # Sign out clears both storages
            pg.locator(".zh-signout-btn").click()
            pg.wait_for_function(f"{APP}.zhAuth.signedIn === false", timeout=5000)
            signout_storage = pg.evaluate("""() => ({
                admLocal: localStorage.getItem('wi_adm_tok'),
                admSess: sessionStorage.getItem('wi_adm_tok'),
                zhLocal: localStorage.getItem('wi_zh_oauth'),
                zhSess: sessionStorage.getItem('wi_zh_oauth'),
            })""")
            assert all(v is None for v in signout_storage.values()), f"Sign out left stale storage: {signout_storage}"

            # Tablet (768x1024) overflow sanity check
            pg.set_viewport_size({"width": 768, "height": 1024})
            pg.wait_for_timeout(300)
            tab_overflow = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            checks["tablet_overflow"] = tab_overflow
            assert tab_overflow <= 2, f"Tablet overflow: {tab_overflow}"

            desk_video_raw = pg.video.path() if pg.video else None
            desk_ctx.close()
            if desk_video_raw:
                mp4_desk = OUT_DIR / "wave3_v15_desktop_journey.mp4"
                if to_mp4(Path(desk_video_raw), mp4_desk):
                    checks["desktop_mp4"] = str(mp4_desk)

            # -----------------------------------------------------------------
            # 2. MOBILE (390x844) - Responsive & 3D Framing Verification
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
            mob.route("**/whatif-ai/**", mock_api)

            mob.goto(base, wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_timeout(500)
            mob_overflow_home = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert mob_overflow_home <= 2, f"Mobile home overflow: {mob_overflow_home}"
            mob.screenshot(path=str(OUT_DIR / "wave3_mobile_landing_zh.png"))

            mob.goto(base + "#/setup/ex_return", wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_timeout(400)
            mob_overflow_setup = mob.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            assert mob_overflow_setup <= 2, f"Mobile setup overflow: {mob_overflow_setup}"

            mob.goto(base + "#/roads/accounting_to_dev", wait_until="domcontentloaded")
            wait_ready(mob)
            mob.wait_for_selector(".road .btn.primary", timeout=15000)
            mob.locator(".road .btn.primary").first.click()
            mob.wait_for_selector(".choice", timeout=15000)
            mob.wait_for_timeout(450)

            mob_play = mob.evaluate("""() => {
                const stage = document.querySelector('#play3d');
                const dock = document.querySelector('.game-dock');
                const sRect = stage ? stage.getBoundingClientRect() : null;
                const dRect = dock ? dock.getBoundingClientRect() : null;
                return {
                    hasStage: Boolean(sRect && sRect.height > 0),
                    hasDock: Boolean(dRect && dRect.height > 0),
                    topHeadroom: (sRect && dRect) ? (dRect.top - sRect.top) : 0,
                    overflow: document.documentElement.scrollWidth - window.innerWidth,
                };
            }""")
            checks["mobile_play_390"] = mob_play
            assert mob_play["hasStage"] and mob_play["hasDock"]
            assert mob_play["topHeadroom"] >= 110, f"Mobile 3D stage occluded by .game-dock: {mob_play}"
            assert mob_play["overflow"] <= 2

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
                mp4_mob = OUT_DIR / "wave3_v15_mobile_journey.mp4"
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
