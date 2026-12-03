"""docs/PRODUCT_PLAN_ZH.md -> docs/submission/WhatIf_产品说明计划书.pdf, with screenshots from docs/submission/*.png."""
import base64
from pathlib import Path
import markdown
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "submission"
SHOTS = [("home.png", "首页：故事与今日知乎热榜"), ("voices.png", "大家怎么说：来自知乎的真实内容与 AI 摘要"),
         ("cards.png", "内置故事的依据卡片：真实知乎内容，附原文摘录与链接"),
         ("beat.png", "游玩：选择后的反馈与知乎旁白"), ("end.png", "结局页与知乎直答的第二意见")]
body = markdown.markdown((ROOT / "docs" / "PRODUCT_PLAN_ZH.md").read_text(encoding="utf-8"), extensions=["tables"])
figs = "".join(f'<figure><img src="data:image/png;base64,{base64.b64encode((OUT / n).read_bytes()).decode()}"><figcaption>{c}</figcaption></figure>'
               for n, c in SHOTS if (OUT / n).exists())
html = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
body{{font:11pt/1.65 "Microsoft YaHei",sans-serif;color:#1d2433;margin:0}}h1{{font-size:20pt;margin:0 0 8px;color:#0f4fb0}}
h2{{font-size:13.5pt;color:#0f4fb0;border-bottom:1.5px solid #d6e2f7;padding-bottom:3px;margin-top:18px;break-after:avoid}}
blockquote{{margin:0 0 10px;padding:8px 12px;background:#eef4ff;border-radius:6px}}blockquote p{{margin:0}}
table{{border-collapse:collapse;width:100%;font-size:9.5pt}}th,td{{border:1px solid #cfd9ec;padding:5px 7px;vertical-align:top;text-align:left}}th{{background:#eef4ff}}
tr,li{{break-inside:avoid}}code{{font-size:9pt}}figure{{margin:0 0 14px;break-inside:avoid;text-align:center}}
img{{max-width:100%;max-height:108mm;border:1px solid #cfd9ec;border-radius:6px}}figcaption{{font-size:9pt;color:#5b6b8c}}
.shots{{break-before:page}}</style>{body}<div class="shots"><h2>附：运行截图</h2>{figs}</div></html>"""
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    pg = b.new_page()
    pg.set_content(html, wait_until="load")
    path = OUT / "WhatIf_产品说明计划书.pdf"
    pg.pdf(path=str(path), format="A4", margin={"top": "16mm", "bottom": "16mm", "left": "16mm", "right": "16mm"}, print_background=True)
    b.close()
print(path, path.stat().st_size // 1024, "KB")
