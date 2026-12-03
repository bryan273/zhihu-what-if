"""One-off: gpt-sol draws background SVGs for the WHAT IF? game scenes. Characters and props are drawn by the game on top.
usage: gen.py OUTDIR   env: RKAPI_OPENAI_KEY; BG_ONLY = comma list of ids to draw (empty = all)."""
import concurrent.futures as cf
import json, os, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

BASE = "https://rkapi.com/v1"
MODELS = ["gpt-6.2-sol", "gpt-6.1-sol"]
KEY = os.environ["RKAPI_OPENAI_KEY"]
OUT = sys.argv[1]

SYSTEM = """You are a senior vector illustrator for a warm, modern 2D story game (flat shapes, soft gradients, rounded corners, gentle depth).
Draw ONE background as a single SVG with viewBox="0 0 800 450". Reply with the SVG only: no prose, no code fence.

The game draws the characters, furniture they use, speech bubbles and props ON TOP of your picture. So:
- Draw NO people, animals, faces, text, letters, numbers, logos, tables, desks, chairs or sofas.
- The area x 90-710, y 150-440 holds the characters: use only large simple shapes there, with few details. Never anything there that looks like it could be held, sat on or bumped into.
- Colour is clear, warm and cheerful, like a polished children's storybook app: confident mid-saturation hues and clean edges. Calm means FEW DETAILS, never grey, murky or washed out. Characters wear saturated blue, coral, mint and orange, so the background stays a step softer than that.
- Rich where there is room: layered depth, a soft glow around light sources, charming small details at the edges and in the upper part.
Allowed elements only: svg, g, defs, linearGradient, radialGradient, stop, rect, circle, ellipse, path, polygon, polyline, line, clipPath.
No style elements, no filters, no images, no external links. Use presentation attributes only. Give every gradient or clipPath an id that starts with "bg".
Optional gentle motion: you may wrap clouds in <g class="a-drift"> and stars in <g class="a-twinkle">; never put a transform on that same <g>.
Maximum 14000 characters. Fill the whole canvas, no gaps at any edge."""

INDOOR = "Interior. The wall fills y 0-300, the floor fills y 300-450; the wall meets the floor in a straight horizontal line at exactly y=300. Things standing on the floor may only be at x 0-85 or x 715-800. Things on the wall must end above y=235."
OUTDOOR = "Outdoor scene. Open sky in the upper half. "
DAY = "Daytime. Wall near #E6EEFB, floor near #C3D1EE."
NIGHT = "Night: a clear indigo-blue room lit by warm amber lamps with soft glowing halos. Wall near #46529C, floor near #333D7E."
WIN = "One large window with a nice view inside the box x 480-730, y 50-215. "

SPECS = {
  "living_day": f"{INDOOR} {DAY} A cosy living room. {WIN}Wall art or a shelf at x 40-180, y 50-150. A leafy floor plant or floor lamp at the far edges. A speech bubble will cover x 270-450, y 55-140: keep that plain.",
  "living_night": f"{INDOOR} {NIGHT} A cosy living room in the evening. {WIN}The window shows a city at night. Wall art or a shelf at x 40-180, y 50-150, a warm floor lamp at the far left edge.",
  "admin_day": f"{INDOOR} {DAY} A public service office: a counter window or notice boards with blank sheets, folder shelves, a wall clock. No window. A thought bubble will cover x 590-790, y 25-135: keep that plain.",
  "hall_day": f"{INDOOR} {DAY} The entrance hall of a home: a front door at x 20-110 reaching the floor, coat hooks. {WIN}Keep x 180-420, y 40-230 plain.",
  "bedroom_day": f"{INDOOR} {DAY} A young adult's study bedroom: bookshelf high on the wall at x 30-190, y 45-140, pinned blank cards. {WIN}Keep x 220-460, y 40-150 plain.",
  "bedroom_night": f"{INDOOR} {NIGHT} A young adult's study bedroom late at night: bookshelf high on the wall at x 30-190, y 45-140, fairy lights near the top. {WIN}The window shows moon and city lights. Keep x 220-460, y 40-150 plain.",
  "office_day": f"{INDOOR} {DAY} A bright modern company office: glass partitions, ceiling lamps. {WIN}Keep x 560-750, y 230-300 plain (a chart stand goes there).",
  "meeting_day": f"{INDOOR} {DAY} A meeting room: ceiling lamps, a framed print and a plant on the right side only. No window on the left: x 30-420, y 30-300 must be completely plain (a big whiteboard goes there).",
  "cafe_day": f"{INDOOR} {DAY} A quiet cafe corner: hanging lamps near the top centre above y 40, a shelf with cups at the far left and right. No window. Speech bubbles will cover x 140-310, y 25-120 and x 460-630, y 40-130: keep those plain.",
  "street_day": f"{OUTDOOR} A friendly city street by day: layered buildings with the roofline between y 130 and 300, a pale pavement and road filling y 330-450. Trees or a street lamp only at the far edges.",
  "street_dusk": f"{OUTDOOR} A city street at dusk, peach to violet sky: layered buildings with warm lit windows, roofline between y 130 and 300, pavement and road filling y 330-450.",
  "market_day": f"{OUTDOOR} A weekend street market by day: soft shopfronts and bunting flags high up, pavement filling y 330-450. Keep x 90-710, y 150-440 especially calm (a stall and shoppers go there).",
  "campus_day": f"{OUTDOOR} A university lawn by day: soft hills, rows of trees far away and at the edges, green lawn from y 290 down. No buildings between x 330 and 710 (the game draws one there). No paths.",
  "campus_dusk": f"{OUTDOOR} A university lawn at dusk: soft hills, trees at the edges, lawn from y 290 down. No buildings between x 330 and 710. No paths.",
  "country_day": f"{OUTDOOR} Open countryside by day: bright blue sky with fluffy clouds, layered fresh green hills from y 240 down, flowers in the bottom corners. Hills must read clearly as land: smooth rounded mounds with crisp edges, each layer a distinct colour, with groups of small round or pointed trees standing on the far layers. Never long rippled wave lines that look like water. No roads, paths, signs or houses.",
  "country_dusk": f"{OUTDOOR} Open countryside at sunset: a glowing sky from violet at the top through rose to peach at the horizon, warm low sun at about x 640 y 225, hills from y 240 down in rich plum, violet and warm olive. Hills must read clearly as land: smooth rounded mounds with crisp edges, each layer a distinct colour, with groups of small round or pointed trees standing on the far layers. Never long rippled wave lines that look like water. No roads, paths, signs or houses.",
  "country_dawn": f"{OUTDOOR} Open countryside at dawn: soft gold to light blue sky, rising sun low on the left, mint and green hills from y 240 down with thin mist between layers. Hills must read clearly as land: smooth rounded mounds with crisp edges, each layer a distinct colour, with groups of small round or pointed trees standing on the far layers. Never long rippled wave lines that look like water. No roads, paths, signs or houses.",
  "country_night": f"{OUTDOOR} Open countryside at night: clear indigo sky with a bright moon at the upper right and stars, layered blue-teal hills from y 240 down, a few warm fireflies. Hills must read clearly as land: smooth rounded mounds with crisp edges, each layer a distinct colour, with groups of small round or pointed trees standing on the far layers. Never long rippled wave lines that look like water. No roads, paths, signs or houses.",
}

TAGS = {"svg", "g", "defs", "linearGradient", "radialGradient", "stop", "rect", "circle", "ellipse", "path", "polygon", "polyline", "line", "clipPath"}


def clean(text):
    m = re.search(r"<svg[\s\S]*</svg>", text)
    if not m: raise ValueError("no svg")
    svg = m.group(0)
    if len(svg) > 20000: raise ValueError(f"too long {len(svg)}")
    root = ET.fromstring(svg if "xmlns=" in svg else svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"', 1))
    for el in root.iter():
        tag = el.tag.split("}")[-1]
        if tag not in TAGS: raise ValueError("tag " + tag)
        for k, v in el.attrib.items():
            k = k.split("}")[-1].lower()
            if k.startswith("on") or k == "href" or k == "style": raise ValueError("attribute " + k)
            if "url(" in v and not re.fullmatch(r"\s*url\(#bg[\w-]*\)\s*", v): raise ValueError("url")
            if k == "id" and not v.startswith("bg"): raise ValueError("id " + v)
            if k == "class" and v not in ("a-drift", "a-drift2", "a-twinkle"): raise ValueError("class " + v)
    return svg


def ask(model, user):
    body = json.dumps({"model": model, "max_tokens": 16000, "stream": True, "stream_options": {"include_usage": True},
                       "messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}]}).encode()
    r = urllib.request.Request(BASE + "/chat/completions", body, {"Authorization": "Bearer " + KEY, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (whatif-art)"})
    txt, used = "", {}
    t0 = time.time()
    for raw in urllib.request.urlopen(r, timeout=240):
        if time.time() - t0 > 420: raise TimeoutError("slow")
        line = raw.decode("utf-8", "ignore").strip()
        if not line.startswith("data:") or line.endswith("[DONE]"): continue
        try: ch = json.loads(line[5:])
        except Exception: continue
        used = ch.get("usage") or used
        for c in ch.get("choices") or []: txt += (c.get("delta") or {}).get("content") or ""
    return txt, used


def draw(bid):
    for attempt, model in enumerate([MODELS[0], MODELS[0], MODELS[1]]):
        try:
            txt, used = ask(model, SPECS[bid])
            svg = clean(txt)
            open(f"{OUT}/{bid}.svg", "w", encoding="utf-8").write(svg)
            print(f"{bid} ok {model} chars={len(svg)} in={used.get('prompt_tokens')} out={used.get('completion_tokens')}", flush=True)
            return used.get("prompt_tokens") or 0, used.get("completion_tokens") or 0, True
        except urllib.error.HTTPError as e:
            print(f"{bid} try {attempt} HTTP {e.code}", flush=True); time.sleep(5)
        except Exception as e:
            print(f"{bid} try {attempt} {type(e).__name__} {str(e)[:80]}", flush=True); time.sleep(2)
    return 0, 0, False


os.makedirs(OUT, exist_ok=True)
only = [x for x in os.environ.get("BG_ONLY", "").split(",") if x.strip()]
ids = only or list(SPECS)
with cf.ThreadPoolExecutor(6) as pool: res = list(pool.map(draw, ids))
print(f"done {sum(r[2] for r in res)}/{len(ids)} tokens in={sum(r[0] for r in res)} out={sum(r[1] for r in res)}")
sys.exit(0 if any(r[2] for r in res) else 1)
