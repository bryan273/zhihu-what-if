"""Screenshots of the live site for the submission PDF (Chinese, desktop)."""
from playwright.sync_api import sync_playwright

BASE = "https://getunfoldia.com/whatif/index.html"
OUT = "C:/w/zhihu-what-if/docs/submission"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_context(viewport={"width": 1280, "height": 800}, locale="zh-CN").new_page()
    pg.on("dialog", lambda d: d.accept())
    pg.goto(BASE + "#/")
    pg.wait_for_selector(".hot-card", timeout=60000)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=f"{OUT}/home.png")
    pg.goto(BASE + "#/voices/masters")
    pg.wait_for_selector(".zh-card .zh-src", timeout=60000)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/voices.png")
    pg.evaluate("document.querySelector('.angles-h').scrollIntoView(); window.scrollBy(0,-90)")
    pg.locator(".vwrap .voice").nth(1).click()
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/cards.png")
    pg.goto(BASE + "#/roads/masters")
    pg.wait_for_selector(".road .btn.primary")
    pg.locator(".road .btn.primary").first.click()
    pg.wait_for_selector(".choice", timeout=60000)
    for i in range(10):
        if pg.locator(".end").count():
            break
        pg.wait_for_timeout(1200)
        pg.locator(".choice").first.click()
        pg.wait_for_selector(".beat")
        if i == 0:
            pg.wait_for_timeout(3500)
            pg.screenshot(path=f"{OUT}/beat.png")
        pg.click(".nextbtn")
        pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)
    pg.wait_for_selector(".end", timeout=60000)
    pg.click(".zhida button")
    pg.wait_for_function(f"['ok','err','limit'].includes({APP}.zdNow().state)", timeout=90000)
    print("zhida", pg.evaluate(f"{APP}.zdNow().state"))
    pg.evaluate("document.querySelector('.zhida').scrollIntoView({block:'center'})")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/end.png")
    b.close()
