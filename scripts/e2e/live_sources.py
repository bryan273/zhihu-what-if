from playwright.sync_api import sync_playwright
APP="document.querySelector('[x-data]')._x_dataStack[0]"
with sync_playwright() as p:
    b=p.chromium.launch(channel="msedge")
    for loc in ["en-US","zh-CN","vi-VN"]:
        pg=b.new_context(locale=loc).new_page()
        for c in ["career","startup","masters"]:
            pg.goto("https://getunfoldia.com/whatif/index.html#/voices/"+c); pg.wait_for_selector(".vsrc")
            pg.wait_for_function(f"{APP}.src().state!=='loading'",timeout=60000)
            print(loc,c,pg.evaluate(f"{APP}.src().state"),pg.evaluate(f"{APP}.src().items.length"),pg.evaluate(f"{APP}.src().items.map(i=>i.author).join(' / ')"))
    b.close()
