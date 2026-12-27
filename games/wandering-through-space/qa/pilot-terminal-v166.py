"""Exercise the real pilot terminal, physical display and saved route in Chromium.

Use keys, touch or gl. Touch is 844 x 390 browser emulation, not a phone
benchmark. CHROMIUM_BIN selects a local Chromium build. A response-only hook
exposes the constructed world for read-only state and display-projection checks;
all interactions use the shipped UI, keyboard or projected physical screen.
QA_ARTIFACTS optionally selects a directory for two inspection screenshots.
"""
import argparse
import os
import threading
import traceback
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


def verify(playwright, base, mode):
    touch = mode == "touch"
    args = ["--enable-unsafe-swiftshader" if mode == "gl" else "--disable-webgl"]
    print("launching Chromium", mode, flush=True)
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"), args=args)
    page = browser.new_page(viewport={"width": 844 if touch else 960, "height": 390 if touch else 540}, is_mobile=touch, has_touch=touch)
    errors = []
    def page_error(error):
        errors.append(str(error))
        print("page error:", error, flush=True)

    warnings = set()

    def console_message(message):
        text = message.text
        if (message.type in {"warning", "error"} or "context lost" in text.lower()) and text not in warnings:
            warnings.add(text)
            if len(warnings) <= 12:
                print("console", message.type, text[:500], flush=True)

    page.on("pageerror", page_error)
    page.on("console", console_message)
    page.on("crash", lambda _: print("PAGE CRASHED", flush=True))
    page.set_default_timeout(110000 if mode == "gl" else 60000)

    def observe_world(route):
        response = route.fetch()
        hook = """
const qaOriginalBind = SurfaceWorld.prototype.bind;
SurfaceWorld.prototype.bind = function (...args) {
  globalThis.__astraQaWorld = this;
  return qaOriginalBind.apply(this, args);
};
"""
        route.fulfill(response=response, body=response.text() + hook)

    page.route("**/src/surface-world-mobile-controls-v149.mjs*", observe_world)

    def shot(name):
        if os.environ.get("QA_ARTIFACTS"):
            destination = Path(os.environ["QA_ARTIFACTS"])
            destination.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=str(destination / f"pilot-{mode}-{name}.png"), timeout=60000)

    def act(selector):
        if touch:
            page.locator(selector).tap()
        else:
            page.locator(selector).click()

    def ready():
        page.locator('#crash[data-bridge-view="pilot"]').wait_for()
        page.wait_for_function("""() => {
            const w = globalThis.__astraQaWorld;
            return w && !w.disposed && !w.overlay && w.activeAstra() &&
                w._astraPilotVisual?.groups.some(g => g.id === 'control' && g.o.getObjectByName('Bridge live MAIN'));
        }""")

    def seat():
        page.locator('#crash[data-bridge-view="walk"]').wait_for()
        page.wait_for_function('() => globalThis.__astraQaWorld?._carrierView?.deck && !globalThis.__astraQaWorld.overlay')
        page.locator("#interaction-text").filter(has_text="pilot").wait_for()
        if touch:
            act("#world-interact")
        else:
            page.keyboard.press("e")
        ready()

    def physical_point(v):
        return page.evaluate("""async v => {
            const T = await import('./vendor/three/three.module.min.js');
            const w = globalThis.__astraQaWorld;
            const control = w._astraPilotVisual.groups.find(g => g.id === 'control').o;
            const screen = control.getObjectByName('Bridge live MAIN');
            screen.updateWorldMatrix(true, false);
            w.camera.updateWorldMatrix(true, false);
            const p = screen.localToWorld(new T.Vector3(0,
                (v - .5) * screen.geometry.parameters.height, 0)).project(w.camera);
            const r = w.stage.host.getBoundingClientRect();
            return {x: r.left + (p.x + 1) * r.width / 2,
                    y: r.top + (1 - p.y) * r.height / 2};
        }""", v)

    def tap_display(v):
        p = physical_point(v)
        assert 0 < p["x"] < page.viewport_size["width"], p
        assert 0 < p["y"] < page.viewport_size["height"], p
        if touch:
            page.touchscreen.tap(p["x"], p["y"])
        else:
            page.mouse.click(p["x"], p["y"])

    def open_physical():
        page.wait_for_function("() => !globalThis.__astraQaWorld._astraDisplayFocus")
        tap_display(.5)
        page.wait_for_function("() => globalThis.__astraQaWorld._astraDisplayFocus === 'MAIN'")
        page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        assert page.locator('#world-interact').is_hidden()
        shot("main-focused")
        tap_display(.9)
        page.locator("#astra-navigation").wait_for()
        page.locator("#scale").wait_for()
        bounds=page.locator('#state').evaluate("""node => {
            const root=node.getRootNode(),rect=selector=>{
                const r=root.querySelector(selector).getBoundingClientRect();
                return {x:r.x,y:r.y,right:r.right,bottom:r.bottom};
            };
            return {shell:rect('section'),header:rect('header'),left:rect('aside'),
                right:rect('article'),footer:rect('footer'),
                controls:[...root.querySelectorAll('footer button')].map(n=>{
                    const r=n.getBoundingClientRect();return {x:r.x,right:r.right,y:r.y,bottom:r.bottom};
                })};
        }""")
        for name in ['header','left','right','footer']:
            r=bounds[name];box=bounds['shell']
            assert r['x']>=box['x'] and r['right']<=box['right'],bounds
            assert r['y']>=box['y'] and r['bottom']<=box['bottom'],bounds
        assert bounds['header']['bottom']<=bounds['left']['y'],bounds
        assert bounds['header']['bottom']<=bounds['right']['y'],bounds
        assert bounds['left']['bottom']<=bounds['footer']['y'],bounds
        assert bounds['right']['bottom']<=bounds['footer']['y'],bounds
        assert bounds['left']['right']<bounds['right']['x'],bounds
        for previous,current in zip(bounds['controls'],bounds['controls'][1:]):
            assert previous['right']<=current['x'] or previous['bottom']<=current['y'],bounds
        shot("terminal")
        print("physical MAIN header opens pilot terminal", flush=True)

    def reopen():
        if not touch:
            page.keyboard.press("n")
            return
        # Engagement turns the seated camera toward the window. Drag back
        # to the panel and use its actual hit area, without a keyboard.
        dx, dy = page.evaluate("""() => {
            const w = globalThis.__astraQaWorld, q = w.m.astraFlight;
            const k = .003 * w.settings.sensitivity;
            return [q.lookYaw / k, -q.lookPitch / k];
        }""")
        if abs(dx) + abs(dy) > 2:
            client = page.context.new_cdp_session(page)
            try:
                for kind, x, y in [("touchStart",710,275), ("touchMove",710+dx,275+dy)]:
                    client.send("Input.dispatchTouchEvent", {"type":kind,"touchPoints":[{"x":x,"y":y}]})
                client.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
            finally:
                client.detach()
            page.wait_for_function("""() => {
                const q = globalThis.__astraQaWorld.m.astraFlight;
                return Math.hypot(q.lookYaw, q.lookPitch) < .03;
            }""")
            page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        open_physical()

    def pause():
        act("#world-pause")
        page.locator("#save-mission").wait_for()
        assert page.locator("#astra-navigation").count() == 0

    def save(slot):
        act("#save-mission")
        act(f'[aria-label="Save to slot {slot}"]')
        page.locator("#resume").wait_for()
        return page.evaluate("i => JSON.parse(localStorage.getItem('xh.wandering-through-space.v1.slot.' + i))", slot)

    try:
        print("loading seed modules", flush=True)
        page.goto(base + "src/")
        page.evaluate("""async () => {
            const {makeMission, saveSlot} = await import('./state-mars-v119.mjs');
            const {initializeAstraStart} = await import('./new-astra-mission-v151.mjs');
            const mission = initializeAstraStart({...makeMission(), pendingAstraStart: true});
            localStorage.clear();
            localStorage.setItem('xh.wandering-through-space.v1.settings',
                JSON.stringify({quality: 'low', camera: 'first-person', sound: false}));
            if (!saveSlot(localStorage, 1, mission).ok) throw Error('Could not seed pilot scenario');
        }""")
        print("loading mission entry", flush=True)
        page.goto(base, wait_until="domcontentloaded")
        act("#continue-latest")
        print("continue selected", flush=True)
        seat()
        print("pilot ready", flush=True)
        assert not page.locator("#crew-lift,#astra-nav").count()
        assert page.locator("#astra-speed-control").is_hidden()
        assert page.locator("#astra-cruise-hold").is_hidden()
        open_physical()

        if mode == "gl":
            act("#precision")
            page.wait_for_function("() => globalThis.__astraQaWorld.m.astraFlight.precision === true")
            assert page.locator("#precision").get_attribute("aria-pressed") == "true"
            act("#precision")
            page.wait_for_function("() => globalThis.__astraQaWorld.m.astraFlight.precision === false")
            assert page.locator("#precision").get_attribute("aria-pressed") == "false"
            print("physical console precision toggle on/off", flush=True)
        page.locator("#scale").select_option("3")
        page.wait_for_function("() => globalThis.__astraQaWorld.m.astraFlight.speedScale === 3")
        act("#hold")
        ready()
        page.wait_for_function("""() => {
            const q = globalThis.__astraQaWorld.m.astraFlight;
            return q.cruiseHold && Math.hypot(...q.velocityGameMps) > 1;
        }""")
        print("mounted console changes throttle and resumes local cruise", flush=True)

        reopen()
        page.locator("#astra-navigation").wait_for()
        assert page.locator("#scale").input_value() == "3"
        page.wait_for_function("() => !globalThis.__astraQaWorld.m.astraFlight.cruiseHold")
        print("Reopened seated terminal; entering console releases cruise", flush=True)
        page.locator("#target").select_option("earth")
        page.locator("#speed").fill("10000")
        page.locator("#warp").fill("1")
        act("#go")
        # The station owns the route, so engagement returns to the cockpit.
        ready()
        page.wait_for_function("() => globalThis.__astraQaWorld.m.astraNavigation.coveredKm > 0")
        reopen()
        page.locator("#plotTitle").filter(has_text="Course").wait_for()
        t = page.evaluate("() => globalThis.__astraQaWorld.m.astraNavigation.route.t")
        page.wait_for_function("t => globalThis.__astraQaWorld.m.astraNavigation.route.t > t", arg=t)
        assert page.locator("#course").evaluate("c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(x => x > 180)")
        act("#back")
        ready()
        pause()
        saved = save(2)
        route = saved["astraNavigation"]
        assert route["target"] == "earth" and route["route"]
        assert route["speed"] == 10000 and route["warp"] == 1 and route["coveredKm"] > 0
        assert saved["astraFlight"]["speedScale"] == 3
        paused_t = page.evaluate("() => globalThis.__astraQaWorld.m.astraNavigation.route.t")
        page.wait_for_timeout(500)
        assert page.evaluate("() => globalThis.__astraQaWorld.m.astraNavigation.route.t") == paused_t
        print("active route saved; resume in-memory pilot", flush=True)
        act("#resume")
        ready()
        print("in-memory pilot resumed", flush=True)
        page.wait_for_function("t => globalThis.__astraQaWorld.m.astraNavigation.route.t > t", arg=route["route"]["t"])
        print("resumed course clock advancing", flush=True)
        pause()
        print("starting fresh saved-game reload", flush=True)
        page.reload(wait_until="domcontentloaded")
        act("#continue-latest")
        page.locator('#crash[data-bridge-view="walk"]').wait_for()
        assert page.evaluate("() => globalThis.__astraQaWorld.m.astraFlight.active") is False
        seat()
        print("saved route loaded and pilot reactivated", flush=True)
        restored = page.evaluate("() => ({nav: globalThis.__astraQaWorld.m.astraNavigation, anchor: globalThis.__astraQaWorld.m.spaceTravel.anchor, scale: globalThis.__astraQaWorld.m.astraFlight.speedScale})")
        assert restored["nav"]["target"] == route["target"]
        assert restored["nav"]["route"]["t"] >= route["route"]["t"]
        assert restored["nav"]["coveredKm"] >= route["coveredKm"]
        assert restored["nav"]["speed"] == route["speed"]
        assert restored["nav"]["warp"] == route["warp"]
        assert restored["anchor"] == saved["spaceTravel"]["anchor"]
        assert restored["scale"] == 3
        # The course turns the pilot toward the forward window.
        reopen()
        page.locator("#plotTitle").filter(has_text="Course").wait_for()
        assert page.locator("#speed").input_value() == "10000"
        # Local cruise takes over from a moving saved course.
        act("#hold")
        ready()
        page.wait_for_function("""() => {
            const {astraFlight:q,astraNavigation:f} = globalThis.__astraQaWorld.m;
            return q.cruiseHold && !f.route && Math.hypot(...q.velocityGameMps) > 12 &&
                   Math.hypot(...f.velocity) > 0 && Math.hypot(...f.velocity) <= .601;
        }""")
        assert page.locator("#world-interact").is_disabled()
        reopen()
        act("#back")
        ready()
        page.wait_for_function("() => Math.hypot(...globalThis.__astraQaWorld.m.astraFlight.velocityGameMps) <= 12")
        if touch:
            act("#world-interact")
        else:
            page.keyboard.press("e")
        page.locator('#crash[data-bridge-view="walk"]').wait_for()

        def parked():
            return page.evaluate("""() => {
                const {astraFlight:q,astraNavigation:f,astraWorldPose:pose} = globalThis.__astraQaWorld.m;
                return {active:q.active,local:q.velocityGameMps,world:f.velocity,pose:pose.velocityKmS,
                        position:f.position,km:f.coveredKm,phase:f.phase};
            }""")
        stopped = parked()
        assert not stopped["active"] and stopped["phase"] == "Parked", stopped
        assert stopped["local"] == stopped["world"] == stopped["pose"] == [0,0,0], stopped
        page.wait_for_timeout(1200)
        assert parked() == stopped, (parked(), stopped)
        pause()
        saved = save(3)
        assert saved["astraNavigation"]["position"] == stopped["position"]
        page.reload(wait_until="domcontentloaded")
        act("#continue-latest")
        page.locator('#crash[data-bridge-view="walk"]').wait_for()
        page.wait_for_function('() => globalThis.__astraQaWorld?._carrierView?.deck && !globalThis.__astraQaWorld.overlay')
        assert parked() == stopped, (parked(), stopped)
        print("parked after cruise takeover, crew walk and reload", flush=True)
        assert not errors, errors
        print("PASS", mode, "physical panel, throttle, cruise, active course pause/save/reload, parking", flush=True)
    except Exception:
        traceback.print_exc()
        raise
    finally:
        print("page errors", errors, flush=True)
        try:
            shot("last-state")
        except Exception as error:
            print("last-state screenshot unavailable:", error, flush=True)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["keys", "touch", "gl"])
    cli = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    handler = partial(QuietHandler, directory=str(root))
    with LocalServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            print("starting Playwright", flush=True)
            with sync_playwright() as playwright:
                verify(playwright, f"http://127.0.0.1:{server.server_port}/", cli.mode)
        finally:
            server.shutdown()
