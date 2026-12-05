"""Build the static site for GitHub Pages (getunfoldia.com/whatif).

Usage: python scripts/build_static.py [--api https://api.example.com] [--out dist/whatif] [--index]
- copies index.html + static/ (no server code, no .env, no docs)
- --api sets window.WHATIF_API (live Zhihu search, Ask AI, AI flow). Without it the site runs fully offline from authored data.
- keeps <meta robots noindex> unless --index is passed (flip only after the submission is in)
"""
import argparse
import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser()
ap.add_argument("--api", default="")
ap.add_argument("--out", default=str(ROOT / "dist" / "whatif"))
ap.add_argument("--index", action="store_true")
a = ap.parse_args()
out = Path(a.out)
if out.exists():
    shutil.rmtree(out)
(out / "static").mkdir(parents=True)
for item in (ROOT / "static").iterdir():
    # v4 ships only the game; older shells (v2 AI flow, v3 photo build) stay in git history
    if item.name in {"index.html", "custom.html", "v3_index.html", "_gallery.html", "img", "recorded", "app.js", "i18n.js", "style.css",
                     "v3.js", "v3.css", "v3-i18n.js", "scenes.js", "bg.js"}:
        continue
    if item.is_dir():
        shutil.copytree(item, out / "static" / item.name)
    else:
        shutil.copy2(item, out / "static" / item.name)

icon_src = ROOT / "static" / "img" / "whatif_icon.png"
if icon_src.exists():
    for icon_dst in (out / "static" / "img" / "whatif_icon.png", out / "img" / "whatif_icon.png"):
        icon_dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(icon_src, icon_dst)

api = a.api.rstrip("/")
idx = (ROOT / "static" / "index.html").read_text(encoding="utf-8")
if api:
    idx = idx.replace('window.WHATIF_AI = window.WHATIF_AI || "";', f'window.WHATIF_AI = "{api}";')
if a.index:
    idx = idx.replace('<meta name="robots" content="noindex">\n', "")
# Cache busting: the CDN keeps css/js for 4 h but html for 10 min, so asset URLs must change with content.
h = hashlib.sha256()
for f in sorted((out / "static").rglob("*")):
    if f.is_file() and f.suffix in {".js", ".css", ".json"}:
        h.update(f.read_bytes())
ver = h.hexdigest()[:10]
idx = re.sub(r'((?:href|src)="static/[^"?]+\.(?:css|js))"', rf'\1?v={ver}"', idx)
idx = idx.replace("window.WHATIF_AI = ", f'window.WHATIF_V = "{ver}"; window.WHATIF_AI = ', 1)
(out / "index.html").write_text(idx, encoding="utf-8")
# Direct /whatif/admin route -> redirects cleanly to /whatif/#/admin (zero 404 on GitHub Pages)
admin_dir = out / "admin"
admin_dir.mkdir(exist_ok=True)
(admin_dir / "index.html").write_text(
    '<!doctype html><html><head><meta charset="utf-8"><meta name="robots" content="noindex">'
    '<title>WHAT IF? Admin</title>'
    '<script>var p=location.pathname.replace(/\\/admin\\/?$/,"/");location.replace(p+"#/admin");</script></head>'
    '<body><a href="/whatif/#/admin">Opening WHAT IF? Admin...</a></body></html>\n',
    encoding="utf-8",
)

(out / ".nojekyll").write_text("", encoding="utf-8")
n = sum(1 for _ in out.rglob("*") if _.is_file())
print(f"built {out} ({n} files), api={api or 'none (offline)'}, indexable={a.index}")
