"""Run with Playwright and Chromium. CHROMIUM_BIN optionally selects a local Chromium."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright


def run(browser, base, touch):
    page = browser.new_page(viewport={"width":844 if touch else 1100,"height":390 if touch else 640},
                            is_mobile=touch, has_touch=touch)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.goto(base+"src/")
    page.evaluate("""async()=>{
      document.head.insertAdjacentHTML('beforeend','<meta name="viewport" content="width=device-width, initial-scale=1">');
      const {openNavigation}=await import('./navigation-v160.mjs');
      const {BODIES,positionKm,makeGlobe}=await import('./cosmos-v160.mjs');
      const {startFlight}=await import('./navigation-flight-v160.mjs');
      window.openAt=id=>{
        const body=BODIES.find(b=>b.id===id);
        openNavigation({mission:{astraNavigation:startFlight(body,positionKm(id))}});
      };
      const T=await import('../vendor/three/three.module.min.js');
      const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true});
      renderer.setSize(192,160);
      const camera=new T.PerspectiveCamera(45,1.2,.1,30);
      camera.position.z=3.8;
      const scene=new T.Scene();
      scene.add(new T.AmbientLight(0xffffff,2));
      const pixels=new Uint8Array(192*160*4);
      const gl=renderer.getContext();
      window.check=async id=>{
        const g=makeGlobe(id);
        scene.add(g);
        if(!BODIES.find(b=>b.id===id).region){
          const surface=g.children[0].children[0];
          for(let i=0;i<300&&!surface.material.map?.image?.width;i++)
            await new Promise(r=>setTimeout(r,50));
          if(!surface.material.map?.image?.width)throw Error(id+' missing texture');
        }
        g.update(123456);renderer.render(scene,camera);
        gl.readPixels(0,0,192,160,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        const colors=new Set();
        for(let i=0;i<pixels.length;i+=4)colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2]);
        if(colors.size<10)throw Error(id+' flat render');
        g.dispose();
        return colors.size;
      };
    }""")
    for name in "mercury venus earth mars jupiter saturn uranus neptune sol moon main-belt trojans-l4 trojans-l5 kuiper oort".split():
        print(touch,name,page.evaluate("id=>check(id)",name))
    page.evaluate("openAt('venus')")
    page.locator("#state").filter(has_text="Venus").wait_for()
    assert "retrograde" in page.locator("#info").inner_text()
    def press(selector):
        control = page.locator(selector)
        control.tap() if touch else control.click()
    press("#layer")
    assert page.locator("#layer").inner_text()=="Show weather"
    press("#layer")
    page.locator("#target").select_option("mercury")
    assert page.locator("#layer").is_hidden()
    page.locator("#target").select_option("kuiper")
    assert "illustrative" in page.locator("#info").inner_text()
    press("#back")
    assert page.locator("#astra-navigation").count()==0
    assert not errors, errors
    page.close()
    print("PASS", "touch" if touch else "desktop")


if __name__=="__main__":
    root=Path(__file__).resolve().parents[1]
    with ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"),args=["--enable-unsafe-swiftshader"])
            for touch in (True,False):
                run(browser,f"http://127.0.0.1:{server.server_port}/",touch)
            browser.close()
        server.shutdown()
