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
    if item.name in {"index.html", "custom.html"}:
        continue
    if item.is_dir():
        shutil.copytree(item, out / "static" / item.name)
    else:
        shutil.copy2(item, out / "static" / item.name)

api = a.api.rstrip("/")
idx = (ROOT / "static" / "index.html").read_text(encoding="utf-8")
idx = idx.replace('window.WHATIF_API = window.WHATIF_API || "";', f'window.WHATIF_API = "{api or "none"}";')
if a.index:
    idx = idx.replace('<meta name="robots" content="noindex">\n', "")
# Cache busting: the CDN keeps css/js for 4 h but html for 10 min, so asset URLs must change with content.
h = hashlib.sha256()
for f in sorted((out / "static").rglob("*")):
    if f.is_file() and f.suffix in {".js", ".css", ".json"}:
        h.update(f.read_bytes())
ver = h.hexdigest()[:10]
idx = re.sub(r'((?:href|src)="static/[^"?]+\.(?:css|js))"', rf'\1?v={ver}"', idx)
idx = idx.replace("window.WHATIF_API = ", f'window.WHATIF_V = "{ver}"; window.WHATIF_API = ', 1)
(out / "index.html").write_text(idx, encoding="utf-8")

# the AI flow page: only useful with a backend; make its asset paths relative to /whatif/
cu = (ROOT / "static" / "custom.html").read_text(encoding="utf-8")
cu = re.sub(r'(href|src)="/static/', r'\1="static/', cu)
cu = cu.replace("<script src=\"static/i18n.js\"></script>",
                f'<script>window.WHATIF_API = "{api}"; window.WHATIF_STATIC = "static/";</script>\n<script src="static/i18n.js"></script>')
(out / "static" / "custom.html").write_text(cu, encoding="utf-8")
(out / ".nojekyll").write_text("", encoding="utf-8")
n = sum(1 for _ in out.rglob("*") if _.is_file())
print(f"built {out} ({n} files), api={api or 'none (offline)'}, indexable={a.index}")
