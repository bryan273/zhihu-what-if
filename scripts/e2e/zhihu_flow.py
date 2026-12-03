"""Zhihu features end to end. usage (from repo root): scripts/e2e/zhihu_flow.py BASE OUTDIR LANG WIDTH "question" [AI_URL]"""
import sys, os, time
from playwright.sync_api import sync_playwright
BASE, OUT, LANG, W, Q = sys.argv[1:6]; AI = sys.argv[6] if len(sys.argv) > 6 else ""
os.makedirs(OUT, exist_ok=True)
SEC = [l.split("=", 1)[1].strip() for l in open(".env", encoding="utf-8") if l.startswith("ZHIHU_ACCESS_SECRET=")][-1]
APP = "document.querySelector('[x-data]')._x_dataStack[0]"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": int(W), "height": 800}, locale={"en": "en-US", "zh": "zh-CN", "vi": "vi-VN"}[LANG])
    if AI: ctx.add_init_script(f"window.WHATIF_AI = '{AI}';")
    pg = ctx.new_page(); pg.on("dialog", lambda d: d.accept())
    errs, leaks = [], []
    pg.on("pageerror", lambda e: errs.append("PAGE " + str(e)))
    pg.on("console", lambda m: errs.append("CON " + m.text[:160]) if m.type in ("error",) else None)
    def seen(r):
        if "whatif-ai" in r.url and "/roads" not in r.url:
            try:
                if SEC in r.text(): leaks.append(r.url)
            except Exception: pass
    pg.on("response", seen)
    def shot(n, full=True):
        pg.wait_for_timeout(900); pg.screenshot(path=f"{OUT}/{n}.png", full_page=full)
        sw = pg.evaluate("document.documentElement.scrollWidth")
        if sw > int(W) + 1: errs.append(f"{n}: horizontal overflow {sw}")
    t = time.time(); pg.goto(BASE + "#/"); pg.wait_for_selector(".hot-card", timeout=60000); print(f"hot {pg.locator('.hot-card').count()} in {time.time()-t:.1f}s"); shot("1_home")
    t = time.time(); pg.goto(BASE + "#/voices/career"); pg.wait_for_selector(".zh-card .zh-src", timeout=60000); print(f"career posts {pg.locator('.zh-card .zh-src').count()} in {time.time()-t:.1f}s"); shot("2_career")
    pg.goto(BASE + "#/own"); pg.wait_for_selector("#ownq"); pg.fill("#ownq", Q); t = time.time(); pg.click("form.card .btn.primary.big")
    pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length>=3", timeout=90000); print(f"roads {time.time()-t:.1f}s")
    pg.wait_for_function(f"['ok','empty','err','limit'].includes({APP}.src().state)", timeout=90000)
    st = pg.evaluate(f"{APP}.src().state"); n = pg.evaluate(f"{APP}.src().items.length"); print(f"own posts: {st} {n} at {time.time()-t:.1f}s")
    shot("3_roads")
    cid = pg.evaluate(f"{APP}.route.id"); pg.goto(BASE + "#/voices/" + cid); pg.wait_for_selector(".zh"); shot("4_own_voices")
    pg.goto(BASE + "#/roads/" + cid); pg.wait_for_selector(".road .btn.primary"); pg.locator(".road .btn.primary").first.click(); pg.wait_for_selector(".choice", timeout=60000)
    for i in range(8):
        if pg.locator(".end").count(): break
        if pg.locator(".choice").count():
            pg.wait_for_timeout(2500); pg.locator(".choice").nth(i % 3).click(); pg.wait_for_selector(".beat"); pg.wait_for_timeout(1800)
            if i == 0: shot("5_beat", False); print("post beside beat:", pg.locator(".zh-peek").count())
            pg.click(".nextbtn"); pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)
    pg.wait_for_selector(".end", timeout=60000); t = time.time(); pg.click(".zhida button")
    pg.wait_for_function(f"['ok','err','limit'].includes({APP}.zdNow().state)", timeout=90000); print("zhida", pg.evaluate(f"{APP}.zdNow().state"), f"{time.time()-t:.1f}s")
    shot("6_end")
    print("claims:", pg.evaluate(f"(Object.values({APP}.store.custom).slice(-1)[0].zh||{{items:[]}}).items.map(x=>x.type+': '+x.claim).slice(0,4)"))
    print("secret leaks:", leaks); print("errors:", errs[:8]); b.close()
