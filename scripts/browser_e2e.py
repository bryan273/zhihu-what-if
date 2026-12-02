"""Browser end-to-end test (Playwright + installed Edge). Usage: python scripts/browser_e2e.py [base_url] [lang]"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5055"
LANG = sys.argv[2] if len(sys.argv) > 2 else "en"
OUT = Path(__file__).resolve().parent.parent / "docs" / "screens" / LANG
OUT.mkdir(parents=True, exist_ok=True)
problems = []

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    ctx = b.new_context(viewport={"width": 1360, "height": 900}, locale={"en": "en-US", "zh": "zh-CN", "vi": "vi-VN"}[LANG])
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: problems.append(f"pageerror: {e}"))
    pg.on("console", lambda m: problems.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("requestfailed", lambda r: problems.append(f"requestfailed: {r.url}"))

    def shot(name):
        pg.wait_for_timeout(1600)
        pg.screenshot(path=str(OUT / f"{name}.png"), full_page=True)

    pg.goto(f"{BASE}/?lang={LANG}")
    pg.wait_for_selector("#q")
    shot("1_decision")
    pg.locator(".chip.ghost").first.click()                      # first example
    pg.locator(".btn", has_text=pg.evaluate("I18N[%r].btn_analyze" % LANG)).click()
    pg.wait_for_selector("#s2 .q", timeout=120000)
    for q in pg.locator("#s2 .q").all():
        chips = q.locator(".chip")
        if chips.count():
            chips.first.click()
        else:
            q.locator("input").fill("Vietnamese master's student in Shenzhen, limited savings" if LANG == "en" else "AI 创新硕士国际生，深圳，积蓄有限")
    shot("2_context")
    pg.locator("#s2 .btn:not(.ghost)").click()
    pg.wait_for_selector("#s3 .persp", timeout=120000)
    shot("3_evidence")
    pg.locator("#s3 .btn:not(.ghost)").click()
    pg.wait_for_selector("#s4 .path", timeout=180000)
    assert pg.locator("#s4 .path").count() == 3, "expected 3 paths"
    shot("4_paths")
    pg.locator("#s4 .path .btn").first.click()
    pg.wait_for_selector("#s5 .choice", timeout=120000)
    shot("5_sim_event1")
    for stage in range(4):
        pg.locator("#s5 .choice").nth(stage % 2).click()
        pg.wait_for_selector("#s5 .because, #s5 .event .btn:not(.ghost)", timeout=120000)
        pg.wait_for_selector("#s5 h2:has-text('%s')" % pg.evaluate("I18N[%r].happens" % LANG), timeout=120000)
        if stage == 0:
            shot("5_sim_consequence1")
        pg.locator("#s5 .event .btn").last.click()               # Continue
        pg.wait_for_timeout(300)
    shot("5_sim_finished")
    pg.locator("#s5 .btn:not(.ghost)").last.click()              # build blueprint
    pg.wait_for_selector("#s6 .cmp", timeout=180000)
    shot("6_blueprint")

    # record this session so the app can offer it as a clearly labelled demo
    import json as _json
    snap = _json.loads(pg.evaluate("localStorage.getItem('whatif_session_v1')"))
    snap.pop("step", None); snap["recorded"] = True
    rec = Path(__file__).resolve().parent.parent / "static" / "recorded"; rec.mkdir(exist_ok=True)
    (rec / f"{LANG}.json").write_text(_json.dumps(snap, ensure_ascii=False), encoding="utf-8")

    # reload keeps the session
    pg.reload()
    pg.wait_for_selector(".banner.info .btn")
    pg.locator(".banner.info .btn").first.click()
    pg.wait_for_selector("#s6 .cmp", timeout=5000)

    # mobile
    pg.set_viewport_size({"width": 390, "height": 844})
    shot("7_mobile_blueprint")
    overflow = pg.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth + 1")
    if overflow:
        problems.append("horizontal page overflow at 390px")
    b.close()

print("screens:", sorted(x.name for x in OUT.iterdir()))
print("problems:", problems or "none")
sys.exit(1 if problems else 0)
