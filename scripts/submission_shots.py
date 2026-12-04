"""Screenshots of the live v5 site for the submission PDF (Chinese, desktop)."""
from playwright.sync_api import sync_playwright

BASE = "https://getunfoldia.com/whatif/index.html"
OUT = "C:/w/zhihu-what-if/docs/submission"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True)
    pg = b.new_context(viewport={"width": 1280, "height": 800}, locale="zh-CN").new_page()
    pg.on("dialog", lambda d: d.accept())

    # 1. Home + Hero + Scenario Library
    pg.goto(BASE + "#/")
    pg.wait_for_selector(".hot-card", timeout=60000)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/home.png")

    # 2. Live Zhihu posts
    pg.goto(BASE + "#/voices/masters")
    pg.wait_for_selector(".zh-card .zh-src", timeout=60000)
    pg.wait_for_timeout(1000)
    pg.screenshot(path=f"{OUT}/voices.png")

    # 3. Verified built-in Zhihu evidence cards
    pg.evaluate("document.querySelector('.voices')?.scrollIntoView({block:'start'}); window.scrollBy(0,-90)")
    pg.wait_for_timeout(800)
    pg.screenshot(path=f"{OUT}/cards.png")

    # 4. Play -> Two-Beat Outcome Resolution + Model Inspector
    pg.goto(BASE + "#/roads/masters")
    pg.wait_for_selector(".road .btn.primary", timeout=30000)
    pg.locator(".road .btn.primary").first.click()
    pg.wait_for_selector(".choice", timeout=60000)
    for i in range(25):
        if pg.locator(".end").count():
            break
        if pg.locator(".choice").count():
            pg.locator(".choice").first.click()
            pg.wait_for_selector(".beat", timeout=30000)
            if i == 0:
                if pg.locator(".model-box summary").count():
                    pg.locator(".model-box summary").click()
                pg.wait_for_timeout(1200)
                pg.screenshot(path=f"{OUT}/beat.png")
            pg.click(".nextbtn")
            pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)

    # 5. Ending + Zhihu Zhida + 4-Mode Replay Hub
    pg.wait_for_selector(".end", timeout=60000)
    pg.click(".zhida button")
    pg.wait_for_function(f"['ok','err','limit'].includes({APP}.zdNow().state)", timeout=90000)
    print("zhida", pg.evaluate(f"{APP}.zdNow().state"))
    pg.evaluate("document.querySelector('.zhida')?.scrollIntoView({block:'center'})")
    pg.wait_for_timeout(1000)
    pg.screenshot(path=f"{OUT}/end.png")
    b.close()
print("Saved 5 live v5 submission screenshots.")
