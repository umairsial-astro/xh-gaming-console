import assert from 'node:assert/strict';
const base=new URL('../',import.meta.url),load=p=>import(new URL(p,base));
const T=await load('vendor/three/three.module.min.js'),{fetchLocal}=await load('tests/node-gltf-shim.mjs'),{loadAstraOriginalCarrier,disposeAstraCarrierDeck}=await load('src/astra-original-carrier-v116.mjs'),{loadAstraGaleGround,releaseAstraGaleGround}=await load('src/astra-gale-ground-v226.mjs'),{createAstraPilotVisual,frameAstraPilotVisual,releaseAstraPilotVisual}=await load('src/astra-pilot-art-v127.mjs'),{makeMission,DEFAULT_SETTINGS}=await load('src/state-mars-v119.mjs'),{initializeAstraStart}=await load('src/new-astra-mission-v151.mjs'),{beginAstraPilot,lookAstra}=await load('src/astra-pilot-state-v127.mjs'),{galeOrbitClearanceM}=await load('src/astra-gale-safe-orbit-v231.mjs'),{installAstraLandingArt,setAstraLandingArt}=await load('src/astra-landing-art-v226.mjs');
globalThis.fetch=fetchLocal;
const textureLoader=async url=>{const r=await fetchLocal(url);assert(r.ok);const t=new T.Texture(await createImageBitmap(await r.blob()));t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t;};
const software=process.env.WTS_HIGH_SOURCE!=='1',quality=software?'low':'high',rec=await loadAstraGaleGround({software,quality,fetchImpl:fetchLocal,textureLoader}),deck=await loadAstraOriginalCarrier({software,sections:['shell','garage','dock','crew','transit','control','Hatch_3','Hatch_2','Hatch_1','Garage_Hatch'],replacementShell:true,deferCrewRooms:true});
installAstraLandingArt(deck);setAstraLandingArt(deck,{progress:1,contacts:rec.park.contacts});
const m=makeMission(),camera=new T.PerspectiveCamera(62,1.455,.00005,18000);m.pendingAstraStart=true;m.pendingAstraGroundStart=true;initializeAstraStart(m);assert(beginAstraPilot(m));
const world={m,settings:{...DEFAULT_SETTINGS,quality,camera:'third-person'},software,camera,player:new T.Group(),hand:new T.Group(),dash:new T.Group(),flightDash:new T.Group(),_carrierView:{deck},_astraGround:rec,stage:{host:{dataset:{}}},activeAstra:()=>true,frameDt:1/60,disposed:false};
const v=createAstraPilotVisual(world);assert(v);world._astraPilotVisual=v;const q=m.astraFlight,g=m.astraGroundChapter;
function frame(f=frameAstraPilotVisual){assert(f(v,world,0,{}));return {p:camera.position.toArray(),Q:camera.quaternion.toArray(),clear:galeOrbitClearanceM(camera,rec,g)};}
// With the actual measured terrain record absent, the same production
// frame takes the original ordinary framing branch; measured clearance is
// computed from the retained local source record solely for comparison.
function original(){const field=world._astraGround;world._astraGround=null;try{return frame();}finally{world._astraGround=field;}}

const {stepAstraGroundChapter,normalizeAstraGroundChapter,groundLanded,groundCanAlign,beginGroundPadAlign}=await load('src/astra-ground-chapter-v226.mjs');
const {normalizeMission,saveSlot,loadSlot}=await load('src/state-mars-v119.mjs');
const old=structuredClone(m);assert(normalizeMission(old));const tick=(input,n=1)=>{for(let i=0;i<n;i++)assert(stepAstraGroundChapter(m,input,1/60,{authorized:true}));};
tick({forward:1},180);tick({jump:true},2500);assert(g.offsetXZ[0]>=249.8&&g.offsetXZ[0]<=250);tick({forward:-1},180);assert.equal(g.liftM,10);
assert.deepEqual(normalizeMission(m).astraGroundChapter,g);
const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)};
assert(saveSlot(storage,1,old).ok);assert.deepEqual(loadSlot(storage,1).mission.astraGroundChapter,old.astraGroundChapter);
assert(saveSlot(storage,2,m).ok);assert.deepEqual(loadSlot(storage,2).mission.astraGroundChapter,g);assert.equal(normalizeAstraGroundChapter({...g,offsetXZ:[250.1,0]}),null);
const root=v.root;frame();root.updateMatrixWorld(true);let hullMin=Infinity,hullMaxR=0,meshes=0;
for(const group of v.groups){if(!group.o.visible)continue;group.o.traverseVisible(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const box=o.geometry.boundingBox|| (o.geometry.computeBoundingBox(),o.geometry.boundingBox);for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=o.localToWorld(new T.Vector3(x,y,z)).multiplyScalar(1000);hullMin=Math.min(hullMin,p.y);hullMaxR=Math.max(hullMaxR,Math.hypot(p.x,p.z));}meshes++;});}
// All source triangles intersecting a conservative square enclosing every
// possible rotated hull footprint, not point sampling or vertex-only clipping.
const R=250+hullMaxR;let sourceMax=-Infinity,terrainTriangles=0;
for(const o of rec.root.children){const a=o.geometry.attributes.position,ix=o.geometry.index;for(let i=0;i<ix.count;i+=3){const v=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],xs=v.map(j=>a.getX(j)),zs=v.map(j=>a.getZ(j));if(Math.min(...xs)>R||Math.max(...xs)<-R||Math.min(...zs)>R||Math.max(...zs)<-R)continue;sourceMax=Math.max(sourceMax,...v.map(j=>a.getY(j)));terrainTriangles++;}}
const minimum=rec.park.y+10+hullMin-sourceMax;
console.log({software,meshes,hullMin,hullMaxR,sourceMax,minimum,terrainTriangles,offset:g.offsetXZ});
assert(minimum>1.5);assert(hullMaxR<150);let minClear=Infinity,minMargin=Infinity,frames=0;
for(const pos of [[250,0],[-250,0],[0,250],[0,-250],[176.77,176.77]])for(const yaw of [0,.9,2.5,-2.4])for(const elevation of [-1.45,-.2,.2,1.3]){
 // Independent native camera-only grid samples. Actual accepted movement is separately tested.
 g.offsetXZ=pos;g.heading=yaw;q.cameraYaw=yaw;q.cameraElevation=elevation;const f=frame();assert(f.clear>=1.5);minClear=Math.min(minClear,f.clear);const x=pos[0]+f.p[0]*1000,z=pos[1]+f.p[2]*1000;minMargin=Math.min(minMargin,x-rec.field.bounds.min.x,rec.field.bounds.max.x-x,z-rec.field.bounds.min.z,rec.field.bounds.max.z-z);frames++;
}
console.log({software,minClear,minMargin,frames});
releaseAstraPilotVisual(v);releaseAstraGaleGround(rec);disposeAstraCarrierDeck(deck);
