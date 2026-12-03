"""v3 smoke: walk every route at 4 widths, collect console errors, save screenshots to docs/screens/v3."""
import sys, os, json
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5055/"
OUT = os.path.join(os.path.dirname(__file__), "..", "docs", "screens", "v3"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 1440, "height": 900})
    pg = ctx.new_page()
    pg.on("console", lambda m: errs.append(("console", m.text)) if m.type == "error" else None)
    pg.on("dialog", lambda d: d.accept())
    pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    pg.goto(BASE); pg.wait_for_selector(".hero h1"); pg.wait_for_timeout(600)
    pg.screenshot(path=f"{OUT}/01_home.png", full_page=True)
    pg.click("text=Explore a decision >> nth=0") if False else pg.goto(BASE + "#/decision/new?case=career")
    pg.wait_for_selector("form.form"); pg.screenshot(path=f"{OUT}/02_setup.png", full_page=True)
    pg.click("form.form button[type=submit]"); pg.wait_for_selector(".persp"); pg.wait_for_timeout(400)
    pg.screenshot(path=f"{OUT}/03_knowledge.png", full_page=True)
    pg.click("text=Choose a path"); pg.wait_for_selector(".pathcard"); pg.screenshot(path=f"{OUT}/04_paths.png", full_page=True)
    pg.click(".pathcard >> nth=0 >> .btn.primary"); pg.wait_for_selector(".choice"); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/05_sim.png", full_page=True)
    def play(pick=0, max_steps=20):
        for _ in range(max_steps):
            if pg.locator(".choice").count() == 0: break
            pg.locator(".choice").nth(min(pick, pg.locator(".choice").count() - 1)).click(); pg.wait_for_timeout(120)
    pg.locator(".choice").nth(1).click(); pg.wait_for_timeout(150)
    pg.click(".stage-actions .btn:has-text('Ask AI')"); pg.click(".askd .chip >> nth=0"); pg.wait_for_selector(".msg.ai"); pg.screenshot(path=f"{OUT}/06_ask.png")
    pg.keyboard.press("Escape")
    play(1)
    pg.wait_for_selector(".ended"); pg.screenshot(path=f"{OUT}/07_end.png", full_page=True)
    # replay from node 1 -> new branch
    run_url = pg.url
    pg.goto(run_url); pg.wait_for_selector(".ended")
    pg.locator(".node.done button").nth(1).click(); pg.wait_for_selector(".choice")
    assert pg.url != run_url, "branch should be a new run"
    play(0); pg.wait_for_selector(".ended")
    pg.goto(BASE + "#/compare/career"); pg.wait_for_selector(".cmpcol"); pg.screenshot(path=f"{OUT}/08_compare.png", full_page=True)
    assert pg.locator(".cmpcol").count() >= 2
    pg.goto(BASE + "#/blueprint/career"); pg.wait_for_selector(".bp-head"); pg.screenshot(path=f"{OUT}/09_blueprint.png", full_page=True)
    # refresh restores run
    pg.goto(run_url); pg.reload(); pg.wait_for_selector(".ended")
    pg.goto(BASE + "#/mine"); pg.wait_for_selector(".row-card")
    # other cases play through randomly, in 3 langs
    for lang in ["zh", "vi", "en"]:
        pg.goto(BASE); pg.select_option("#lang", lang); pg.wait_for_timeout(500)
        for cid in ["startup", "masters"]:
            pg.goto(BASE + f"#/decision/new?case={cid}"); pg.wait_for_selector("form.form")
            pg.click("form.form button[type=submit]"); pg.wait_for_selector(".persp")
            pg.goto(BASE + f"#/paths/{cid}"); pg.wait_for_selector(".pathcard")
            pg.click(".pathcard >> nth=1 >> .btn.primary"); pg.wait_for_selector(".choice"); play(0, 15); pg.wait_for_selector(".ended")
        pg.screenshot(path=f"{OUT}/10_end_{lang}.png")
    # widths
    for w in [360, 768, 1024]:
        pg.set_viewport_size({"width": w, "height": 800}); pg.goto(BASE); pg.wait_for_selector(".hero h1")
        over = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        pg.screenshot(path=f"{OUT}/w{w}_home.png", full_page=True)
        pg.goto(run_url); pg.wait_for_selector(".ended"); over2 = pg.evaluate("document.documentElement.scrollWidth > window.innerWidth + 1")
        pg.screenshot(path=f"{OUT}/w{w}_end.png", full_page=True)
        print("width", w, "overflow", over, over2)
    b.close()
print("errors:", errs or "none")
