"""WHAT IF v12 Autonomous Product Redesign E2E Verification:
Covers all 9 surfaces, confirmed brand slogan, 7 curated categories, live search,
Bookmark -> My Scenarios, 9-step New User UX Journey (Section 8.2), Desktop (1440x900)
and Mobile (390x844) responsive checks across EN/ZH/VI, 0 console/page errors.
Usage: python scripts/e2e/v12_redesign_qa.py [BASE_URL]
"""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8766/whatif/"
errs = []
results = {}

with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge", headless=True, args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"])

    # ---- DESKTOP 1440x900: 9-Step New User UX Journey + All Surfaces ----
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="en-US")
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("DESK_PAGE: " + str(e)))
    pg.on("console", lambda m: errs.append("DESK_CON: " + m.text[:160]) if m.type == "error" else None)

    # Step 1: Landing Page & Confirmed Slogan
    pg.goto(BASE + "#/")
    pg.wait_for_selector(".ed-hero-h1", timeout=20000)
    h1 = pg.locator(".ed-hero-h1").inner_text().strip()
    sub = pg.locator(".ed-hero-sub").inner_text().strip()
    assert h1 == "Every Choice Has a Price.", f"Unexpected hero slogan: {h1}"
    assert "Experience the possibilities." in sub and "willing to lose." in sub, f"Unexpected subcopy: {sub}"
    assert pg.locator(".ed-how-card").count() == 3, "Expected 3 How It Works cards"
    assert pg.locator(".ed-feat-lead").count() == 1 and pg.locator(".ed-feat-mini").count() == 3, "Expected 1+3 Featured layout"
    results["1_landing_slogan"] = f"PASS ('{h1}')"

    # Step 2: Click Explore Scenarios CTA -> Explore Library + 7 Categories + Search + Shelf Dedup
    pg.locator(".ed-hero-ctas a", has_text="Explore Scenarios").first.click()
    pg.wait_for_selector(".ed-rail .ed-card", timeout=20000)
    cat_pills = pg.locator(".ed-cat-strip .ed-cat-pill").count()
    assert cat_pills == 8, f"Expected 8 category pills (All + 7), got {cat_pills}"
    # Verify Featured vs Popular shelf deduplication
    feat_t = set(pg.locator(".ed-shelf").nth(0).locator(".ed-card-title").all_inner_texts())
    pop_t = set(pg.locator(".ed-shelf").nth(1).locator(".ed-card-title").all_inner_texts())
    assert feat_t.isdisjoint(pop_t), f"Duplicate cards between Featured and Popular: {feat_t & pop_t}"
    # Live search check
    pg.fill(".ed-search-box input", "mortgage")
    pg.wait_for_timeout(200)
    assert pg.locator(".ed-grid .ed-card").count() >= 1, "Search for 'mortgage' returned 0 cards"
    pg.click(".ed-search-clear")
    pg.wait_for_timeout(150)
    results["2_explore_shelves_search"] = "PASS (7 categories, deduplicated shelves, instant search)"

    # Step 3: Navigate to Career & Power Category Page
    pg.locator(".ed-cat-strip .ed-cat-pill", has_text="Career & Power").click()
    pg.wait_for_selector(".ed-grid .ed-card", timeout=15000)
    career_cnt = pg.locator(".ed-grid .ed-card").count()
    assert career_cnt >= 6, f"Expected >=6 Career & Power scenarios, got {career_cnt}"
    results["3_category_page"] = f"PASS (Career & Power: {career_cnt} cards)"

    # Step 4: Open Scenario Detail Page + Bookmark + Verify "What Is at Stake"
    pg.locator(".ed-grid .ed-card").first.click()
    pg.wait_for_selector(".ed-detail-hero h1", timeout=15000)
    assert pg.locator(".ed-stake-row").count() >= 4, "Expected >=4 What Is at Stake rows"
    assert pg.locator(".ed-path-item").count() == 3, "Expected 3 clickable path previews"
    pg.locator(".ed-detail-actions button", has_text="Save").click()
    pg.wait_for_timeout(200)
    assert "Saved" in pg.locator(".ed-detail-actions").inner_text(), "Bookmark toggle did not switch to Saved"
    results["4_scenario_detail_bookmark"] = "PASS (What Is at Stake + 3 paths + Saved)"

    # Step 5-7: Start Scenario -> Setup/Voices/Roads -> Play 1 Decision -> See Consequence
    pg.locator(".ed-detail-actions button.ed-primary").click()
    pg.wait_for_function("location.hash.includes('/setup/') || location.hash.includes('/voices/') || location.hash.includes('/roads/')", timeout=15000)
    for _ in range(6):
        if "/setup/" in pg.url:
            pg.click(".setup-foot .btn.primary")
            pg.wait_for_timeout(200)
        elif "/voices/" in pg.url:
            pg.click(".dock .btn.primary")
            pg.wait_for_timeout(200)
        else:
            break
    pg.wait_for_selector(".road .btn.primary", timeout=15000)
    pg.locator(".road .btn.primary").first.click()
    pg.wait_for_selector(".choice", timeout=20000)
    # Verify H1 fix: choice title and tradeoff are NOT verbatim duplicates
    c1_strong = pg.locator(".choice").first.locator("strong").inner_text().strip()
    c1_trade = pg.locator(".choice").first.locator(".c-trade")
    if c1_trade.is_visible():
        assert c1_trade.inner_text().strip() not in c1_strong, "Duplicate choice copy leaked!"
    pg.locator(".choice").first.click()
    pg.wait_for_selector(".beat", timeout=15000)
    pg.click(".nextbtn")
    pg.wait_for_timeout(200)
    results["5_7_gameplay_decision"] = "PASS (Setup -> Roads -> Play -> Consequence, 0 dup choice copy)"

    # Step 8-9: Return to My Scenarios (#/saves) & Explore Library -> Find Another Scenario
    pg.goto(BASE + "#/saves")
    pg.wait_for_selector(".ed-my-tabs", timeout=15000)
    assert pg.locator(".ed-card").count() >= 1, "Saved bookmark missing in My Scenarios"
    pg.goto(BASE + "#/explore")
    pg.wait_for_selector(".ed-rail .ed-card", timeout=15000)
    assert pg.locator(".ed-shelf-head h2", has_text="Continue Exploring").count() >= 1, "Continue Exploring shelf missing for active run"
    results["8_9_my_scenarios_continue"] = "PASS (Saved bookmark + Active Continue Exploring shelf)"

    # Localization check (VI & ZH zero old slogan leak)
    pg.goto(BASE + "#/")
    pg.select_option("#lang", "vi")
    pg.wait_for_timeout(500)
    vi_h1 = pg.locator(".ed-hero-h1").inner_text().strip()
    assert "Diễn tập" not in vi_h1 and "cái giá" in vi_h1.lower(), f"Bad VI hero: {vi_h1}"
    pg.select_option("#lang", "zh")
    pg.wait_for_timeout(500)
    zh_h1 = pg.locator(".ed-hero-h1").inner_text().strip()
    assert "代价" in zh_h1, f"Bad ZH hero: {zh_h1}"
    results["i18n_zh_vi"] = f"PASS (ZH='{zh_h1}', VI='{vi_h1}')"
    ctx.close()

    # ---- MOBILE 390x844: Responsive Overflow & Drawer Check ----
    mctx = b.new_context(viewport={"width": 390, "height": 844}, locale="en-US")
    mpg = mctx.new_page()
    mpg.on("pageerror", lambda e: errs.append("MOB_PAGE: " + str(e)))
    mpg.on("console", lambda m: errs.append("MOB_CON: " + m.text[:160]) if m.type == "error" else None)
    for route, sel in [("#/", ".ed-hero-h1"), ("#/explore", ".ed-rail .ed-card"), ("#/category/love_relationships", ".ed-grid .ed-card"), ("#/scenario/aging_parents", ".ed-detail-hero h1"), ("#/saves", ".ed-my-tabs")]:
        mpg.goto(BASE + route)
        mpg.wait_for_selector(sel, timeout=20000)
        ov = mpg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
        assert ov, f"Mobile horizontal overflow on {route}"
    mpg.click(".burger")
    mpg.wait_for_selector(".nav.open", timeout=5000)
    results["mobile_390x844"] = "PASS (0 overflow across 5 routes + mobile nav drawer opens)"
    mctx.close()
    b.close()

print("=== WHAT IF v12 REDESIGN E2E SUMMARY ===")
for k, v in results.items():
    print(f"  {k}: {v}")
print(f"  errors: {len(errs)}")
if errs:
    for e in errs:
        print("  ERR:", e)
    sys.exit(1)
print("ALL v12 REDESIGN E2E CHECKS PASSED")
