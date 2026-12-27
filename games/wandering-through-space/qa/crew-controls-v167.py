"""Real-input continuity across the native Astra bridge and connected crew deck.

Run keys, touch (844 x 390 emulation), or gl. All movement uses keyboard or
Chromium touch events delivered to the original game controls. The response
hook only exposes observations; it never places the actor or calls a controller.
CHROMIUM_BIN selects a local Chromium. QA_ARTIFACTS optionally retains evidence.
"""
import argparse
import json
import math
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from socketserver import TCPServer

from playwright.sync_api import sync_playwright


class LocalServer(ThreadingHTTPServer):
    def server_bind(self):
        TCPServer.server_bind(self)
        self.server_name = "localhost"
        self.server_port = self.server_address[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


OBSERVE = """() => {
    const w = globalThis.__crewQaWorld, draw = globalThis.__crewQaDraw;
    const v = w.crewDeck?.view, native = w.m.carrierVisit;
    const pose = v?.pose || {x:native.x,y:0,z:native.z,yaw:native.yaw,pitch:native.pitch};
    const visible = id => {
        const e = document.getElementById(id);
        return !!e && !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    };
    return {
        pose, area:w.m.crewLocation?.area || 'native', crew:w.m.crewLocation || null,
        renderer:w.stage.mode,
        overlay:w.overlay, input:w.input(), joystick:w.joystick,
        captured:w.joystick !== null && document.getElementById('joystick').hasPointerCapture(w.joystick),
        lock:document.pointerLockElement?.id || null,
        camera:{same:draw?.camera === w.camera, fov:draw?.camera.fov,
            xyz:draw?.camera.position.toArray(), preference:w.settings.camera},
        source:!!w.player.userData.userRig, actor:w.player.uuid, actorVisible:w.player.visible,
        actorInScene:!!w.player.parent && w.player.parent === w.activeScene(),
        audio:{ready:w.audio.ready,state:w.audio.ctx?.state,events:w.audio.events,
            context:w.audio.contextKey,walking:w.audio.walking},
        settings:{sensitivity:w.settings.sensitivity,invertY:w.settings.invertY},
        stance:w.m.player.stance,
        hud:Object.fromEntries(['world-pause','world-pack','world-map','posture-control',
            'touch-controls','joystick','mobile-view-control'].map(id=>[id,visible(id)]))
    };
}"""


def verify(p, base, mode):
    touch = mode == "touch"
    args = ["--enable-unsafe-swiftshader" if mode == "gl" else "--disable-webgl"]
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"), args=args)
    page = browser.new_page(viewport={"width":844 if touch else 960,"height":390 if touch else 540},
                            is_mobile=touch,has_touch=touch)
    page.set_default_timeout(110000 if mode == "gl" else 60000)
    errors, records, warnings = [], {}, set()
    page.on("pageerror",lambda error:(errors.append(str(error)),print("pageerror",error,flush=True)))
    page.on("crash",lambda:(errors.append("page crashed"),print("page crashed",flush=True)))
    def console(message):
        if message.type in ("error","warning") and message.text not in warnings and len(warnings)<12:
            warnings.add(message.text)
            print("console",message.type,message.text[:250],flush=True)
    page.on("console",console)
    destination = Path(os.environ["QA_ARTIFACTS"]) if os.environ.get("QA_ARTIFACTS") else None
    if destination:destination.mkdir(parents=True,exist_ok=True)
    def screenshot(label):
        if destination:page.screenshot(path=str(destination/f"crew-controls-{mode}-{label}.png"),timeout=10000)
    def observe_world(route):
        response = route.fetch()
        hook = """
const qaBind = SurfaceWorld.prototype.bind;
SurfaceWorld.prototype.bind = function (...args) {
    globalThis.__crewQaWorld = this;
    globalThis.__crewQaDraw = null;
    globalThis.__crewQaEdges = [];
    globalThis.__crewQaMouseEvents = [];
    const world = this;
    let previous = null;
    const draw = this.stage.draw;
    this.stage.draw = function (scene,camera,t) {
        globalThis.__crewQaDraw = {scene,camera,t};
        const native = world.m.carrierVisit, pose = world.crewDeck?.view?.pose ||
            {x:native?.x,y:0,z:native?.z,yaw:native?.yaw,pitch:native?.pitch};
        const current = {area:world.m.crewLocation?.area || 'native',pose,
            camera:camera.position.toArray(),rotation:camera.quaternion.toArray(),fov:camera.fov};
        if(previous && previous.area !== current.area)
            globalThis.__crewQaEdges.push({before:previous,after:current});
        previous = current;
        return draw.call(this,scene,camera,t);
    };
    const result = qaBind.apply(this,args);
    const lookPose = () => {
        const p=world.crewDeck?.view?.pose || world.m.carrierVisit;
        return {yaw:p.yaw,pitch:p.pitch};
    };
    let beforeMouse = null;
    world.listen(document,'mousemove',e=>{
        beforeMouse={...lookPose(),lock:document.pointerLockElement?.id || null};
    },{capture:true});
    world.listen(document,'mousemove',e=>{
        globalThis.__crewQaMouseEvents.push({dx:e.movementX,dy:e.movementY,
            trusted:e.isTrusted,buttons:e.buttons,before:beforeMouse,after:lookPose()});
        if(globalThis.__crewQaMouseEvents.length>64)globalThis.__crewQaMouseEvents.shift();
    });
    return result;
};
"""
        route.fulfill(response=response,body=response.text()+hook)
    page.route("**/src/surface-world-mobile-controls-v149.mjs*",observe_world)
    client = page.context.new_cdp_session(page) if touch else None
    held_key = None
    finger_down = False
    origin = None
    def act(selector):
        page.locator(selector).tap() if touch else page.locator(selector).click()
    def frame():
        page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    def state(label=None):
        value = page.evaluate(OBSERVE)
        if label:
            records[label]=value
            print(label,json.dumps(value),flush=True)
        return value
    def normal(value=None):
        value=value or state()
        assert value["overlay"] is None,value
        assert value["camera"]["same"] and value["camera"]["fov"]==69,value["camera"]
        assert value["source"] and value["actorInScene"],value
        assert page.locator("#crew-decks,#crew-lift").count()==0
        ids=["world-pause","world-pack","world-map","posture-control"]
        if touch:ids += ["touch-controls","joystick","mobile-view-control"]
        assert all(value["hud"][id] for id in ids),value["hud"]
    def wait(condition):
        page.wait_for_function("() => {const w=globalThis.__crewQaWorld,p=w?.m?.crewLocation;return "+condition+";}")
    def touch_event(kind,x,y,identifier=1):
        client.send("Input.dispatchTouchEvent",{"type":kind,"touchPoints":[] if kind=="touchEnd" else [{"id":identifier,"x":x,"y":y}]})
    def steer(direction,strength=36):
        nonlocal held_key,finger_down
        if touch:
            x,y=origin
            if not finger_down:
                touch_event("touchStart",x,y)
                finger_down=True
            dx,dy={"w":(0,-strength),"s":(0,strength),"a":(-strength,0),"d":(strength,0),None:(0,0)}[direction]
            touch_event("touchMove",x+dx,y+dy)
        else:
            if held_key:page.keyboard.up(held_key)
            held_key=direction
            if direction:page.keyboard.down(direction)
    def release():
        nonlocal held_key,finger_down
        if touch and finger_down:
            touch_event("touchEnd",*origin)
            finger_down=False
        elif held_key:
            page.keyboard.up(held_key)
            held_key=None
    def stationary(label):
        frame()
        before=state()
        page.wait_for_timeout(250)
        after=state(label)
        distance=math.hypot(after["pose"]["x"]-before["pose"]["x"],after["pose"]["z"]-before["pose"]["z"])
        assert distance<.015,(label,distance,before,after)
        assert abs(after["input"]["forward"])+abs(after["input"]["right"])<.001,after["input"]
        return after
    def align_passage():
        # Position feedback drives ordinary short key presses. In a slow
        # headless renderer, a delayed host keyup can overshoot a narrow turn.
        pulse=120
        for attempt in range(20):
            pose=page.evaluate("globalThis.__crewQaWorld.m.crewLocation")
            assert pose["area"]=="passage",pose
            error=-2.92-pose["z"]
            if abs(error)<.22:
                print("keyboard aligned with lift door",pose,flush=True)
                return
            page.keyboard.press("s" if error>0 else "w",delay=pulse)
            after=page.evaluate("globalThis.__crewQaWorld.m.crewLocation")
            assert after and after["area"]=="passage",("keyboard alignment crossed native threshold",after)
            moved=abs(after["z"]-pose["z"])
            if moved<.002:pulse=min(400,pulse*2)
            elif moved>.35:pulse=max(60,pulse//2)
        raise AssertionError(("real-key doorway alignment",pose))
    def look_gesture(label):
        # An ordinary unobstructed world drag; no direct call to look().
        before=state()
        touch_event("touchStart",500,210,2)
        touch_event("touchMove",524,226,2)
        touch_event("touchEnd",524,226,2)
        frame()
        after=state(label)
        delta_yaw=math.atan2(math.sin(after["pose"]["yaw"]-before["pose"]["yaw"]),math.cos(after["pose"]["yaw"]-before["pose"]["yaw"]))
        delta_pitch=after["pose"]["pitch"]-before["pose"]["pitch"]
        assert abs(delta_yaw+24*.0024*1.8)<.004,(label,delta_yaw)
        assert abs(delta_pitch-16*.0024*1.8)<.004,(label,delta_pitch)
        touch_event("touchStart",524,226,2)
        touch_event("touchMove",500,210,2)
        touch_event("touchEnd",500,210,2)
        frame()
        return delta_yaw,delta_pitch
    def free_mouse(label):
        # Chromium may send a compensating recenter event in headless pointer
        # lock. Observe the native handler's result for every trusted movement,
        # including that event; never synthesize JS events or call look().
        page.evaluate("() => {globalThis.__crewQaMouseEvents=[];}")
        page.mouse.move(17,11)
        page.mouse.move(1,1)
        frame()
        events=page.evaluate("globalThis.__crewQaMouseEvents")
        moved=[event for event in events if event["trusted"] and event["buttons"]==0 and
               event["before"]["lock"]=="world-host" and (event["dx"] or event["dy"])]
        assert moved,(label,events)
        for event in moved:
            before,after=event["before"],event["after"]
            yaw=math.atan2(math.sin(after["yaw"]-before["yaw"]),math.cos(after["yaw"]-before["yaw"]))
            pitch=after["pitch"]-before["pitch"]
            expected_pitch=max(-1.3,min(1.3,before["pitch"]+event["dy"]*.0024*1.8))-before["pitch"]
            assert abs(yaw+event["dx"]*.0024*1.8)<.00001,(label,event,yaw)
            assert abs(pitch-expected_pitch)<.00001,(label,event,pitch)
        assert any(abs(event["after"]["yaw"]-event["before"]["yaw"])>.01 for event in moved),events
        assert any(abs(event["after"]["pitch"]-event["before"]["pitch"])>.01 for event in moved),events
        records[label]=events
        print(label,json.dumps(events),flush=True)
    try:
        page.goto(base+"src/")
        page.evaluate("""async () => {
            const {makeMission,saveSlot}=await import('./state-mars-v119.mjs');
            const {initializeAstraStart}=await import('./new-astra-mission-v151.mjs');
            const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
            Object.assign(m.carrierVisit,{x:3.2,z:0,yaw:0,pitch:0});
            Object.assign(m.player,{yawRad:0,bodyYawRad:0,pitchRad:0});
            localStorage.clear();
            localStorage.setItem('xh.wandering-through-space.v1.settings',JSON.stringify({
                quality:'low',sound:true,masterVolume:30,camera:'first-person',
                sensitivity:1.8,invertY:true,mobileControls:'joystick'}));
            if(!saveSlot(localStorage,1,m).ok)throw Error('seed');
        }""")
        page.goto(base,wait_until="domcontentloaded")
        act("#continue-latest")
        wait("w&&!w.disposed&&!w.overlay&&!!w._carrierView?.deck&&!!w.player.userData.userRig")
        frame()
        native=state("native-ready")
        assert (native["renderer"]=="webgl2")==(mode=="gl"),native["renderer"]
        normal(native)
        page.evaluate("() => {const w=globalThis.__crewQaWorld;globalThis.__crewQaOriginal={camera:w.camera,actor:w.player,audio:w.audio};}")
        screenshot("native-fpp")
        if touch:
            native_look=look_gesture("native-look")
            box=page.locator("#joystick").bounding_box()
            origin=(box["x"]+box["width"]/2,box["y"]+box["height"]/2)
        else:
            # Near-origin acquisition avoids a headless Chromium virtual-pointer
            # jump; crossing is still performed by ordinary held keyboard input.
            page.mouse.move(1,1)
            page.mouse.click(1,1)
            page.wait_for_function("() => document.pointerLockElement?.id==='world-host'")
            free_mouse("native-free-mouse")
        page.wait_for_function("() => {const a=globalThis.__crewQaWorld.audio;return a.ready&&a.ctx?.state==='running';}")
        steer("w")
        wait("p?.area==='passage'&&p.z < -1.65")
        crossed=state("same-input-crossed")
        steer(None)
        normal(crossed)
        assert crossed["actor"]==native["actor"]
        assert page.evaluate("() => {const w=globalThis.__crewQaWorld,o=globalThis.__crewQaOriginal;return w.camera===o.camera&&w.player===o.actor&&w.audio===o.audio;}")
        if touch:assert crossed["captured"] and crossed["joystick"] is not None,crossed
        else:assert crossed["lock"]=="world-host",crossed
        # The original live finger/key must stop and reverse, with no transition
        # cache or second control surface supplying motion.
        centered=stationary("same-input-centered")
        if touch:assert centered["captured"] and centered["joystick"]==crossed["joystick"]
        else:free_mouse("passage-free-mouse")
        steer("s")
        page.wait_for_timeout(260)
        reversed_state=state("same-input-reversed")
        steer(None)
        assert reversed_state["pose"]["z"]-centered["pose"]["z"]>.15,(centered,reversed_state)
        if not touch:
            # Real keyboard crouch provides precise steering at the narrow
            # corner despite remote command latency; no pose is assigned.
            page.keyboard.press("c")
            wait("w.m.player.stance==='crouch'")
            page.wait_for_function("() => globalThis.__crewQaWorld.camera.position.y<1.4",timeout=10000)
        steer("w",strength=12)
        wait("p?.area==='passage'&&p.z < "+("-2.86" if touch else "-2.65"))
        if not touch:
            steer(None)
            align_passage()
        steer("a")
        wait("p?.area==='lift'")
        lift=state("same-input-lift")
        normal(lift)
        if touch:assert lift["captured"] and lift["joystick"]==crossed["joystick"]
        else:assert lift["lock"]=="world-host"
        wait("p?.area==='hall'")
        page.wait_for_timeout(400)
        hall=state("same-input-hall")
        release()
        normal(hall)
        if touch:assert hall["captured"] and hall["joystick"]==crossed["joystick"]
        else:
            assert hall["lock"]=="world-host"
            assert hall["stance"]=="crouch",hall
        assert hall["actor"]==native["actor"]
        boundaries=page.evaluate("globalThis.__crewQaEdges")
        records["boundaries"]=boundaries
        assert [(e["before"]["area"],e["after"]["area"]) for e in boundaries]==[
            ("native","passage"),("passage","lift"),("lift","hall")],boundaries
        for edge in boundaries:
            before,after=edge["before"],edge["after"]
            offset_change=math.sqrt(sum(((after["camera"][i]-after["pose"][axis])-
                (before["camera"][i]-before["pose"][axis]))**2 for i,axis in enumerate(("x","y","z"))))
            rotation_dot=abs(sum(a*b for a,b in zip(before["rotation"],after["rotation"])))
            assert offset_change<.25 and rotation_dot>.995,(edge,offset_change,rotation_dot)
            assert before["fov"]==after["fov"]==69,edge
        print("continuous camera at all three boundaries",json.dumps(boundaries),flush=True)
        assert hall["audio"]["ready"] and hall["audio"]["state"]=="running"
        assert hall["audio"]["context"]!="paused" and hall["audio"]["events"]>crossed["audio"]["events"],(crossed["audio"],hall["audio"])
        if not touch:
            free_mouse("hall-free-mouse")
            page.keyboard.press("c")
            wait("w.m.player.stance==='stand'")
            page.wait_for_function("() => {const w=globalThis.__crewQaWorld;return w.camera.position.y>w.crewDeck.view.pose.y+1.5}",timeout=10000)
        stopped=stationary("released-hall")
        if touch:assert stopped["joystick"] is None and not stopped["captured"]
        screenshot("hall-fpp")
        if touch:
            crew_look=look_gesture("hall-look")
            assert all(abs(a-b)<.004 for a,b in zip(native_look,crew_look)),(native_look,crew_look)
            clickable=page.evaluate("""() => ['world-pause','world-pack','world-map','posture-control','joystick','mobile-view-control'].map(id=>{
                const e=document.getElementById(id),r=e.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                return {id,inside:r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,clear:e===hit||e.contains(hit)};
            })""")
            assert all(v["inside"] and v["clear"] for v in clickable),clickable
        # These are the normal game HUD actions, reachable in every room.
        act("#posture-control") if touch else page.keyboard.press("c")
        wait("w.m.player.stance==='crouch'")
        # The source crouch animation lowers the helmet over several frames.
        page.wait_for_function("height => globalThis.__crewQaWorld.camera.position.y < height-.25",
                               arg=stopped["camera"]["xyz"][1],timeout=10000)
        crouched=state("hall-crouched")
        assert crouched["camera"]["xyz"][1]<stopped["camera"]["xyz"][1]-.25,(stopped,crouched)
        if touch:
            act("#posture-control")
            wait("w.m.player.stance==='prone'")
            act("#posture-control")
        else:page.keyboard.press("c")
        wait("w.m.player.stance==='stand'")
        act("#world-pack") if touch else page.keyboard.press("i")
        page.locator("#surface-inventory").wait_for()
        wait("w.overlay==='inventory'&&p.area==='hall'")
        act("#inventory-close")
        normal()
        act("#world-map") if touch else page.keyboard.press("m")
        page.locator("#surface-map").wait_for()
        wait("w.overlay==='map'&&p.area==='hall'")
        assert page.locator("#map-title").inner_text().lower().find("astra")>=0
        act("#map-close")
        normal()
        if touch:
            act("#mobile-view-control")
        else:
            act("#world-pause")
            act("#pause-options")
            page.locator("#camera").select_option("third-person")
            act("#settings-save")
            act("#resume")
        wait("!w.disposed&&w.crewDeck?.active&&w.settings.camera==='third-person'&&p?.area==='hall'&&!!w.player.userData.userRig")
        frame()
        third=state("hall-tpp")
        normal(third)
        assert third["actorVisible"] and third["actorInScene"],third
        assert third["settings"]=={"sensitivity":1.8,"invertY":True}
        screenshot("hall-tpp")
        assert not errors,errors
        print("PASS",mode,flush=True)
    except BaseException:
        try:
            state("failure")
            screenshot("failure")
        except Exception as error:print("failure snapshot",error,flush=True)
        raise
    finally:
        try:release()
        except Exception:pass
        if destination:(destination/f"crew-controls-{mode}.json").write_text(json.dumps(records,indent=2))
        print("errors",errors,flush=True)
        browser.close()


if __name__ == "__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode",choices=["keys","touch","gl"])
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    with LocalServer(("127.0.0.1",0),partial(QuietHandler,directory=str(root))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                verify(playwright,f"http://127.0.0.1:{server.server_port}/",args.mode)
        finally:server.shutdown()
