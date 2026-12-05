"""Chromium acceptance with actual workers. Optional URL switches to anonymous production."""
import functools
import http.server
import json
import os
import shutil
import subprocess
import threading
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

out=Path("out")
out.mkdir(exist_ok=True)
public=os.getenv("PUBLIC_URL")
if not public:
    http=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory="web"))
    threading.Thread(target=http.serve_forever,daemon=True).start()
url=public or f"http://127.0.0.1:{http.server_port}/"
def replay(page):
    with page.expect_download() as result:
        page.locator("#evidence").click()
    file=out/"report.json"
    shutil.copy(result.value.path(),file)
    subprocess.run(["node","scripts/replay.mjs",str(file)],check=True)
    return json.loads(file.read_text())

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROME"))
    page=b.new_page(viewport=dict(width=1360,height=980))
    errors=[]
    page.on("pageerror",lambda err:errors.append(str(err)))
    q=lambda id:page.locator("#"+id)
    click=lambda id:q(id).click()
    button=lambda name:page.get_by_role("button",name=name,exact=True).click()
    def ready(text):
        expect(q("live")).to_contain_text("WASM",timeout=31000)
        expect(q("verdict")).to_have_text(text)
    def case(name,text="Valid"):
        q("experiment").select_option(name)
        ready(text)
    def shot(name):
        page.evaluate("window.scrollTo(0,0)")
        page.screenshot(path=str(out/(name+".png")))
    page.goto(url)
    ready("Valid")
    expect(q("measure")).to_have_text("4.00 mm")
    shot("Motor")
    q("view").screenshot(path=str(out/"viewport.png"))
    times=page.evaluate("""() => {
      const values=[];
      for(let i=0;i<35;i++){
        const t=performance.now();document.querySelector('#poses button').click();
        if(i>=5)values.push(performance.now()-t)
      }
      return {measure:'synchronous view refresh including DOM, excluding compositing',warmup:5,ms:values,agent:navigator.userAgent,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio}
    }""")
    (out/"render.json").write_text(json.dumps(times))
    button("Narrow 5 mm")
    ready("Invalid")
    expect(q("measure")).to_have_text("1.50 mm")
    expect(q("context")).to_contain_text("2 new violations")
    shot("Narrow")
    click("reset")
    q("x").fill("-1")
    click("run")
    ready("Valid")
    click("verify")
    expect(q("report")).to_contain_text("Verified 2")
    r=replay(page)
    assert [s["parent"] for s in r["states"]]==[None,0,0]
    q("piece").select_option("Motor")
    click("slice")
    expect(q("trace")).to_contain_text("loops=1")
    with page.expect_download() as svg:
        click("blueprint")
    assert "<svg" in svg.value.path().read_text()
    click("share")
    share=page.url
    page.reload()
    ready("Valid")
    expect(q("x")).to_have_value("-1")
    expect(q("trace")).to_contain_text("loops=1")
    click("omit")
    ready("Valid")
    expect(q("omit")).to_have_text("Restore Motor")
    assert replay(page)["comparison"]["removed"] == ["Motor"]
    click("omit")
    ready("Valid")
    case("drum")
    button("Inject OPEN_DOOR")
    expect(q("context")).to_contain_text("DOOR_OPEN · mask 0",timeout=31000)
    shot("Interlock")
    click("back")
    expect(q("context")).to_contain_text("HEATING · OK · mask 2")
    click("next")
    click("verify")
    expect(q("report")).to_contain_text("C/WASM frames",timeout=31000)
    replay(page)
    for width in [320,390,768,912,1360]:
        page.set_viewport_size(dict(width=width,height=960))
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        if width==390:shot("Mobile")
    case("agent","Invalid")
    expect(q("context")).to_contain_text("transaction.rejected")
    button("Revision")
    ready("Valid")
    replay(page)
    shot("Agent")
    case("boundary","Inconclusive")
    expect(q("context")).to_contain_text("no penetration")
    q("eps").fill("0.000001")
    click("run")
    ready("Numerical failure")
    case("reed")
    expect(q("context")).to_contain_text("ADD")
    click("next")
    expect(q("context")).to_contain_text("STORE")
    q("quick").locator("input").set_input_files("web/reed.json")
    expect(q("context")).to_contain_text("Imported")
    case("field")
    expect(q("context")).to_contain_text("Meep")
    q("w").fill("55")
    click("run")
    ready("Valid")
    expect(q("context")).to_contain_text("No solver")
    for k in ["pcb","bracket","vent","bearing","case"]:
        case(k)
    assert not errors,errors
    print("PASS",b.version,url,"11 templates, workers, fit, branch, replay, exports, runtime, 5 viewport widths")
