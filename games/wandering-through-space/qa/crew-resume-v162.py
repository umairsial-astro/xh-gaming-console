"""End-to-end crew deck save/restore smoke test using an isolated browser profile.

Run with Python Playwright and its Chromium installed. Set CHROMIUM_BIN for
a local Chromium build. Pass keys, touch, or gl for the desired renderer.
"""
import argparse
import os
import threading
from socketserver import TCPServer
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class LocalServer(ThreadingHTTPServer):
    # Loopback test server needs no reverse DNS lookup in restricted runners.
    def server_bind(self):
        TCPServer.server_bind(self)
        self.server_name = "localhost"
        self.server_port = self.server_address[1]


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
    def observe_world(route):
        response=route.fetch()
        hook='''
const qaBind = SurfaceWorld.prototype.bind;
SurfaceWorld.prototype.bind = function (...args) {
    globalThis.__crewQaWorld = this;
    return qaBind.apply(this, args);
};
'''
        route.fulfill(response=response,body=response.text()+hook)
    page.route('**/src/surface-world-mobile-controls-v149.mjs*',observe_world)
    page.goto(base+'src/')
    pose=page.evaluate("""async()=>{
    const {makeMission,saveSlot}=await import('./state-mars-v119.mjs');
    const {initializeAstraStart}=await import('./new-astra-mission-v151.mjs');
    const {BODIES,positionKm}=await import('./cosmos-data-v160.mjs');
    const {startFlight,engage}=await import('./navigation-flight-v160.mjs');
    const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
    localStorage.setItem('xh.wandering-through-space.v1.settings',JSON.stringify({quality:'low',sound:false}));
    const body=id=>BODIES.find(b=>b.id===id);
    m.astraNavigation=startFlight(body('mars'),positionKm('mars'));
    engage(m.astraNavigation,body('earth'),positionKm('earth'),{speed:10000,warp:1});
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
    def check(area,issued=False):
        page.wait_for_function('area=>{const w=globalThis.__crewQaWorld;return w&&!w.disposed&&!w.overlay&&w.crewDeck?.active&&w.m.crewLocation?.area===area}',arg=area)
        if issued:page.wait_for_function('()=>globalThis.__crewQaWorld.m.crewKits?.includes(100)')
        print('crew',page.evaluate('globalThis.__crewQaWorld.m.crewLocation'),flush=True)
        assert page.locator('#crew-decks,#crew-lift').count()==0
        assert page.locator('#world-pause').is_visible()
        assert page.locator('#world-pack').is_visible()
        if touch:assert page.locator('#joystick').is_visible()
    def pause():
        act('#world-pause','Escape')
        page.locator('#save-mission').wait_for()
        assert page.evaluate('()=>globalThis.__crewQaWorld.disposed')
    def save(slot):
        act('#save-mission');act(f'[aria-label="Save to slot {slot}"]')
        if page.locator('#overwrite').is_visible():act('#overwrite-yes')
        page.locator('#resume').wait_for()
        return page.evaluate('i=>JSON.parse(localStorage.getItem("xh.wandering-through-space.v1.slot."+i))',slot)
    try:
        act('#continue-latest')
        check('suite')
        page.locator('#interaction-text').filter(has_text='suit').wait_for()
        act('#world-interact','e')
        check('suite',issued=True)
        pause()
        slot=save(2)
        print('saved',slot.get('crewLocation'),slot.get('crewKits'))
        assert slot['crewLocation']==pose and slot['crewKits']==[100]
        route=slot['astraNavigation']
        assert route['target']=='earth' and route['route'] and route['coveredKm']>0
        page.wait_for_timeout(500)
        still_paused=save(3)
        assert still_paused['astraNavigation']['route']['t']==route['route']['t']
        act('#resume')
        check('suite',issued=True)
        assert page.locator('#world-interact').is_hidden()
        pause()
        page.reload(wait_until='domcontentloaded')
        act('#continue-latest')
        check('suite',issued=True)
        # Back out through the suite doorway. Esc is now pause everywhere.
        assert not page.locator('#crew-lift,#crew-decks').count()
        if touch:
            rect=page.locator('#joystick').bounding_box()
            px=rect['x']+rect['width']/2
            py=rect['y']+rect['height']/2
            client=page.context.new_cdp_session(page)
            client.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':px,'y':py}]})
            client.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':px,'y':py+36}]})
        else:
            page.keyboard.down('s')
        check('corridor',issued=True)
        if touch:
            client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.keyboard.up('s')
        pause()
        clean=save(3)
        print('corridor save',clean.get('crewLocation'),clean.get('crewKits'))
        assert clean['crewLocation']['area']=='corridor' and clean['crewKits']==[100]
        assert slot['spaceTravel']['anchor']==clean['spaceTravel']['anchor']
        assert clean['astraNavigation']['target']=='earth'
        assert clean['astraNavigation']['route']['t']>route['route']['t']
        assert clean['astraNavigation']['coveredKm']>route['coveredKm']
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
    with LocalServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as playwright:
                verify(playwright, f"http://127.0.0.1:{server.server_port}/", args.mode)
        finally:
            server.shutdown()
