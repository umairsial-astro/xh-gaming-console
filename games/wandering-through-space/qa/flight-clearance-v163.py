"""Flight computer input smoke test. Requires Python Playwright and Chromium."""
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def verify(p, base, touch):
    mode = "touch chart" if touch else "desktop WebGL"
    args = ["--disable-webgl" if touch else "--enable-unsafe-swiftshader"]
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_BIN"), args=args)
    try:
        width, height = (844, 390) if touch else (960, 540)
        page = browser.new_page(viewport={"width": width, "height": height},
                                is_mobile=touch, has_touch=touch)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.set_default_timeout(90000)
        page.goto(base + "src/")
        page.evaluate("""async()=>{
          document.head.insertAdjacentHTML('beforeend','<meta name="viewport" content="width=device-width, initial-scale=1">');
          const {openNavigation}=await import('./navigation-v160.mjs');
          const {startFlight,release}=await import('./navigation-flight-v160.mjs');
          const {BODIES,positionKm}=await import('./cosmos-data-v160.mjs');
          const mars=BODIES.find(b=>b.id==='mars');
          const f=startFlight(mars,positionKm('mars'));
          release(f);
          f.velocity=[0,0,-300000];
          window.mission={astraNavigation:f};
          openNavigation({mission});
        }""")
        state = page.locator("#state")
        state.filter(has_text="Clearance hold").wait_for()
        assert page.locator("#view").evaluate("c=>!!c.getContext('webgl2')") == (not touch)
        assert page.evaluate("innerWidth") == width
        assert page.evaluate("mission.astraNavigation.velocity.every(v=>v===0)")
        print(mode, state.inner_text())
        if touch:
            box = page.locator('[data-code="KeyS"]').bounding_box()
            x, y = box["x"] + box["width"]/2, box["y"] + box["height"]/2
            assert 0 < x < width and 0 < y < height
            session = page.context.new_cdp_session(page)
            session.send("Input.dispatchTouchEvent", {"type": "touchStart",
                         "touchPoints": [{"x": x, "y": y}]})
        else:
            page.keyboard.down("s")
        state.filter(has_text="Reverse").wait_for()
        page.wait_for_function("Math.hypot(...mission.astraNavigation.velocity)>25")
        if touch:
            session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.keyboard.up("s")
        state.filter(has_text="Manual coast").wait_for()
        page.locator("#target").select_option("earth")

        def press(selector):
            button = page.locator(selector)
            button.tap() if touch else button.click()

        press("#go")
        page.wait_for_function("mission.astraNavigation.route && mission.astraNavigation.boost")
        print(mode, state.inner_text())
        # Software WebGL can advance at much less than real time under load.
        page.wait_for_function("!!mission.astraNavigation.lock", timeout=300000)
        print(mode, state.inner_text())
        assert "Earth · Station keeping" in state.inner_text()
        assert page.evaluate("mission.astraNavigation.lock==='earth' && !mission.astraNavigation.boost")
        press("#back")
        assert page.locator("#astra-navigation").count() == 0
        assert not errors, errors
        print("PASS", mode)
    finally:
        browser.close()


if __name__ == "__main__":
    handler = partial(Handler, directory=str(Path(__file__).resolve().parents[1]))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                for touch in [True, False]:
                    verify(p, f"http://127.0.0.1:{server.server_port}/", touch)
        finally:
            server.shutdown()
