"""Your-own-question flow, end to end against the real AI function. usage: own_e2e.py BASE OUTDIR LANG "question" """
import sys, os, time
from playwright.sync_api import sync_playwright
BASE, OUT, LANG, Q = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 1366, "height": 657}, locale={"en": "en-US", "zh": "zh-CN", "vi": "vi-VN"}[LANG])
    pg = ctx.new_page(); pg.on("dialog", lambda d: d.accept())
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGE " + str(e)))
    pg.on("console", lambda m: errs.append("CON " + m.text) if m.type == "error" else None)
    pg.goto(BASE + "#/own"); pg.wait_for_selector("#ownq")
    pg.wait_for_function("document.querySelector('[x-data]') && document.querySelector('[x-data]')._x_dataStack[0].ai.checked", timeout=20000)
    print("ai ok:", pg.evaluate("document.querySelector('[x-data]')._x_dataStack[0].ai.ok"))
    pg.fill("#ownq", Q); t0 = time.time()
    pg.click("form.card .btn.primary.big")
    pg.wait_for_timeout(1500); pg.screenshot(path=f"{OUT}/1_gen.png")
    pg.wait_for_selector(".road:not(.ghost-road)", timeout=60000); t1 = time.time() - t0
    pg.screenshot(path=f"{OUT}/2_roads_first.png")
    pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length>=3", timeout=60000); t2 = time.time() - t0
    pg.wait_for_timeout(2500); pg.screenshot(path=f"{OUT}/3_roads.png")
    s = time.time(); pg.locator(".road .btn.primary").nth(1).click(); pg.wait_for_selector(".choice", timeout=60000); t3 = time.time() - s
    pg.wait_for_timeout(1800); pg.screenshot(path=f"{OUT}/4_moment1.png")
    waits = []
    for i in range(8):
        if pg.locator(".end").count(): break
        if pg.locator(".choice").count():
            pg.wait_for_timeout(5000)   # a player reads for a few seconds
            pg.locator(".choice").nth(i % 3).click(); pg.wait_for_selector(".beat")
            pg.wait_for_timeout(2500); pg.screenshot(path=f"{OUT}/5_beat{i}.png")
            s = time.time(); pg.click(".nextbtn")
            pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)
            waits.append(round(time.time() - s, 1)); pg.wait_for_timeout(1500); pg.screenshot(path=f"{OUT}/6_moment{i+2}.png")
    pg.wait_for_selector(".end", timeout=60000); pg.wait_for_timeout(1200); pg.screenshot(path=f"{OUT}/7_end.png", full_page=True)
    print(f"first road {t1:.1f}s, three roads {t2:.1f}s, start road wait {t3:.1f}s, next waits {waits}")
    print("errors", errs[:6])
    b.close()
