"""Focused WebGL crew controls and moving-lift save fixtures.

These are saved-location smoke checks, not a complete bridge-to-hall route.
Run with CHROMIUM_BIN selecting Chromium and optional QA_ARTIFACTS for evidence.
All interactions after seeding use the native UI, keyboard and mouse.
"""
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
        self.server_name="localhost"
        self.server_port=self.server_address[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def verify(playwright,base):
    browser=playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_BIN"),
                                      args=["--enable-unsafe-swiftshader"])
    page=browser.new_page(viewport={"width":640,"height":360})
    page.set_default_timeout(45000)
    errors,warnings,records=[],set(),{}
    page.on("pageerror",lambda error:(errors.append(str(error)),print("pageerror",error,flush=True)))
    page.on("crash",lambda:errors.append("page crashed"))
    def console(message):
        if message.type in ("error","warning") and message.text not in warnings and len(warnings)<10:
            warnings.add(message.text)
            print("console",message.type,message.text[:220],flush=True)
    page.on("console",console)
    destination=Path(os.environ["QA_ARTIFACTS"]) if os.environ.get("QA_ARTIFACTS") else None
    if destination:destination.mkdir(parents=True,exist_ok=True)
    def hook(route):
        response=route.fetch()
        route.fulfill(response=response,body=response.text()+"""
const qaBind=SurfaceWorld.prototype.bind;
SurfaceWorld.prototype.bind=function(...args){
    const w=this;
    globalThis.__crewNativeWorld=w;
    globalThis.__crewLoadedPose=w.m.crewLocation?JSON.parse(JSON.stringify(w.m.crewLocation)):null;
    globalThis.__crewNativeMouse=[];
    const draw=w.stage.draw;
    w.stage.draw=function(scene,camera,t){
        globalThis.__crewNativeDraw={scene,camera};
        return draw.call(this,scene,camera,t);
    };
    const result=qaBind.apply(w,args);
    const pose=()=>{const p=w.crewDeck?.view?.pose||w.m.carrierVisit;return {yaw:p.yaw,pitch:p.pitch};};
    let before=null;
    w.listen(document,'mousemove',()=>{before={...pose(),lock:document.pointerLockElement?.id||null};},{capture:true});
    w.listen(document,'mousemove',e=>{
        if(!e.movementX&&!e.movementY)return;
        globalThis.__crewNativeMouse.push({dx:e.movementX,dy:e.movementY,buttons:e.buttons,
            trusted:e.isTrusted,before,after:pose()});
        if(globalThis.__crewNativeMouse.length>32)globalThis.__crewNativeMouse.shift();
    });
    return result;
};
""")
    page.route("**/src/surface-world-mobile-controls-v149.mjs*",hook)
    def act(selector):
        print("action",selector,flush=True)
        page.locator(selector).click()
    def wait(expression,timeout=45000):
        page.wait_for_function("() => {const w=globalThis.__crewNativeWorld;return "+expression+";}",timeout=timeout)
    def frame():
        page.evaluate("() => new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    def sample(label):
        result=page.evaluate("""() => {
            const w=globalThis.__crewNativeWorld,d=globalThis.__crewNativeDraw,v=w.crewDeck?.view;
            return {location:w.m.crewLocation,pose:v?.pose,renderer:w.stage.mode,overlay:w.overlay,
                stance:w.m.player.stance,input:w.input(),camera:w.settings.camera,fov:w.camera.fov,
                sharedCamera:d?.camera===w.camera,sharedScene:d?.scene===w.activeScene(),
                source:!!w.player.userData.userRig,actorVisible:w.player.visible,
                actorInScene:w.player.parent===w.activeScene(),cameraY:w.camera.position.y,
                lock:document.pointerLockElement?.id||null,
                audio:{ready:w.audio.ready,state:w.audio.ctx?.state,events:w.audio.events,walking:w.audio.walking}};
        }""")
        records[label]=result
        print(label,json.dumps(result),flush=True)
        return result
    def ready(area,source=True):
        wait("w&&!w.disposed&&!w.overlay&&w.crewDeck?.active&&w.m.crewLocation?.area==="+json.dumps(area)+
             ("&&!!w.player.userData.userRig" if source else ""),timeout=90000)
    def normal(value):
        assert value["renderer"]=="webgl2" and value["fov"]==69,value
        assert value["sharedCamera"] and value["sharedScene"] and value["actorInScene"] and value["source"],value
        assert value["overlay"] is None,value
        assert not page.locator("#crew-decks,#crew-lift").count()
        for selector in ("#world-pause","#world-pack","#world-map","#posture-control"):
            assert page.locator(selector).is_visible(),selector
    def screenshot(label):
        if destination:page.screenshot(path=str(destination/f"crew-focused-gl-{label}.png"),timeout=10000)
    def seed(area):
        page.goto(base+"src/")
        page.evaluate("""async area => {
            const {makeMission,saveSlot}=await import('./state-mars-v119.mjs');
            const {initializeAstraStart}=await import('./new-astra-mission-v151.mjs');
            const {createLiftState,validLiftState,canStep}=await import('./decks-state-v160.mjs');
            const m=initializeAstraStart({...makeMission(),pendingAstraStart:true});
            localStorage.clear();
            localStorage.setItem('xh.wandering-through-space.v1.settings',JSON.stringify({
                quality:'low',sound:true,masterVolume:30,camera:'first-person',sensitivity:1.8,invertY:true}));
            if(area==='hall')m.crewLocation={version:1,area:'hall',index:0,room:0,x:0,z:0,yaw:0,pitch:0};
            else {
                const lift=Object.assign(createLiftState('lower'),{phase:'moving',progress:.18,door:0});
                if(!validLiftState(lift))throw Error('invalid lift fixture');
                m.crewLocation={version:1,area:'lift',index:4,room:0,x:0,z:0,yaw:-.18,pitch:.12,lift};
            }
            const p=m.crewLocation;
            if(!canStep(p.area,p.x,p.z,p.index,p.room,p.lift))throw Error('blocked fixture');
            if(!saveSlot(localStorage,1,m).ok)throw Error('seed');
        }""",area)
        page.goto(base,wait_until="domcontentloaded")
        act("#continue-latest")
    def pause():
        act("#world-pause")
        page.locator("#save-mission").wait_for()
        assert page.evaluate("globalThis.__crewNativeWorld.disposed")
    def save(slot):
        act("#save-mission")
        act(f'[aria-label="Save to slot {slot}"]')
        if page.locator("#overwrite").is_visible():act("#overwrite-yes")
        page.locator("#resume").wait_for()
        return page.evaluate("slot=>JSON.parse(localStorage.getItem('xh.wandering-through-space.v1.slot.'+slot))",slot)
    try:
        print("starting saved central hall WebGL fixture",flush=True)
        seed("hall")
        ready("hall")
        frame()
        first=sample("hall-fpp-ready")
        normal(first)
        assert first["camera"]=="first-person"
        assert first["pose"]["y"]+1<first["cameraY"]<first["pose"]["y"]+2
        screenshot("hall-fpp")
        page.mouse.move(1,1)
        page.mouse.click(1,1)
        wait("document.pointerLockElement?.id==='world-host'")
        page.evaluate("() => {globalThis.__crewNativeMouse=[];}")
        page.mouse.move(17,11)
        page.mouse.move(1,1)
        frame()
        events=page.evaluate("globalThis.__crewNativeMouse")
        assert events,events
        for event in events:
            assert event["trusted"] and event["buttons"]==0 and event["before"]["lock"]=="world-host",event
            a,b=event["before"],event["after"]
            yaw=math.atan2(math.sin(b["yaw"]-a["yaw"]),math.cos(b["yaw"]-a["yaw"]))
            pitch=b["pitch"]-a["pitch"]
            assert abs(yaw+event["dx"]*.0024*1.8)<.00001,event
            assert abs(pitch-event["dy"]*.0024*1.8)<.00001,event
        assert any(abs(e["after"]["yaw"]-e["before"]["yaw"])>.01 for e in events)
        assert any(abs(e["after"]["pitch"]-e["before"]["pitch"])>.01 for e in events)
        records["hall-free-mouse"]=events
        print("hall free mouse passed",json.dumps(events),flush=True)
        origin=page.evaluate("globalThis.__crewNativeWorld.crewDeck.view.pose")
        print("walking with current native keyboard input",flush=True)
        page.keyboard.down("w")
        try:
            page.wait_for_function("origin=>{const p=globalThis.__crewNativeWorld.crewDeck.view.pose;return Math.hypot(p.x-origin.x,p.z-origin.z)>.8}",arg=origin,timeout=30000)
        finally:page.keyboard.up("w")
        frame()
        stopped=sample("hall-key-released")
        page.wait_for_timeout(250)
        stable=sample("hall-key-stable")
        assert math.hypot(stable["pose"]["x"]-stopped["pose"]["x"],stable["pose"]["z"]-stopped["pose"]["z"])<.015
        assert abs(stable["input"]["forward"])+abs(stable["input"]["right"])<.001
        assert stable["lock"]=="world-host"
        assert stable["audio"]["ready"] and stable["audio"]["state"]=="running" and stable["audio"]["events"]>0
        page.keyboard.press("i")
        page.locator("#surface-inventory").wait_for()
        wait("w.overlay==='inventory'&&w.m.crewLocation.area==='hall'")
        act("#inventory-close")
        page.keyboard.press("m")
        page.locator("#surface-map").wait_for()
        wait("w.overlay==='map'&&w.m.crewLocation.area==='hall'")
        assert "Astra" in page.locator("#map-title").inner_text()
        act("#map-close")
        pose=page.evaluate("globalThis.__crewNativeWorld.m.crewLocation")
        pause()
        act("#pause-options")
        page.locator("#camera").select_option("third-person")
        act("#settings-save")
        act("#resume")
        ready("hall")
        frame()
        third=sample("hall-tpp-ready")
        normal(third)
        assert third["location"]==pose and third["camera"]=="third-person" and third["actorVisible"],third
        screenshot("hall-tpp")
        pause()
        saved=save(2)
        assert saved["crewLocation"]==pose
        page.reload(wait_until="domcontentloaded")
        act("#continue-latest")
        ready("hall")
        assert page.evaluate("globalThis.__crewLoadedPose")==saved["crewLocation"]
        frame()
        restored=sample("hall-fresh-load")
        normal(restored)
        assert restored["location"]==pose and restored["camera"]=="third-person" and restored["actorVisible"]
        print("PASS focused hall WebGL controls and reload",flush=True)

        print("starting saved moving Bridge Lift fixture",flush=True)
        seed("lift")
        ready("lift",source=False)
        pause()
        saved=save(2)
        lift=saved["crewLocation"]
        assert lift["area"]=="lift" and lift["index"]==4 and lift["room"]==0,lift
        assert {k:lift[k] for k in ("x","z","yaw","pitch")}=={"x":0,"z":0,"yaw":-.18,"pitch":.12},lift
        assert lift["lift"]["from"]=="lower" and lift["lift"]["phase"]=="moving" and .18<=lift["lift"]["progress"]<.9,lift
        page.wait_for_timeout(400)
        frozen=save(3)
        assert frozen["crewLocation"]==lift
        records["lift-paused-save"]=lift
        print("saved moving lift",json.dumps(lift),flush=True)
        page.reload(wait_until="domcontentloaded")
        act("#continue-latest")
        ready("lift",source=False)
        assert page.evaluate("globalThis.__crewLoadedPose")==lift
        start=sample("lift-fresh-load")
        assert start["renderer"]=="webgl2" and start["overlay"] is None and start["sharedCamera"]
        assert start["location"]["lift"]["progress"]>=lift["lift"]["progress"]
        progress=start["location"]["lift"]["progress"]
        wait("w.m.crewLocation?.area==='lift'&&w.m.crewLocation.lift.progress>"+str(progress+.025),timeout=30000)
        frame()
        advancing=sample("lift-ascent-resumed")
        assert advancing["pose"]["y"]>start["pose"]["y"]+.05,(start,advancing)
        assert advancing["location"]["index"]==4 and advancing["location"]["lift"]["from"]=="lower"
        assert page.locator("#world-pause").is_visible() and page.locator("#world-pack").is_visible()
        assert not page.locator("#crew-decks,#crew-lift").count()
        assert not errors,errors
        print("PASS focused moving-lift native save and ascent",flush=True)
    except BaseException:
        try:sample("failure");screenshot("failure")
        except Exception as error:print("failure snapshot",error,flush=True)
        raise
    finally:
        if destination:(destination/"crew-focused-gl.json").write_text(json.dumps(records,indent=2))
        print("errors",errors,flush=True)
        browser.close()


if __name__=="__main__":
    root=Path(__file__).resolve().parents[1]
    with LocalServer(("127.0.0.1",0),partial(QuietHandler,directory=str(root))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            with sync_playwright() as playwright:
                verify(playwright,f"http://127.0.0.1:{server.server_port}/")
        finally:server.shutdown()
