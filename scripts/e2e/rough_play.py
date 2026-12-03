"""Rough play: reload, rewind, language switch, offline, double clicks, compare, saves. usage: robust.py BASE OUT WIDTH"""
import sys,os,time
from playwright.sync_api import sync_playwright
BASE,OUT,W=sys.argv[1],sys.argv[2],int(sys.argv[3]); os.makedirs(OUT,exist_ok=True)
D="document.querySelector('[x-data]')._x_dataStack[0]"
fails=[]; errs=[]
def ok(n,c,x=""): print(("PASS " if c else "FAIL ")+n,x,flush=True); (None if c else fails.append(n))
def over(pg,n): ok("no sideways scroll "+n, pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
with sync_playwright() as p:
    b=p.chromium.launch(channel="msedge"); ctx=b.new_context(viewport={"width":W,"height":740},locale="en-US")
    pg=ctx.new_page(); pg.on("dialog",lambda d:d.accept()); pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE+"#/own"); pg.wait_for_selector("#ownq"); pg.wait_for_function(D+".ai.checked",timeout=20000)
    pg.fill("#ownq","Should I put my savings into opening a bakery?")
    pg.dblclick("form.card .btn.primary.big")
    pg.wait_for_function("document.querySelectorAll('.road:not(.ghost-road)').length>=3",timeout=60000)
    ok("double submit makes one story", pg.evaluate("Object.keys("+D+".store.custom).length")==1)
    over(pg,"roads"); pg.screenshot(path=OUT+"/roads.png")
    pg.locator(".road .btn.primary").nth(0).dblclick(); pg.wait_for_selector(".choice",timeout=60000)
    ok("double start makes one run", pg.evaluate("Object.keys("+D+".store.runs).length")==1)
    over(pg,"play")
    def step(i):
        pg.locator(".choice").nth(i).click(); pg.wait_for_selector(".beat"); pg.click(".nextbtn")
        pg.wait_for_function("!"+D+".beat && (document.querySelector('.choice')||document.querySelector('.end'))",timeout=60000); pg.wait_for_timeout(400)
    step(0); t=pg.evaluate(D+".run.history.length"); ok("moved one step",t==1,t)
    # reload while a beat is open
    pg.locator(".choice").nth(1).click(); pg.wait_for_selector(".beat"); pg.reload(); pg.wait_for_selector(".choice",timeout=30000)
    ok("reload mid beat keeps the run", pg.evaluate(D+".run.history.length")==1)
    step(1); ok("can continue after reload", pg.evaluate(D+".run.history.length")==2)
    # offline then online
    pg.wait_for_timeout(6000)
    pg.evaluate("(()=>{const k="+D+".kase; const ev="+D+".ev(); for(const c of ev.choices){delete k.events[c.next]}})()")
    ctx.set_offline(True); pg.locator(".choice").nth(0).click(); pg.wait_for_selector(".beat"); pg.wait_for_timeout(600); pg.click(".nextbtn")
    pg.wait_for_function(D+".beat && "+D+".beat.failed",timeout=100000); pg.wait_for_timeout(300); pg.screenshot(path=OUT+"/offline.png")
    ok("offline shows retry", pg.locator(".nextbtn").is_visible())
    ctx.set_offline(False); pg.click(".nextbtn"); pg.wait_for_function("!"+D+".beat",timeout=60000)
    ok("retry works online", pg.evaluate(D+".run.history.length")==3)
    # language switch mid game
    pg.evaluate(D+".setLang('zh')"); pg.wait_for_timeout(1500); ok("zh switch keeps moment", pg.locator(".choice").count()>0); pg.screenshot(path=OUT+"/zh_mid.png"); over(pg,"zh play")
    pg.evaluate(D+".setLang('en')"); pg.wait_for_timeout(1000)
    step(0); ok("ending after 4 moments", pg.locator(".end").count()==1)
    pg.wait_for_timeout(800); pg.screenshot(path=OUT+"/end.png",full_page=True); over(pg,"end")
    end1=pg.evaluate(D+".run.endingId"); print("ending",end1)
    # rewind to moment 2 and take another way
    pg.evaluate(D+".rewind(1)"); pg.wait_for_selector(".choice",timeout=30000)
    ok("rewind makes second run", pg.evaluate("Object.keys("+D+".store.runs).length")==2)
    step(2); 
    for i in range(4):
        if pg.locator(".end").count(): break
        step(2)
    ok("second branch ends", pg.locator(".end").count()==1)
    cid=pg.evaluate(D+".route.id")
    pg.goto(BASE+"#/compare/"+cid); pg.wait_for_timeout(1500); pg.screenshot(path=OUT+"/compare.png",full_page=True); over(pg,"compare")
    pg.goto(BASE+"#/plan/"+cid); pg.wait_for_timeout(1200); pg.screenshot(path=OUT+"/plan.png",full_page=True); over(pg,"plan")
    pg.goto(BASE+"#/saves"); pg.wait_for_timeout(1000); pg.screenshot(path=OUT+"/saves.png",full_page=True); over(pg,"saves")
    pg.goto(BASE+"#/voices/"+cid); pg.wait_for_timeout(1500); pg.screenshot(path=OUT+"/voices.png",full_page=True); over(pg,"voices")
    # reload while roads are still being written
    pg.goto(BASE+"#/own"); pg.wait_for_selector("#ownq"); pg.wait_for_function(D+".ai.checked",timeout=20000)
    pg.fill("#ownq","Should I take a gap year before university?"); pg.click("form.card .btn.primary.big"); pg.wait_for_timeout(250); pg.reload(); pg.wait_for_timeout(2500)
    ok("no stuck half story", pg.evaluate("Object.values("+D+".store.custom).every(k=>!k.streaming && k.paths.length)"))
    # bad links
    for h in ["#/play/nothing/x","#/roads/zzz","#/compare/zzz","#/xyz"]:
        pg.goto(BASE+h); pg.wait_for_timeout(500); ok("bad link shows a way home "+h, pg.locator("a[href='#/']").count()>0 and len(pg.inner_text("main"))>10)
    # corrupt storage
    pg.evaluate("localStorage.setItem('wi4','{not json')"); pg.goto(BASE+"#/"); pg.reload(); pg.wait_for_timeout(2000); ok("corrupt storage still opens", pg.locator(".hero-scene").count()==1)
    b.close()
real=[e for e in errs]
print("page errors",real[:5]); print("FAILS",fails)
