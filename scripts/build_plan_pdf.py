"""docs/PRODUCT_PLAN_ZH.md -> docs/submission/WhatIf_产品说明计划书.pdf, with fresh V14 screenshots from docs/submission/*.png."""
import base64
from pathlib import Path
import markdown
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "submission"
SHOTS = [
    ("home.png", "图1：V14 日落日光室（Sunroom After Hours）游戏标题首页、知乎 OAuth 登录与 Unfoldia Studio · 知乎 联合驱动标识"),
    ("voices.png", "图2：置顶 Spotlight #1 旗舰反幸存者偏差案例《辞掉纺织厂会计去转码吗？》（4 条现实路径与 26 篇真实知乎信源）"),
    ("cards.png", "图3：渐进式角色档案（Character Dossier）与一键“同步知乎收藏与关注”（聚合 5 项知乎用户数据接口）"),
    ("beat.png", "图4：全屏 3D 微缩剧场、右侧悬浮毛玻璃面板与非提问式“场景观察呼吸节拍（Breather Beat）”"),
    ("end.png", "图5：终点标志性决策代价账单（WHAT IF · RECEIPT：“每一次选择，都有它的代价。”）与四级认知溯源"),
]
body = markdown.markdown((ROOT / "docs" / "PRODUCT_PLAN_ZH.md").read_text(encoding="utf-8"), extensions=["tables"])
figs = "".join(
    f'<figure><img src="data:image/png;base64,{base64.b64encode((OUT / n).read_bytes()).decode()}"><figcaption>{c}</figcaption></figure>'
    for n, c in SHOTS
    if (OUT / n).exists()
)
html = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
body{{font:10.5pt/1.62 "Microsoft YaHei","PingFang SC",sans-serif;color:#1E1915;margin:0;background:#FFFFFF}}
h1{{font-size:19pt;margin:0 0 8px;color:#1E1915;letter-spacing:-.01em}}
h2{{font-size:13pt;color:#A83A1A;border-bottom:1.5px solid #E4DAD0;padding-bottom:3px;margin-top:16px;break-after:avoid}}
blockquote{{margin:0 0 10px;padding:8px 12px;background:#FAF7F1;border-left:3.5px solid #E8592C;border-radius:6px}}
blockquote p{{margin:0;color:#4A423C;font-size:9.8pt}}
table{{border-collapse:collapse;width:100%;font-size:9.2pt;margin:8px 0}}
th,td{{border:1px solid #D2C6BA;padding:5px 7px;vertical-align:top;text-align:left}}
th{{background:#FAF7F1;color:#1E1915;font-weight:700}}
tr,li{{break-inside:avoid}}
code{{font-size:8.8pt;background:#FAF7F1;padding:1px 4px;border-radius:3px;color:#9A3818}}
figure{{margin:0 0 14px;break-inside:avoid;text-align:center}}
img{{max-width:100%;max-height:104mm;border:1px solid #D2C6BA;border-radius:8px}}
figcaption{{font-size:8.8pt;color:#6E645C;margin-top:4px}}
.shots{{break-before:page}}</style>{body}<div class="shots"><h2>附：V14 实机运行截图</h2>{figs}</div></html>"""
with sync_playwright() as p:
    try:
        b = p.chromium.launch(channel="msedge")
    except Exception:
        b = p.chromium.launch()
    pg = b.new_page()
    pg.set_content(html, wait_until="load")
    path = OUT / "WhatIf_产品说明计划书.pdf"
    pg.pdf(path=str(path), format="A4", margin={"top": "15mm", "bottom": "15mm", "left": "15mm", "right": "15mm"}, print_background=True)
    b.close()
print(path, path.stat().st_size // 1024, "KB")
