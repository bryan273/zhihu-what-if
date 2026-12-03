"""Pack the drawn backgrounds into static/bg.js (inner SVG only, checked again against a whitelist)."""
import sys,glob,os,re,json
import xml.etree.ElementTree as ET
TAGS={"svg","g","defs","linearGradient","radialGradient","stop","rect","circle","ellipse","path","polygon","polyline","line","clipPath"}
out={}
for f in sorted(glob.glob(sys.argv[1]+"/*.svg")):
    key=os.path.basename(f)[:-4]; t=open(f,encoding="utf-8").read().strip()
    assert re.fullmatch(r"[a-z]+_[a-z]+",key)
    root=ET.fromstring(t if "xmlns=" in t else t.replace("<svg",'<svg xmlns="http://www.w3.org/2000/svg"',1))
    assert root.get("viewBox")=="0 0 800 450",(key,root.get("viewBox"))
    for el in root.iter():
        assert el.tag.split("}")[-1] in TAGS,(key,el.tag)
        for k,v in el.attrib.items():
            n=k.split("}")[-1].lower(); assert not n.startswith("on") and n not in("href","style"),(key,n)
    extra={k:v for k,v in root.attrib.items() if k in("fill","stroke","stroke-linecap","stroke-linejoin")}
    inner=re.sub(r"^<svg[^>]*>|</svg>\s*$","",t).strip()
    inner=re.sub(r"<!--[\s\S]*?-->","",inner); inner=re.sub(r">\s+<","><",inner)
    if extra: inner="<g "+" ".join(f'{k}="{v}"' for k,v in extra.items())+">"+inner+"</g>"
    out[key]=inner
open(sys.argv[2],"w",encoding="utf-8",newline="\n").write("/* Scene backgrounds drawn once by gpt-6.2-sol (3 Dec 2026). Characters and props are drawn by art.js on top. */\nwindow.WI_BG = "+json.dumps(out,ensure_ascii=False)+";\n")
print(len(out),"backgrounds,",os.path.getsize(sys.argv[2]),"bytes")
