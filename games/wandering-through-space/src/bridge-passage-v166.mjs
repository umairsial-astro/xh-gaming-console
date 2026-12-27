import * as T from '../vendor/three/three.module.min.js';
import {deckScene} from './decks-art-v160.mjs';
import {BRIDGE_PORT} from './decks-state-v160.mjs';
import {isCarrierVisit} from './carrier-state-v124-dock.mjs';

// Native ship metres. The transfer line is inside the original transit
// capsule bounds (|z| <= 1.245), between the moving leaf and the rear liner.
// Keep the centre aisle free all the way from Hatch_3 to the Surveyor.
export const HALL_PORT={x:BRIDGE_PORT.x,leaf:-.81,threshold:BRIDGE_PORT.z,halfWidth:BRIDGE_PORT.halfWidth,seconds:.72};
const {x:centre,leaf,threshold,halfWidth,seconds}=HALL_PORT;
const smooth=t=>t*t*(3-2*t);

// Subtract only the doorway box from original transit triangles, preserving
// interpolated UVs/normals and the remainder of each pressure-wall triangle.
function cutTransitDoor(deck){
 const transit=deck.userData.astra?.loaded.get('transit');if(!transit||transit.userData.crewDoorCut)return;
 transit.userData.crewDoorCut=true;deck.updateMatrixWorld(true);
 const inverse=deck.matrixWorld.clone().invert(),bounds=[[centre-.90,centre+.90],[.09,2.15],[-2.25,-.74]];
 const planes=bounds.flatMap(([lo,hi],axis)=>[[axis,lo,1],[axis,hi,-1]]);
 const distance=(v,[axis,bound,side])=>(v.ship[axis]-bound)*side;
 function clip(poly,plane,inside){const out=[];for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a,plane),db=distance(b,plane),ia=inside?da>=0:da<=0,ib=inside?db>=0:db<=0;
  if(ia)out.push(a);if(ia!==ib){const t=da/(da-db),v={ship:a.ship.map((x,j)=>x+(b.ship[j]-x)*t),values:{}};for(const key of Object.keys(a.values))v.values[key]=a.values[key].map((x,j)=>x+(b.values[key][j]-x)*t);out.push(v);}
 }return out;}
 transit.traverse(mesh=>{
  if(!mesh.isMesh)return;const old=mesh.geometry,attrs=Object.entries(old.attributes),transform=inverse.clone().multiply(mesh.matrixWorld),count=old.index?.count??old.attributes.position.count,polys=[];let changed=false;
  const vertex=i=>{const values={};for(const [key,a] of attrs)values[key]=Array.from(a.array.subarray(i*a.itemSize,(i+1)*a.itemSize));return {values,ship:new T.Vector3(...values.position).applyMatrix4(transform).toArray()};};
  for(let i=0;i<count;i+=3){const tri=[0,1,2].map(j=>vertex(old.index?old.index.getX(i+j):i+j));
   if(bounds.some(([lo,hi],axis)=>Math.max(...tri.map(v=>v.ship[axis]))<lo||Math.min(...tri.map(v=>v.ship[axis]))>hi)){polys.push(tri);continue;}
   let inner=tri;const outside=[];for(const plane of planes){const p=clip(inner,plane,false);if(p.length>=3)outside.push(p);inner=clip(inner,plane,true);if(inner.length<3)break;}
   if(inner.length>=3){changed=true;polys.push(...outside);}else polys.push(tri);
  }
  if(!changed)return;const arrays=Object.fromEntries(attrs.map(([name])=>[name,[]]));
  for(const p of polys)for(let i=1;i<p.length-1;i++)for(const v of [p[0],p[i],p[i+1]])for(const [name] of attrs)arrays[name].push(...v.values[name]);
  const g=new T.BufferGeometry();for(const [name,a] of attrs)g.setAttribute(name,new T.Float32BufferAttribute(arrays[name],a.itemSize));g.computeBoundingBox();g.computeBoundingSphere();mesh.geometry=g;old.dispose();
 });
}

function install(deck){
 const root=new T.Group();
 root.name='Astra • transit to central hall';
 deck.add(root);
 cutTransitDoor(deck);
 if(globalThis.document?.createElement){const passage=deckScene('passage',0,0,true);passage.name='Astra pressure passage extension';for(const child of [...passage.children])if(child.isLight)passage.remove(child);deck.add(passage);}
 const dark=0x202a36,steel=0x8897a6,silver=0xc3cdd3,amber=0xffcd51,ivory=0xfff1c3;
 const unit=new T.BoxGeometry(),materials=new Map();
 function box(parent,c,x,y,z,w,h,d,angle=0){
  const lit=c===amber||c===ivory;
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({
   color:c,metalness:lit?0:.46,roughness:lit?.5:.33,emissive:lit?c:0,emissiveIntensity:.72
  }));
  const o=new T.Mesh(unit,materials.get(c));
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=angle;parent.add(o);
  return o;
 }
 function sign(title,sub,x,y,z,width,angle=0){
  const plate=box(root,dark,x,y,z,width,width*.205,.06,angle);
  if(!globalThis.document?.createElement)return;
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=152;
  const ctx=canvas.getContext?.('2d');
  if(!ctx?.fillText)return;
  ctx.fillStyle='#151e28';ctx.fillRect(0,0,768,152);
  ctx.textAlign='center';ctx.font='bold 76px monospace';
  ctx.fillStyle='#ffdb71';ctx.fillText(title,384,81,732);
  ctx.font='bold 32px monospace';ctx.fillStyle='#edf6ff';ctx.fillText(sub,384,132,722);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(new T.PlaneGeometry(1,.97),new T.MeshBasicMaterial({map}));
  label.position.z=.53;plate.add(label);
 }
 // Wayfinding panels are attached to the native pressure bulkhead and
 // to the jamb. No DOM controls or view-relative geometry.
 // Opposing stations occupy the measured control bay, from x=7.4 to 16.
 // Recessed pump cabinets sit against the side wall, clear of the walk grid.
 sign('NAVIGATION   01','COURSE   /   SPEED   /   WARP      •      E',12,2.33,2.79,2.36,Math.PI);
 sign('PILOT   02','MANUAL FLIGHT   /   SEAT      •      E',12.7,2.5,-2.79,2.17);
 for(const side of [-1,1]){
  const x=12+side*1.88;
  box(root,steel,x,1.39,2.815,.84,2.65,.15);
  box(root,dark,x,1.38,2.725,.74,2.36,.055);
  box(root,amber,x+side*.328,1.4,2.686,.023,2.15,.018);
  for(let i=0;i<4;i++){
   const y=.55+i*.53;
   box(root,silver,x,y,2.68,.56,.43,.052);
   box(root,dark,x,y+.06,2.64,.445,.19,.035);
   for(let j=0;j<3;j++)box(root,steel,x,y+.01+j*.048,2.616,.38,.013,.023);
   box(root,i%2?ivory:amber,x-.16,y-.114,2.632,.114,.024,.039);
  }
  box(root,steel,11.7,2.89,side*1.4,7.9,.14,.225);
  box(root,amber,11.7,2.807,side*1.4,7.72,.033,.079);
  for(let i=0;i<5;i++)box(root,dark,8.35+i*1.66,2.818,side*1.4,.061,.095,.25);
  box(root,amber,9.09,.025,side*.65,2.73,.012,.035);
 }
 sign('CREW HALL','THROUGH HATCH 03   /   TURN RIGHT',7.64,2.61,0,2.12,Math.PI/2);
 sign('BRIDGE','FLIGHT CONTROL    /    03',7.15,2.61,0,2.12,-Math.PI/2);
 sign('CREW HALL','AUTOMATIC    /    KEEP CLEAR',centre,2.48,-.635,2.02);
 sign('HALL  ›','A   B   C   D',centre+1.22,2.19,-.20,.80,Math.PI/2);
 box(root,dark,centre+1.22,2.53,-.46,.055,.57,.07);
 // Nested structural liner, sill, recessed kick plates and overhead rail.
 // Open pressure passage continues behind the moving leaves.
 box(root,steel,centre,2.7,-.94,2.48,.86,.38);
 box(root,dark,centre,2.24,-.85,2.45,.14,.48);
 box(root,ivory,centre,2.16,-.88,1.64,.025,.12);
 box(root,steel,centre,.043,-.82,2.45,.055,.56);
 for(const z of [-.91,-.82,-.73])box(root,dark,centre,.075,z,1.84,.014,.026);
 const leaves=[];
 for(const s of [-1,1]){
  box(root,steel,centre+s*1.44,1.14,-.93,1.16,2.28,.46);
  box(root,dark,centre+s*.932,1.12,-.69,.172,2.24,.08);
  box(root,amber,centre+s*.932,1.13,-.633,.038,2.02,.038);
  box(root,silver,centre+s*1.46,1.12,-.692,.79,1.9,.054);
  for(let j=0;j<4;j++)box(root,dark,centre+s*1.47,.43+j*.071,-.647,.53,.026,.046);
  const door=new T.Group();door.name='Crew port '+(s<0?'left':'right');root.add(door);
  box(door,steel,0,1.12,0,halfWidth,2.16,.084);
  box(door,silver,0,1.24,.05,.72,1.59,.035);
  box(door,dark,0,.245,.05,.73,.24,.034);
  box(door,dark,-s*.36,1.12,.066,.085,2.14,.03);
  box(door,amber,-s*.356,1.16,.085,.027,1.88,.014);
  box(door,dark,0,1.53,.075,.49,.22,.03);
  box(door,ivory,0,1.53,.094,.33,.04,.012);
  leaves.push({s,door});
 }
 for(let j=0;j<5;j++){
  box(root,amber,centre+.36+j*.74,.042,0,.45,.016,.068);
 }
 for(const s of [-1,1])box(root,amber,centre+s*.093,.046,-.28,.056,.018,.306,s*.66);
 function slide(t){
  for(const {s,door} of leaves)door.position.set(centre+s*(halfWidth/2+.9*smooth(t)),0,leaf);
 }
 slide(0);
 return slide;
}

export function bindPassage(world){
 let slide,attached,progress=0;
 function ensure(){
  const deck=world._carrierView?.deck;if(!deck?.add)return false;
  if(attached!==deck){attached=deck;slide=install(deck);const s=world.m.carrierVisit;progress=s?.z<-.49&&Math.abs(s.x-centre)<.55?1:0;slide(progress);}
  return true;
 }
 world.ensureCrewPassage=ensure;
 function animate(x,z,dt){
  ensure();
  const approaching=Math.abs(x-centre)<1.36&&z<.51&&z>-2.65;
  progress=Math.min(1,Math.max(0,progress+(approaching?1:-1)*dt/seconds));slide?.(progress);
  world.crewPassageClearance=Math.min(halfWidth-.014,.90*smooth(progress));
 }
 world.viewCrewPassage=animate;
 world.returnCrewBridge=(pose={x:centre,z:threshold+.015,yaw:Math.PI,pitch:0})=>{
  const m=world.m,s=m.carrierVisit;if(!isCarrierVisit(m)||s.mode!=='carrier')return;
  Object.assign(s,{x:pose.x,z:pose.z,yaw:pose.yaw,pitch:pose.pitch});
  Object.assign(m.player,{yawRad:pose.yaw,bodyYawRad:pose.yaw,pitchRad:pose.pitch,stance:'stand'});
  progress=1;slide?.(progress);world.crewPassageClearance=halfWidth-.014;
 };
 world.stepPassage=(dt,input={})=>{
  const m=world.m,deck=world._carrierView?.deck;
  if(world.disposed||world.overlay||!deck?.add||!isCarrierVisit(m)||!(dt>0&&Number.isFinite(dt)))return;
  const s=m.carrierVisit;if(s.mode!=='carrier'||m.astraFlight?.active||!world.enterCrewDeck)return;
  ensure();
  animate(s.x,s.z,dt);const dx=Math.abs(s.x-centre);
  if(dx>=2.29||s.z>=-.36)return;
  if(dx+.27>=world.crewPassageClearance){s.z=Math.max(s.z,dx>.59?-.36:leaf+.32);return;}
  const inward=(input.forward||0)*Math.cos(s.yaw)+(input.right||0)*Math.sin(s.yaw);
  if(s.z<=threshold&&inward>.05)world.enterCrewDeck({x:s.x,y:0,z:s.z,yaw:s.yaw,pitch:s.pitch},input);
 };
}
