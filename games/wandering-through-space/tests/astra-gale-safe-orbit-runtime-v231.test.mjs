import assert from 'node:assert/strict';
const base=new URL('../',import.meta.url),load=p=>import(new URL(p,base));
const T=await load('vendor/three/three.module.min.js'),{fetchLocal}=await load('tests/node-gltf-shim.mjs'),{loadAstraOriginalCarrier,disposeAstraCarrierDeck}=await load('src/astra-original-carrier-v116.mjs'),{loadAstraGaleGround,releaseAstraGaleGround}=await load('src/astra-gale-ground-v226.mjs'),{createAstraPilotVisual,frameAstraPilotVisual,releaseAstraPilotVisual}=await load('src/astra-pilot-art-v127.mjs'),{makeMission,DEFAULT_SETTINGS}=await load('src/state-mars-v119.mjs'),{initializeAstraStart}=await load('src/new-astra-mission-v151.mjs'),{beginAstraPilot,lookAstra}=await load('src/astra-pilot-state-v127.mjs'),{galeOrbitClearanceM}=await load('src/astra-gale-safe-orbit-v231.mjs'),{installAstraLandingArt,setAstraLandingArt}=await load('src/astra-landing-art-v226.mjs');
globalThis.fetch=fetchLocal;
const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const rec=await loadAstraGaleGround({software:true,quality:'low',fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraOriginalCarrier({software:true,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true});
installAstraLandingArt(deck);setAstraLandingArt(deck,{progress:1,contacts:rec.park.contacts});
const m=makeMission(),camera=new T.PerspectiveCamera(62,1.455,.00005,18000);m.pendingAstraStart=true;m.pendingAstraGroundStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));
const world={m,settings:{...DEFAULT_SETTINGS,quality:'low',camera:'third-person'},software:true,camera,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),_carrierView:{deck},_astraGround:rec,stage:{host:{dataset:{}}},activeAstra:()=>true,frameDt:1/60,disposed:false};
const v=createAstraPilotVisual(world);assert(v);world._astraPilotVisual=v;const q=m.astraFlight,g=m.astraGroundChapter;
function frame(f=frameAstraPilotVisual){assert(f(v,world,0,{}));return {p:camera.position.toArray(),Q:camera.quaternion.toArray(),clear:galeOrbitClearanceM(camera,rec,g)};}
// With the actual measured terrain record absent, the same production
// frame takes the original ordinary framing branch; measured clearance is
// computed from the retained local source record solely for comparison.
function original(){const field=world._astraGround;world._astraGround=null;try{return frame();}finally{world._astraGround=field;}}
const state=JSON.stringify(g),oldPose=JSON.stringify([q.yaw,q.pitch,q.bank,q.positionM,q.velocityGameMps]);const a=original(),b=frame();assert.deepEqual(a,b);
assert(lookAstra(m,0,-3,true));const raw=original(),fix=frame();assert(raw.clear<0);assert(fix.clear>=1.5);assert.equal(q.cameraElevation,-1.45);assert.equal(JSON.stringify(g),state);assert.equal(JSON.stringify([q.yaw,q.pitch,q.bank,q.positionM,q.velocityGameMps]),oldPose);
assert(lookAstra(m,0,1.8,true));const safe=original(),safeFix=frame();assert.deepEqual(safe,safeFix);
world.settings.camera='first-person';const fpp=original(),fppfix=frame();assert.deepEqual(fpp,fppfix);
world.settings.camera='third-person';delete m.astraGroundChapter;const orbit=original(),orbitfix=frame();assert.deepEqual(orbit,orbitfix);
console.log({initial:a.clear,oldBelowGround:raw.clear,correctedAboveGround:fix.clear,recovered:safe.clear,FPP:fpp.p,orbital:orbit.p,sourceGroups:v.groups.length,unchanged:state===JSON.stringify(g)});releaseAstraPilotVisual(v);releaseAstraGaleGround(rec);disposeAstraCarrierDeck(deck);
