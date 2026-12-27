"""End-to-end crew deck save/restore smoke test using an isolated browser profile.

Run with Python Playwright and its Chromium installed. Set CHROMIUM_BIN for
a local Chromium build. Pass keys, touch, or gl for the desired renderer.
"""
import argparse
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(p, base, mode):
    touch = mode == "touch"
    args = ["--enable-unsafe-swiftshader" if mode == "gl" else "--disable-webgl"]
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"), args=args)
    page=b.new_page(viewport={'width':844 if touch else 960,'height':390 if touch else 540},is_mobile=touch,has_touch=touch)
    errs=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    page.on('console',lambda m:print('console',m.text[:130]) if m.type=='error' else None)
    page.set_default_timeout(110000)
    page.goto(base+'src/')
    pose=page.evaluate("""async()=>{
    const {makeMission,saveSlot}=await import('./state-mars-v119.mjs');
    const {initializeAstraStart}=await import('./new-astra-mission-v151.mjs');
    const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
    localStorage.setItem('xh.wandering-through-space.v1.settings',JSON.stringify({quality:'low',sound:false}));
    m.crewLocation={version:1,area:'suite',index:3,room:100,x:.6,z:-1.9,yaw:-.25,pitch:.62};
    if(!saveSlot(localStorage,1,m).ok)throw Error('save');
    return m.crewLocation;
    }""")
    page.goto(base,wait_until='domcontentloaded')
    def act(selector,key=None):
        print('action',selector)
        if touch:page.locator(selector).tap()
        elif key:page.keyboard.press(key)
        else:page.locator(selector).click()
    def check(label):
        page.locator('#crew-decks output').filter(has_text=label).wait_for()
        print(page.locator('#crew-decks output').inner_text())
        assert page.locator('#crew-decks').count()==1
        assert page.evaluate("""()=>{const [a,b]=['output','.actions'].map(s=>document.querySelector('#crew-decks '+s).getBoundingClientRect());return a.right<b.left&&b.right<=innerWidth&&b.bottom<=innerHeight}""")
    def pause():
        act('#crew-decks .pause','p')
        page.locator('#save-mission').wait_for()
        assert page.locator('#crew-decks').count()==0
    def save(slot):
        act('#save-mission');act(f'[aria-label="Save to slot {slot}"]')
        page.locator('#resume').wait_for()
        return page.evaluate('i=>JSON.parse(localStorage.getItem("xh.wandering-through-space.v1.slot."+i))',slot)
    try:
        act('#continue-latest')
        check('SUITE 100')
        page.locator('#crew-decks .use').wait_for()
        act('#crew-decks .use','e')
        check('Kit issued')
        pause()
        slot=save(2)
        print('saved',slot.get('crewLocation'),slot.get('crewKits'))
        assert slot['crewLocation']==pose and slot['crewKits']==[100]
        act('#resume')
        check('Kit issued')
        assert page.locator('#crew-decks .use').is_hidden()
        pause()
        page.reload(wait_until='domcontentloaded')
        act('#continue-latest')
        check('Kit issued')
        act('#crew-decks .back','Escape')
        page.locator('#crew-lift').wait_for()
        act('#world-pause','Escape')
        page.locator('#save-mission').wait_for()
        clean=save(3)
        assert 'crewLocation' not in clean and clean['crewKits']==[100]
        assert slot['spaceTravel']['anchor']==clean['spaceTravel']['anchor']
        assert not errs,errs
        print('PASS',mode)
    finally:
        print('errors',errs)
        b.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["keys", "touch", "gl"])
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                verify(playwright, f"http://127.0.0.1:{server.server_port}/", args.mode)
        finally:
            server.shutdown()
