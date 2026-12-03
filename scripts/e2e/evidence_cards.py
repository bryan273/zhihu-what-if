"""Evidence cards on the three stories: sources, links, flip, overflow, errors. usage: cards.py BASE OUT"""
import sys, os
from playwright.sync_api import sync_playwright
BASE, OUT = sys.argv[1:3]
os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for lang, loc, w in [("en", "en-US", 1366), ("zh", "zh-CN", 390), ("vi", "vi-VN", 390)]:
        pg = b.new_context(viewport={"width": w, "height": 840}, locale=loc).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: errs.append(m.text[:160]) if m.type == "error" else None)
        for cid in ["career", "startup", "masters"]:
            pg.goto(BASE + "#/voices/" + cid); pg.wait_for_selector(".vwrap .vsrc", timeout=30000); pg.wait_for_timeout(5000)
            hrefs = pg.eval_on_selector_all(".vsrc", "a=>a.map(x=>x.href)")
            bad = [h for h in hrefs if "zhihu.com/" not in h]
            pg.locator(".vwrap .voice").first.click(); pg.wait_for_timeout(700)
            sw = pg.evaluate("document.documentElement.scrollWidth")
            txt = pg.inner_text("body")
            ill = [k for k in ["Illustrative", "示意", "Minh họa", "prov_", "illustrative"] if k in txt]
            print(lang, cid, "cards", len(hrefs), "live", pg.locator(".zh-card .zh-src").count(), "bad", len(bad), "overflow", sw > w + 1, "leftover", ill)
            pg.screenshot(path=f"{OUT}/{lang}_{cid}.png", full_page=True)
        pg.goto(BASE + "#/"); pg.wait_for_timeout(2500); pg.screenshot(path=f"{OUT}/{lang}_home.png", full_page=True)
        print(lang, "errors", errs[:4])
    b.close()
