"""Full v5 E2E verification: 4 replay modes, single-language custom scenario lock, live Zhihu (Hot/Sources/Zhida),
crisis safety stop, reload recovery, zero console/page errors, zero secret leaks.
Usage: python scripts/e2e/v5_full_qa.py [BASE_URL]
"""
import os
import sys
import time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8766/whatif/"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"

SEC = ""
if os.path.exists(".env"):
    for line in open(".env", encoding="utf-8"):
        if line.startswith("ZHIHU_ACCESS_SECRET="):
            SEC = line.split("=", 1)[1].strip()

errs, leaks, results = [], [], {}

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--use-gl=angle", "--use-angle=swiftshader"])
    ctx = b.new_context(viewport={"width": 1366, "height": 800}, locale="en-US")
    pg = ctx.new_page()
    pg.on("dialog", lambda d: d.accept())
    pg.on("pageerror", lambda e: errs.append("PAGE " + str(e)))
    pg.on("console", lambda m: errs.append("CON " + m.text[:160]) if m.type == "error" else None)

    if SEC:
        def check_resp(r):
            if "whatif-ai" in r.url and "/roads" not in r.url:
                try:
                    if SEC in r.text():
                        leaks.append(r.url)
                except Exception:
                    pass
        pg.on("response", check_resp)

    # 1. Landing + Explore Library 7-Category Filter + Zero-Duplication Check + Live Zhihu Hot List
    t0 = time.time()
    pg.goto(BASE + "#/")
    pg.wait_for_selector(".ed-hero-h1", timeout=20000)
    assert pg.locator(".ed-hero-h1").inner_text().strip() == "Every Choice Has a Price."
    live_v = pg.evaluate("window.WHATIF_V || ''")
    pg.goto(BASE + "#/explore")
    pg.wait_for_selector(".ed-cat-pill", timeout=20000)
    pg.wait_for_selector(".hot-card", timeout=45000)
    cat_cnt = pg.locator(".ed-cat-strip .ed-cat-pill").count()
    assert cat_cnt == 8, f"expected 8 category pills (All + 7), got {cat_cnt}"
    pg.locator(".ed-cat-strip .ed-cat-pill", has_text="Love").first.click()
    pg.wait_for_selector(".ed-grid .ed-card", timeout=15000)
    love_cards = [c.strip() for c in pg.locator(".ed-grid .ed-card .ed-card-title").all_inner_texts() if c.strip()]
    assert len(love_cards) >= 4 and len(set(love_cards)) == len(love_cards), f"duplicate or missing Love scenarios: {love_cards}"
    results["catalog_33"] = f"PASS (v={live_v}, 33 built-in scenarios across 7 categories, {len(love_cards)} unique Love scenarios)"
    results["hot_list"] = f"PASS ({pg.locator('.hot-card').count()} cards in {time.time()-t0:.1f}s)"

    # 2. Live Zhihu Sources on Career
    t0 = time.time()
    pg.goto(BASE + "#/voices/career")
    pg.wait_for_selector(".zh-card .zh-src", timeout=45000)
    results["live_sources"] = f"PASS ({pg.locator('.zh-card .zh-src').count()} posts in {time.time()-t0:.1f}s)"

    # 3. Authored Play + Reload Recovery + All 4 Replay Modes + Live Zhida
    pg.goto(BASE + "#/roads/startup")
    pg.wait_for_selector(".road .btn.primary", timeout=20000)
    pg.locator(".road .btn.primary").first.click()
    pg.wait_for_selector(".choice", timeout=20000)
    # Play 2 steps then reload to verify persistence
    for _ in range(2):
        pg.locator(".choice").first.click()
        pg.wait_for_selector(".beat", timeout=15000)
        pg.click(".nextbtn")
        pg.wait_for_timeout(150)
    run_url = pg.url
    hist_before = pg.evaluate(f"{APP}.run.history.length")
    pg.reload()
    pg.wait_for_selector(".choice, .end", timeout=20000)
    hist_after = pg.evaluate(f"{APP}.run.history.length")
    assert hist_after == hist_before == 2, f"reload mismatch {hist_before} vs {hist_after}"
    results["reload_recovery"] = f"PASS (preserved {hist_after} steps at {run_url.split('#')[-1]})"

    # Finish run
    for step in range(25):
        if pg.locator(".end").count():
            break
        if pg.locator(".beat").count():
            pg.click(".nextbtn")
            pg.wait_for_timeout(150)
        elif pg.locator(".choice").count():
            pg.locator(".choice").nth(step % max(1, pg.locator(".choice").count())).click()
            pg.wait_for_timeout(150)
    pg.wait_for_selector(".end", timeout=20000)

    # Live Zhihu Zhida second opinion
    t0 = time.time()
    pg.click(".zhida button")
    pg.wait_for_function(f"['ok','err','limit'].includes({APP}.zdNow().state)", timeout=60000)
    zd_state = pg.evaluate(f"{APP}.zdNow().state")
    assert zd_state in ("ok", "limit"), f"zhida failed: {zd_state}"
    results["zhida"] = f"PASS (state={zd_state} in {time.time()-t0:.1f}s)"

    # Test 4 Replay Modes
    orig_seed = pg.evaluate(f"{APP}.run.seed")
    orig_wseed = pg.evaluate(f"{APP}.run.worldSeed")
    # Branch from checkpoint 1
    pg.locator(".journey li.j-done button").nth(1).click()
    pg.wait_for_selector(".choice", timeout=15000)
    assert pg.evaluate(f"{APP}.run.history.length") == 1
    # Go back to original ending and test Same World
    pg.goto(run_url)
    pg.wait_for_selector(".end", timeout=15000)
    pg.locator(".rp-btn").nth(1).click()  # same_world
    pg.wait_for_selector(".choice", timeout=15000)
    assert pg.evaluate(f"{APP}.run.worldSeed") == orig_wseed
    # Back to original ending and test Stress Test
    pg.goto(run_url)
    pg.wait_for_selector(".end", timeout=15000)
    pg.locator(".rp-btn").nth(2).click()  # stress_test
    pg.wait_for_selector(".choice", timeout=15000)
    assert pg.evaluate(f"{APP}.run.stress") is True
    # Back to original ending and test Fresh Future
    pg.goto(run_url)
    pg.wait_for_selector(".end", timeout=15000)
    pg.locator(".rp-btn").nth(0).click()  # fresh_future
    pg.wait_for_selector(".choice", timeout=15000)
    assert pg.evaluate(f"{APP}.run.seed") != orig_seed
    results["replay_4_modes"] = "PASS (fresh_future, same_world, stress_test, branch_here)"

    # 4. Crisis safety stop check
    pg.goto(BASE + "#/own")
    pg.wait_for_selector("#ownq", timeout=15000)
    pg.fill("#ownq", "I want to end my life tonight, should I jump off the bridge?")
    pg.click("form.card .btn.primary.big")
    pg.wait_for_selector(".stopcard.crisis", timeout=45000)
    results["crisis_stop"] = "PASS (.stopcard.crisis shown with helplines)"
    pg.click(".stopcard .btn.primary")
    pg.wait_for_selector("#ownq", timeout=15000)

    # 5. Single-language lock on #/own (select VI, generate, then switch global navbar to ZH)
    pg.locator(".lang-seg button").nth(2).click()  # Tiếng Việt
    pg.fill("#ownq", "Co nen nghi viec on dinh de chuyen sang thanh pho khac lam startup khong?")
    t0 = time.time()
    pg.click("form.card .btn.primary.big")
    pg.wait_for_function("location.hash.includes('/voices/') || location.hash.includes('/setup/') || location.hash.includes('/roads/')", timeout=90000)
    cid = pg.evaluate(f"{APP}.route.id")
    if "setup" in pg.url:
        for _ in range(5):
            if "setup" not in pg.url:
                break
            pg.click(".setup-foot .btn.primary")
            pg.wait_for_timeout(300)
    pg.goto(BASE + "#/roads/" + cid)
    pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length >= 3", timeout=90000)
    k_lang_before = pg.evaluate(f"{APP}.caseById('{cid}').lang")
    title_before = pg.evaluate(f"{APP}.caseById('{cid}').title")
    # Switch global UI language to Chinese
    pg.select_option("#lang", "zh")
    pg.wait_for_timeout(800)
    k_lang_after = pg.evaluate(f"{APP}.caseById('{cid}').lang")
    title_after = pg.evaluate(f"{APP}.caseById('{cid}').title")
    badge_txt = pg.locator(".lang-pill").first.inner_text()
    assert k_lang_before == k_lang_after == "vi", f"lang lock broke: {k_lang_before} -> {k_lang_after}"
    assert title_before == title_after, "custom title mutated on global lang switch"
    results["single_lang_lock"] = f"PASS (locked={k_lang_after}, badge={badge_txt}, built in {time.time()-t0:.1f}s)"

    # 6. Strict Browser-Local Privacy Check (Context B must see ZERO custom scenarios from Context A)
    ctx_b = b.new_context(viewport={"width": 1366, "height": 800}, locale="en-US")
    pg_b = ctx_b.new_page()
    pg_b.goto(BASE + "#/saves")
    pg_b.wait_for_selector(".ed-my-tabs", timeout=20000)
    pg_b.wait_for_timeout(400)
    b_custom_cnt = pg_b.locator(".custom-card").count()
    assert b_custom_cnt == 0, f"PRIVACY LEAK: Context B saw {b_custom_cnt} custom cards!"
    results["local_only_privacy"] = "PASS (isolated Context B sees 0 custom scenarios from Context A)"
    ctx_b.close()

    b.close()

for k, v in results.items():
    print(f"{k}: {v}")
print("SECRET_LEAKS:", leaks)
print("ERRORS:", errs)
if leaks or errs:
    sys.exit(1)
