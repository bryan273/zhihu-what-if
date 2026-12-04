"""Record a clean 1280x720 demo video of https://getunfoldia.com/whatif/ following docs/DEMO_SCRIPT.md.

Usage (from repo root):
    .venv/Scripts/python.exe scripts/record_demo.py [BASE_URL] [OUT_DIR]

Outputs in OUT_DIR (default: dist/demo):
    - raw.webm              (Playwright capture)
    - demo.srt              (timestamped subtitles from DEMO_SCRIPT.md)
    - WhatIf_Demo_clean.mp4 (H.264 720p, no subtitles)
    - WhatIf_Demo_sub.mp4   (H.264 720p, burned-in subtitles)
"""
import os
import shutil
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://getunfoldia.com/whatif/"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join("dist", "demo")
os.makedirs(OUT, exist_ok=True)

QUESTION = "Should I leave my stable tech job to join an early-stage AI startup?"
APP = "document.querySelector('[x-data]')._x_dataStack[0]"

# Optional secret leak guard (never prints the secret)
SEC = ""
if os.path.exists(".env"):
    for line in open(".env", encoding="utf-8"):
        if line.startswith("ZHIHU_ACCESS_SECRET="):
            SEC = line.split("=", 1)[1].strip()


def fmt_srt_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    ms = int(round((sec - int(sec)) * 1000))
    if ms == 1000:
        s += 1
        ms = 0
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def smooth_scroll(pg, y: int, steps: int = 12, delay_ms: int = 60):
    cur = pg.evaluate("window.scrollY")
    for i in range(1, steps + 1):
        ny = int(cur + (y - cur) * i / steps)
        pg.evaluate(f"window.scrollTo(0, {ny})")
        pg.wait_for_timeout(delay_ms)


def main():
    tmp_vid_dir = os.path.join(OUT, "_pw_vid")
    shutil.rmtree(tmp_vid_dir, ignore_errors=True)
    os.makedirs(tmp_vid_dir, exist_ok=True)

    cues = []
    t0 = None

    def mark(text: str):
        now = time.time() - t0
        if cues:
            cues[-1][1] = max(cues[-1][0] + 1.0, now - 0.15)
        cues.append([now, now + 8.0, text])
        print(f"[{now:6.1f}s] {text}", flush=True)

    errs, leaks = [], []

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True, args=["--use-gl=angle", "--use-angle=swiftshader"])
        ctx = browser.new_context(
            viewport={"width": 1280, "height": 720},
            locale="en-US",
            record_video_dir=tmp_vid_dir,
            record_video_size={"width": 1280, "height": 720},
        )
        pg = ctx.new_page()
        pg.on("dialog", lambda d: d.accept())
        pg.on("pageerror", lambda e: errs.append("PAGE " + str(e)))
        pg.on("console", lambda m: errs.append("CON " + m.text[:160]) if m.type == "error" else None)

        if SEC:
            def check_leak(r):
                if "whatif-ai" in r.url and "/roads" not in r.url:
                    try:
                        if SEC in r.text():
                            leaks.append(r.url)
                    except Exception:
                        pass
            pg.on("response", check_leak)

        t0 = time.time()

        # 1. Home + Hot on Zhihu today
        mark("Big decisions are made with scattered advice. In WHAT IF?, you rehearse diverging futures first.")
        pg.goto(BASE + "#/", wait_until="domcontentloaded")
        pg.wait_for_selector(".hero-copy", timeout=60000)
        pg.wait_for_timeout(2500)
        try:
            pg.wait_for_selector(".hot-card", timeout=45000)
        except Exception:
            pass
        smooth_scroll(pg, 520)
        pg.wait_for_timeout(2000)
        if pg.locator(".hot-card").count():
            hot_y = pg.evaluate("document.querySelector('.hot')?.offsetTop || 950")
            smooth_scroll(pg, max(0, int(hot_y) - 60))
            mark("Today's Zhihu hot topics become playable decision scenarios via the official Zhihu API.")
            pg.wait_for_timeout(3200)

        # 2. Your own question -> build 3 roads
        pg.goto(BASE + "#/own")
        pg.wait_for_selector("#ownq", timeout=30000)
        mark("Ask your own question. AI streams three distinct roads in seconds, grounded in real Zhihu posts.")
        pg.wait_for_timeout(1000)
        pg.locator("#ownq").click()
        pg.locator("#ownq").type(QUESTION, delay=35)
        pg.wait_for_timeout(800)
        pg.click("form.card .btn.primary.big")
        pg.wait_for_function("location.hash.includes('/voices/') || location.hash.includes('/setup/') || location.hash.includes('/roads/')", timeout=90000)
        cid = pg.evaluate(f"{APP}.route.id")
        if "setup" in pg.url:
            for _ in range(5):
                if "setup" not in pg.url:
                    break
                pg.click(".setup-foot .btn.primary")
                pg.wait_for_timeout(400)
        pg.wait_for_function(f"['ok','empty','err','limit'].includes({APP}.src().state)", timeout=90000)
        pg.wait_for_timeout(1500)

        # 3. What people report: real Zhihu cards
        pg.goto(BASE + "#/voices/" + cid)
        pg.wait_for_selector(".zh", timeout=30000)
        mark("Real Zhihu posts, summarized into the player's language, always with author and original link.")
        pg.wait_for_timeout(2200)
        smooth_scroll(pg, 480)
        pg.wait_for_timeout(2200)
        smooth_scroll(pg, 0)
        pg.wait_for_timeout(600)

        # 4. Choose a road and play through 3D narrative world
        pg.goto(BASE + "#/roads/" + cid)
        pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length >= 3", timeout=90000)
        pg.wait_for_selector(".road .btn.primary", timeout=30000)
        mark("Pick a road. Every choice costs something, and the next moment adapts to what you chose.")
        pg.wait_for_timeout(1800)
        pg.locator(".road .btn.primary").first.click()
        pg.wait_for_selector(".choice", timeout=60000)

        for step in range(8):
            if pg.locator(".end").count():
                break
            if pg.locator(".choice").count():
                pg.wait_for_timeout(2200)
                pg.locator(".choice").nth(step % 3).click()
                pg.wait_for_selector(".beat", timeout=60000)
                if step == 0 and pg.locator(".zh-peek").count():
                    mark("Real Zhihu experiences sit beside each outcome as perspectives, never as predictions.")
                    pg.wait_for_timeout(3200)
                else:
                    pg.wait_for_timeout(2200)
                pg.click(".nextbtn")
                pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)

        # 5. Ending + Zhihu Zhida second opinion
        pg.wait_for_selector(".end", timeout=60000)
        smooth_scroll(pg, 140)
        mark("At the ending, ask Zhihu Zhida for a second opinion on what to verify first.")
        pg.wait_for_timeout(1600)
        if pg.locator(".zhida button").is_visible():
            pg.click(".zhida button")
            pg.wait_for_function(f"['ok','err','limit'].includes({APP}.zdNow().state)", timeout=90000)
            pg.wait_for_timeout(800)
            if pg.locator(".zhida-a").is_visible():
                smooth_scroll(pg, 230)
                pg.wait_for_timeout(3600)

        # 6. Rewind to earlier dot, choose differently, then Compare
        smooth_scroll(pg, 0)
        pg.wait_for_timeout(700)
        done_dots = pg.locator(".journey li.j-done button")
        if done_dots.count() >= 2:
            mark("Tap any earlier dot to rewind and branch. Your original run stays saved for comparison.")
            done_dots.nth(1).click()
            pg.wait_for_selector(".choice", timeout=60000)
            pg.wait_for_timeout(1800)
            # Pick a different choice and finish the short branch
            for step in range(6):
                if pg.locator(".end").count():
                    break
                if pg.locator(".choice").count():
                    pg.locator(".choice").nth((step + 2) % 3).click()
                    pg.wait_for_selector(".beat", timeout=60000)
                    pg.wait_for_timeout(1300)
                    pg.click(".nextbtn")
                    pg.wait_for_function("document.querySelector('.choice') || document.querySelector('.end')", timeout=60000)
            pg.wait_for_selector(".end", timeout=60000)
            pg.wait_for_timeout(1500)

        # Compare view
        pg.goto(BASE + "#/compare/" + cid)
        pg.wait_for_timeout(1500)
        mark("Compare branches side by side to see trade-offs across your indicators.")
        pg.wait_for_timeout(2500)
        smooth_scroll(pg, 360)
        pg.wait_for_timeout(2000)

        # 7. Switch to 中文 + built-in 3D probabilistic simulation + 21 verified Zhihu cards
        smooth_scroll(pg, 0)
        pg.goto(BASE + "#/")
        pg.wait_for_selector("#lang", timeout=30000)
        mark("Three built-in scenarios (98 nodes in EN, ZH, VI) run on a seeded probabilistic engine.")
        pg.select_option("#lang", "zh")
        pg.wait_for_timeout(1500)
        pg.goto(BASE + "#/voices/masters")
        pg.wait_for_selector(".vcard", timeout=30000)
        pg.wait_for_timeout(1600)
        smooth_scroll(pg, 420)
        pg.wait_for_timeout(2000)
        pg.goto(BASE + "#/roads/masters")
        pg.wait_for_selector(".road .btn.primary", timeout=30000)
        pg.locator(".road .btn.primary").first.click()
        pg.wait_for_selector(".choice", timeout=30000)
        pg.wait_for_timeout(1500)
        pg.locator(".choice").first.click()
        pg.wait_for_selector(".beat", timeout=30000)
        mark("Same choice, different worlds: conditional outcome draws with transparent illustrative weights.")
        if pg.locator(".model-box summary").count():
            pg.locator(".model-box summary").click()
        pg.wait_for_timeout(3200)

        end_t = time.time() - t0
        if cues:
            cues[-1][1] = end_t

        vid_path = pg.video.path()
        ctx.close()
        browser.close()

    # Copy raw webm
    raw_webm = os.path.join(OUT, "raw.webm")
    shutil.copy2(vid_path, raw_webm)
    shutil.rmtree(tmp_vid_dir, ignore_errors=True)

    # Write SRT
    srt_path = os.path.join(OUT, "demo.srt")
    with open(srt_path, "w", encoding="utf-8") as f:
        for idx, (st, en, txt) in enumerate(cues, 1):
            f.write(f"{idx}\n{fmt_srt_time(st)} --> {fmt_srt_time(en)}\n{txt}\n\n")

    # Encode clean MP4 and subtitled MP4 via ffmpeg
    clean_mp4 = os.path.join(OUT, "WhatIf_Demo_clean.mp4")
    sub_mp4 = os.path.join(OUT, "WhatIf_Demo_sub.mp4")

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_webm,
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            clean_mp4,
        ],
        check=True,
    )

    # Escape path for ffmpeg subtitles filter on Windows
    srt_esc = srt_path.replace("\\", "/").replace(":", "\\:")
    vf = (
        f"subtitles='{srt_esc}':force_style="
        "'FontName=Arial,FontSize=13,PrimaryColour=&H00FFFFFF,"
        "OutlineColour=&H00000000,BackColour=&H77000000,BorderStyle=4,"
        "Outline=0,Shadow=0,MarginV=14,Alignment=2'"
    )
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_webm,
            "-vf", vf,
            "-c:v", "libx264", "-preset", "medium", "-crf", "20",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            sub_mp4,
        ],
        check=True,
    )

    print(f"DONE! Duration ~{end_t:.1f}s")
    print(f"Clean MP4: {clean_mp4} ({os.path.getsize(clean_mp4)//1024} KB)")
    print(f"Sub MP4:   {sub_mp4} ({os.path.getsize(sub_mp4)//1024} KB)")
    print(f"Secret leaks: {leaks}")
    print(f"Errors: {errs[:8]}")


if __name__ == "__main__":
    main()
