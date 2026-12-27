"""End-to-end bridge and hall smoke test using an isolated browser profile.

Run with Python Playwright and its Chromium installed. Set CHROMIUM_BIN for
a local Chromium build. Pass keys, touch, or gl for the desired renderer.
"""
import argparse
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from socketserver import TCPServer

from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class LocalServer(ThreadingHTTPServer):
    def server_bind(self):
        TCPServer.server_bind(self)
        self.server_name = 'localhost'
        self.server_port = self.server_address[1]


def verify(p, base, mode):
    touch = mode == "touch"
    args = ["--enable-unsafe-swiftshader" if mode == "gl" else "--disable-webgl"]
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"), args=args)
    page=b.new_page(viewport={'width':844 if touch else 960,'height':390 if touch else 540},is_mobile=touch,has_touch=touch)
    errs=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    page.on('console',lambda m:print('console',m.text[:130]) if m.type=='error' else None)
    page.set_default_timeout(110000)
    output = os.environ.get('ASTRA_QA_OUTPUT')
    def snapshot(name):
        if output:
            destination = Path(output)
            destination.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(destination / f'bridge-{mode}-{name}.png'),timeout=10000)
    def observe_world(route):
        response = route.fetch()
        hook = '''
const qaBind = SurfaceWorld.prototype.bind;
SurfaceWorld.prototype.bind = function (...args) {
    globalThis.__crewQaWorld = this;
    return qaBind.apply(this, args);
};
'''
        route.fulfill(response=response, body=response.text()+hook)
    page.route('**/src/surface-world-mobile-controls-v149.mjs*', observe_world)
    page.goto(base+'src/')
    def act(selector):
        if touch:page.locator(selector).tap()
        else:page.locator(selector).click()
    def seed(x,z,yaw):
        page.evaluate("""async ([x,z,yaw])=>{
        const {makeMission,saveSlot}=await import('./state-mars-v119.mjs');
        const {initializeAstraStart}=await import('./new-astra-mission-v151.mjs');
        const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
        localStorage.clear();
        localStorage.setItem('xh.wandering-through-space.v1.settings',JSON.stringify({quality:'low',sound:false}));
        Object.assign(m.carrierVisit,{x,z,yaw,pitch:0});
        m.player.yawRad=m.player.bodyYawRad=yaw;
        if(!saveSlot(localStorage,1,m).ok)throw Error("save");
        }""",[x,z,yaw])
        page.goto(base,wait_until='domcontentloaded')
        act('#continue-latest')
        page.locator('#crash[data-bridge-view=walk]').wait_for()
        page.wait_for_function('() => {const w=globalThis.__crewQaWorld;return w&&!w.disposed&&!w.overlay&&!!w._carrierView?.deck}')
    def normal_controls():
        assert page.locator('#crew-decks,#crew-lift').count()==0
        assert page.locator('#world-pause').is_visible()
        assert page.locator('#world-pack').is_visible()
        if touch:assert page.locator('#joystick').is_visible()
        assert page.evaluate('() => !globalThis.__crewQaWorld.overlay')
    def walk(code,condition,strength=36):
        if touch:
            rect=page.locator('#joystick').bounding_box()
            x=rect['x']+rect['width']/2
            y=rect['y']+rect['height']/2
            client=page.context.new_cdp_session(page)
            dx,dy={'w':(0,-strength),'s':(0,strength),'a':(-strength,0),'d':(strength,0)}[code]
            for kind,px,py in [('touchStart',x,y),('touchMove',x+dx,y+dy)]:
                client.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':px,'y':py}]})
        else:page.keyboard.down(code)
        try:
            page.wait_for_function('() => { const p=globalThis.__crewQaWorld.m.crewLocation; return '+condition+'; }')
        finally:
            if touch:
                client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                client.detach()
            else:page.keyboard.up(code)
    def landed():
        page.wait_for_function("() => globalThis.__crewQaWorld.m.crewLocation?.lift?.phase==='landed'")
    def align_passage(axis,target):
        pulse=120
        for attempt in range(20):
            pose=page.evaluate('globalThis.__crewQaWorld.m.crewLocation')
            assert pose['area']=='passage',pose
            error=target-pose[axis]
            if abs(error)<.22:
                print('keyboard aligned with doorway',axis,pose[axis],flush=True)
                return
            key=('d' if error>0 else 'a') if axis=='x' else ('s' if error>0 else 'w')
            page.keyboard.press(key,delay=pulse)
            after=page.evaluate('globalThis.__crewQaWorld.m.crewLocation')
            assert after and after['area']=='passage',('keyboard alignment crossed native threshold',after)
            moved=abs(after[axis]-pose[axis])
            if moved<.002:pulse=min(400,pulse*2)
            elif moved>.35:pulse=max(60,pulse//2)
        raise AssertionError(('real-key doorway alignment',axis,pose))
    try:
        seed(12,1.1,3.14159)
        assert not page.locator('#crew-lift,#astra-nav').count()
        page.locator('#interaction-text').filter(has_text='navigation desk').wait_for()
        print('desk reached',flush=True)
        snapshot('desk')
        if touch:act('#world-interact')
        else:page.keyboard.press('e')
        page.locator('#state').filter(has_text='Mars').wait_for()
        page.locator('#target').select_option('earth')
        page.locator('#speed').fill('300000')
        act('#go')
        page.locator('#error').filter(has_text='299792').wait_for()
        page.locator('#speed').fill('10000')
        page.locator('#warp').fill('100')
        act('#go')
        page.locator('#plotTitle').filter(has_text='Course').wait_for()
        page.wait_for_timeout(800)
        print(page.locator('#summary').inner_text(),flush=True)
        snapshot('computer')
        assert 'Flown  0 km' not in page.locator('#summary').inner_text()
        assert page.locator('#course').evaluate('c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(x=>x>180)')
        act('#back')
        page.goto(base+'src/')
        seed(3.2,0,0)
        page.keyboard.press('h')
        assert page.evaluate('() => !globalThis.__crewQaWorld.m.crewLocation')
        normal_controls()
        if not touch:
            # Use the native posture control for deliberate keyboard steering
            # through the narrow passage; collision boundaries remain active.
            page.keyboard.press('c')
            page.wait_for_function("() => {const w=globalThis.__crewQaWorld;return w.m.player.stance==='crouch'&&w.camera.position.y<1.4}")
        walk('w',"p?.area==='passage'")
        normal_controls()
        walk('w',"p?.area==='passage' && p.z < "+('-2.86' if touch else '-2.65'),strength=12)
        if not touch:align_passage('z',-2.92)
        print('pressure passage reached',flush=True)
        snapshot('passage')
        walk('a',"p?.area==='lift'")
        walk('a',"p?.area==='lift' && p.lift.phase!=='boarding'")
        page.wait_for_function("() => {const p=globalThis.__crewQaWorld.m.crewLocation;return p?.lift?.phase==='moving'&&p.lift.progress>.08}")
        normal_controls()
        act('#world-pause')
        act('#save-mission')
        act('[aria-label="Save to slot 2"]')
        saved_slot=page.evaluate("JSON.parse(localStorage.getItem('xh.wandering-through-space.v1.slot.2'))")
        saved=saved_slot['crewLocation']
        assert saved['area']=='lift' and saved['lift']['phase']=='moving',saved
        if not touch:assert saved_slot['player']['stance']=='crouch',saved_slot['player']
        page.reload(wait_until='domcontentloaded')
        act('#continue-latest')
        page.wait_for_function("() => globalThis.__crewQaWorld?.crewDeck?.active&&globalThis.__crewQaWorld.m.crewLocation?.area==='lift'")
        restored=page.evaluate('globalThis.__crewQaWorld.m.crewLocation')
        assert restored['index']==4 and restored['lift']['from']=='lower',restored
        assert restored['lift']['progress']>=saved['lift']['progress'],(saved,restored)
        landed()
        walk('a',"p?.area==='hall'")
        print('walked passage, resumed vertical lift, entered hall',flush=True)
        snapshot('hall')
        normal_controls()
        walk('d',"p?.area==='lift'")
        walk('d',"p?.area==='lift' && p.lift.phase!=='boarding'")
        landed()
        walk('d',"p?.area==='passage'")
        walk('d',"p?.area==='passage' && p.x > 3.15")
        if not touch:align_passage('x',3.2)
        walk('s',"!p && !globalThis.__crewQaWorld.overlay")
        normal_controls()
        if not touch:
            page.keyboard.press('c')
            page.wait_for_function("() => globalThis.__crewQaWorld.m.player.stance==='stand'")
        assert not errs,errs
        print('PASS',mode)
    except BaseException:
        snapshot('failure')
        raise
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
