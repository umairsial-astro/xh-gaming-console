import {sourceMotionCycleM,standWalkStrideM} from './source-gait-cadence-v209.mjs';
export {standWalkStrideM};
import {decodeSourceArray} from './source-array-decode-v151.mjs';
import * as T from '../vendor/three/three.module.min.js';
import {loadUserAstronaut as loadFallback,poseUserAstronaut as fallbackPose} from './antropik-astronaut-v100.mjs';
// Actual 21 owner-supplied Astra action curves on the original Antropik skin.
// The game controller owns locomotion; clips are authored visual motion, not motion capture or physical biomechanics.
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),wrap=x=>((x+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
const decode=decodeSourceArray;
// Distance per complete two-step walk cycle, an authored game animation scale.
// Lower analog movement keeps smaller steps; full stand-walk near 1.3 m/cycle.
// Original source walk clip cadence at 1.2 s and contacts retained.
const SOURCE_WALK_STRIDE_M=.846;
const damp=(a,b,dt,k=10)=>a+(b-a)*(1-Math.exp(-dt*k));
const qA=new T.Quaternion(),qB=new T.Quaternion(),qD=new T.Quaternion(),qE=new T.Quaternion(),vA=new T.Vector3(),vB=new T.Vector3();
let libraryPromise=null;
async function library(){
 if(!libraryPromise)libraryPromise=import('../assets/astronaut-animations/astra-motion-clips-v113.mjs').then(({default:d})=>{
  const clips={};for(const [name,c]of Object.entries(d.clips))clips[name]={...c,q:decode(c.q,Int16Array),t:decode(c.t,Float32Array)};
  return {...d,clips};
 });return libraryPromise;
}
function assertRig(rig,d){
 if(rig.meta.jointNames.length!==71||rig.meta.jointNames.some((n,i)=>n!==d.jointNames[i]||rig.parents[i]!==d.parents[i]))return false;
 const a=rig.correction.elements,b=d.sourceBasis;for(let row=0;row<4;row++)for(let col=0;col<4;col++)if(Math.abs(a[col*4+row]-b[row][col])>1e-5)return false;
 return true;
}
function makeState(d,rig){
 const st={d,current:'idle',time:0,fade:1,fadeSeconds:.16,from:null,output:new Float32Array(71*7),sample:new Float32Array(71*7),aux:new Float32Array(71*7),idle:new Float32Array(71*7),stance:'stand',transition:null,pendingAction:null,phase:0,headYaw:0,headPitch:0,raise:0,side:0,reach:0,lastYaw:null,lastY:null,stairDirection:1,airborne:false,landing:false,seat:0,groundY:0,soleGroups:[],soleCandidates:[[],[]],plantAnchors:[null,null],plantOffsets:[new T.Vector3(),new T.Vector3()],plantParent:null,plantRoot:null,plantYaw:null,plantClip:null,descendants:[],visibleClip:'idle',contact:[]};
 for(let i=0;i<71;i++)st.descendants[i]=Array.from({length:71},(_,n)=>n).filter(n=>{let k=n;while(k>=0){if(k===i)return true;k=rig.parents[k]}return false});
 // Determine source foot-sole candidates from actual source skin weights (including independent controllers).
 for(const part of rig.parts){
  const tags=new Int8Array(part.count);for(let i=0;i<part.count;i++){
   let l=0,r=0;for(let j=0;j<4;j++){const index=part.joints[i*4+j],w=part.weights[i*4+j];if([8,9,16].includes(index))l+=w;if([13,14,15].includes(index))r+=w;}
   if(l>.5)tags[i]=1;else if(r>.5)tags[i]=2;
  }const pi=st.soleGroups.length;st.soleGroups.push(tags);for(let i=0;i<tags.length;i++)if(tags[i])st.soleCandidates[tags[i]-1].push([pi,i]);
 }
 sampleClip(d,'idle',0,st.output);st.idle.set(st.output);return st;
}
export async function attachAstraMotion(root){const rig=root?.userData.userRig;if(!rig)return false;if(rig.astraMotion)return true;if(rig.astraMotionLoading)return rig.astraMotionLoading;
 rig.astraMotionLoading=library().then(d=>{if(!assertRig(rig,d))return false;rig.astraMotion=makeState(d,rig);return true;}).catch(()=>false);return rig.astraMotionLoading;}
export async function loadUserAstronaut(opts={}){const [root]=await Promise.all([loadFallback(opts),library().catch(()=>null)]);await attachAstraMotion(root);return root;}
export function requestAstraAction(root,name){const st=root?.userData.userRig?.astraMotion;if(!st||!['pickup','tool_use','sample_collection'].includes(name))return false;st.pendingAction=name;st.actionWait=0;return true;}
function sampleClip(d,name,time,out){
 const c=d.clips[name],f=clamp(time*c.fps,0,c.frames-1),a=Math.floor(f),b=Math.min(c.frames-1,a+1),t=f-a,qt=c.q;
 let tr=d.restTranslation;
 for(let i=0;i<71;i++){
  const ia=(a*71+i)*4,ib=(b*71+i)*4,p=i*7;
  qA.set(qt[ia]/32767,qt[ia+1]/32767,qt[ia+2]/32767,qt[ia+3]/32767).normalize();
  qB.set(qt[ib]/32767,qt[ib+1]/32767,qt[ib+2]/32767,qt[ib+3]/32767).normalize();qA.slerp(qB,t);out[p]=qA.x;out[p+1]=qA.y;out[p+2]=qA.z;out[p+3]=qA.w;
  const j=d.roots.indexOf(i);
  if(j>=0){const ia=(a*4+j)*3,ib=(b*4+j)*3;for(let k=0;k<3;k++)out[p+4+k]=c.t[ia+k]+(c.t[ib+k]-c.t[ia+k])*t;}
  else for(let k=0;k<3;k++)out[p+4+k]=tr[i][k];
 }
 return out;
}
function setClip(st,name,time=null,fade=.16){
 if(name===st.current)return;
 st.from=st.output.slice();st.fade=0;st.fadeSeconds=fade;st.current=name;st.time=time===null?(st.d.clips[name].loop&&['walk','run','stairs_up','stairs_down','crawl'].includes(name)?st.phase*st.d.clips[name].duration:0):time;
}
function lerpPose(a,b,t,out){for(let i=0;i<71;i++){let p=i*7;qA.fromArray(a,p);qB.fromArray(b,p);qA.slerp(qB,t);qA.toArray(out,p);for(let k=4;k<7;k++)out[p+k]=a[p+k]+(b[p+k]-a[p+k])*t;}}
function additive(st,rig,joint,axis,radians){if(Math.abs(radians)<1e-5)return;const p=joint*7;qA.fromArray(st.output,p).multiply(qD.setFromAxisAngle(rig.axes[joint][axis],radians)).normalize().toArray(st.output,p);}
function choose(st,root,g,dt){
 const d=st.d,desired=['stand','crouch','prone'].includes(g.stance)?g.stance:'stand',speed=Math.max(0,Number(g.speed)||0),move=speed>.10;
 // Source clips measured from their authored stance displacement: .846 m walk, 1.76 m run;
 // stair cycle 2 actual game treads .5067m. Controller remains authoritative.
 const stride=sourceMotionCycleM({stance:desired,speed,sprint:g.sprint,climbing:g.climbing});st.strideM=stride;
 const travel=Number.isFinite(g.strideDistance)?Math.max(0,g.strideDistance):speed*dt;st.phase=(st.phase+(move&&!g.reduced?travel/stride:0))%1;
 const yaw=root.rotation.y,turn=st.lastYaw===null?0:wrap(yaw-st.lastYaw);st.lastYaw=yaw;
 const y=Number(g.worldFootY??root.position.y);if(st.lastY!==null&&Math.abs(y-st.lastY)>.002)st.stairDirection=y>st.lastY?1:-1;st.lastY=y;if(g.stairsDirection===1||g.stairsDirection===-1)st.stairDirection=g.stairsDirection;
 const seat=clamp(Number(g.seatBlend)||0),grounded=g.grounded!==false;
 if(seat>0.001){st.seat=seat;st.transition=null;st.airborne=false;st.landing=false;setClip(st,seat>.995?'seated':'seat_entry',0,.10);st.time=seat>.995?(st.time+dt)%d.clips.seated.duration:seat*d.clips.seat_entry.duration;return;}
 if(st.seat>.02){st.seat=0;st.transition={name:'seat_exit',end:'stand'};setClip(st,'seat_exit',0,.12);}
 if(!grounded){if(!st.airborne){st.airborne=true;st.landing=false;st.transition=null;setClip(st,'jump_land',.45,.10);}st.time=Math.min(1.15,st.time+dt);return;}
 if(st.airborne){st.airborne=false;st.landing=true;setClip(st,'jump_land',1.242,.10);st.time=Math.max(st.time,1.242);}
 if(st.landing){st.time+=dt;if(st.time<d.clips.jump_land.duration)return;st.landing=false;}
 if(st.transition){st.time+=dt*(g.reduced?6:1);if(st.time<d.clips[st.transition.name].duration)return;st.stance=st.transition.end||st.stance;st.transition=null;}
 // Stance entry/exit sequences preserve authored endpoints; prone/crouch changes pass via stand.
 if(desired!==st.stance){
  let name,end;if(st.stance==='prone'){name='rise_prone';end='stand';}else if(st.stance==='crouch'){name='stand_up';end='stand';}else if(desired==='prone'){name='to_prone';end='prone';}else{name='crouch_down';end='crouch';}
  st.transition={name,end};setClip(st,name,0,desired==='prone'?.22:.16);return;
 }
 if(st.pendingAction&&move){st.actionWait=(st.actionWait||0)+dt;if(st.actionWait>.65)st.pendingAction=null;}
 if(st.pendingAction&&desired==='stand'&&!move){const name=st.pendingAction;st.pendingAction=null;st.transition={name,end:'stand'};setClip(st,name,0,.15);return;}
 if(!move&&desired==='stand'&&Math.abs(turn)>.037&&Math.abs(turn)<.6&&!g.reduced){const name=turn>0?'turn_left':'turn_right';st.transition={name,end:'stand'};setClip(st,name,0,.14);return;}
 let name;if(desired==='prone')name=move?'crawl':'prone_idle';else if(desired==='crouch')name='crouch_idle';else if(move&&g.climbing)name=st.stairDirection>0?'stairs_up':'stairs_down';else if(move)name=g.sprint?'run':'walk';else name='idle';
 setClip(st,name,null,desired==='prone'?.24:.16);
 if(['walk','run','crawl','stairs_up','stairs_down'].includes(name))st.time=st.phase*d.clips[name].duration;
 else st.time=(st.time+(g.reduced?0:dt))%d.clips[name].duration;
 st.crouchMove=desired==='crouch'&&move&&!g.reduced;
}
function applyPose(st,rig,g,dt){
 sampleClip(st.d,st.current,st.time,st.sample);
 // The supplied library has no moving crouch cycle. Reuse crouch idle and add a
 // deliberately small phase-synced lower-leg walk delta as game-only adaptation.
 if(st.current==='crouch_idle'&&st.crouchMove){
  sampleClip(st.d,'walk',st.phase*st.d.clips.walk.duration,st.aux);
  for(const i of [5,6,7,8,10,11,12,13,24,25,26,48,49,50]){
   const p=i*7;qA.fromArray(st.idle,p).invert().multiply(qB.fromArray(st.aux,p));qD.identity().slerp(qA,.26);qB.fromArray(st.sample,p).multiply(qD).normalize().toArray(st.sample,p);
  }
 }
 if(st.from&&st.fade<1){st.fade=clamp(st.fade+dt/Math.max(.01,st.fadeSeconds));lerpPose(st.from,st.sample,st.fade*st.fade*(3-2*st.fade),st.output);if(st.fade>=1)st.from=null;}else st.output.set(st.sample);
 // Head and arm controls are additive to sampled clip, never replace gait.
 st.headYaw=damp(st.headYaw,clamp(g.headYaw||0,-1.05,1.05),dt,12);st.headPitch=damp(st.headPitch,clamp(g.headPitch||0,-.46,.46),dt,12);
 st.raise=damp(st.raise,g.gesture==='raise'?1:0,dt,8);st.side=damp(st.side,g.gesture==='side'?1:0,dt,8);st.reach=damp(st.reach,g.gesture==='reach'?1:0,dt,10);
 for(const [i,w]of [[20,.35],[21,.45],[22,.20]]){additive(st,rig,i,1,st.headYaw*w);additive(st,rig,i,0,-st.headPitch*w);}
 const freeArms=st.stance==='prone'||['crawl','pickup','sample_collection','tool_use','seat_entry','seated','seat_exit'].includes(st.current)?0:1;
 for(const [i,j,sign]of [[24,25,1],[48,49,-1]]){
  additive(st,rig,i,0,(-1.7*st.raise-.78*st.reach)*freeArms);additive(st,rig,i,2,sign*1.15*st.side*freeArms);additive(st,rig,j,0,(-.18*st.raise-.32*st.reach)*freeArms);
 }
}
function calculateGlobals(st,rig,rawTurn=false){
 const d=st.d;
 for(let i=0;i<71;i++){
  const p=i*7;vA.fromArray(st.output,p+4);qA.fromArray(st.output,p).normalize();vB.fromArray(d.restScale[i]);rig.local[i].compose(vA,qA,vB);
  const g=rig.global[i];g.copy(rig.local[i]);if(rig.parents[i]>=0)g.premultiply(rig.global[rig.parents[i]]);
 }
 // Turn clips rotate the source roots in place; the movement controller already
 // turns actor yaw. Cancel authored quarter-turn yaw so we keep steps but avoid double rotation.
 if(!rawTurn&&(st.current==='turn_left'||st.current==='turn_right')){
  const current=new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[0])),rest=new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.restGlobal[0]));const rel=current.multiply(rest.invert()).elements,rad=Math.atan2(rel[8],rel[10]);
  const cancel=rig.correctionInverse.clone().multiply(new T.Matrix4().makeRotationY(-rad)).multiply(rig.correction);
  for(const g of rig.global)g.premultiply(cancel);
 }
 updateSkin(rig);
}
function updateSkin(rig){for(let i=0;i<71;i++)rig.skin[i].copy(rig.correction).multiply(rig.global[i]).multiply(rig.inverseBind[i]);}
function skin(rig,st,write=true){
 const mats=rig.skin.map(m=>m.elements);let minY=Infinity,maxY=-Infinity;
 const sole=[{y:Infinity,x:0,z:0},{y:Infinity,x:0,z:0}];
 for(let k0=0;k0<rig.parts.length;k0++){
  const part=rig.parts[k0],tags=st.soleGroups[k0],{rest,normals,joints,weights,mesh}=part,pos=mesh.geometry.attributes.position.array,norm=mesh.geometry.attributes.normal.array;
  for(let v=0,i=0;v<part.count;v++,i+=3){
   const x=rest[i],y=rest[i+1],z=rest[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2],o=v*4;let px=0,py=0,pz=0,vx=0,vy=0,vz=0;
   for(let k=0;k<4;k++){const w=weights[o+k];if(w<=0)continue;const m=mats[joints[o+k]];px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);if(write){vx+=w*(m[0]*nx+m[4]*ny+m[8]*nz);vy+=w*(m[1]*nx+m[5]*ny+m[9]*nz);vz+=w*(m[2]*nx+m[6]*ny+m[10]*nz);}}
   minY=Math.min(minY,py);maxY=Math.max(maxY,py);if(tags[v]&&py<sole[tags[v]-1].y)sole[tags[v]-1]={y:py,x:px,z:pz};
   if(write){pos[i]=px;pos[i+1]=py;pos[i+2]=pz;const d=Math.hypot(vx,vy,vz)||1;norm[i]=vx/d;norm[i+1]=vy/d;norm[i+2]=vz/d;}
  }
  if(write){mesh.geometry.attributes.position.needsUpdate=true;mesh.geometry.attributes.normal.needsUpdate=true;}
 }
 rig.bounds={minY,maxY};return sole;
}
const gamePos=(rig,i)=>new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.global[i]));
function applyGameTransform(rig,st,ids,mat){const source=rig.correctionInverse.clone().multiply(mat).multiply(rig.correction);for(const i of ids)rig.global[i].premultiply(source);}
function rotateSubtree(rig,st,index,pivot,q){const mat=new T.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(new T.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));applyGameTransform(rig,st,st.descendants[index],mat);}
function adjustAnkleTarget(rig,st,leg,delta){
 const [hip,knee,ankle,controller]=leg===0?[5,7,8,16]:[10,12,13,15];if(delta.lengthSq()<.000016)return false;
 const H=gamePos(rig,hip),K=gamePos(rig,knee),A=gamePos(rig,ankle),target=A.clone().add(new T.Vector3(delta.x,clamp(delta.y,-.18,.22),delta.z)),u=target.clone().sub(H);let dist=u.length();if(dist<1e-6)return false;u.normalize();
 const L1=H.distanceTo(K),L2=K.distanceTo(A);dist=clamp(dist,Math.abs(L1-L2)+.004,L1+L2-.004);target.copy(H).addScaledVector(u,dist);
 let bend=K.clone().sub(H);bend.addScaledVector(u,-bend.dot(u));if(bend.lengthSq()<1e-6)bend.set(0,0,1).addScaledVector(u,-u.z);bend.normalize();
 const a=(L1*L1-L2*L2+dist*dist)/(2*dist),b=Math.sqrt(Math.max(0,L1*L1-a*a)),nextK=H.clone().addScaledVector(u,a).addScaledVector(bend,b);
 const oldFootQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[ankle])));
 let q=new T.Quaternion().setFromUnitVectors(K.clone().sub(H).normalize(),nextK.clone().sub(H).normalize());rotateSubtree(rig,st,hip,H,q);
 const movedK=gamePos(rig,knee),movedA=gamePos(rig,ankle);
 q.setFromUnitVectors(movedA.clone().sub(movedK).normalize(),target.clone().sub(movedK).normalize());rotateSubtree(rig,st,knee,movedK,q);
 const current=gamePos(rig,ankle),footQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rig.correction.clone().multiply(rig.global[ankle])));q.copy(oldFootQ).multiply(footQ.invert());rotateSubtree(rig,st,ankle,current,q);
 const d=current.clone().sub(A);applyGameTransform(rig,st,st.descendants[controller],new T.Matrix4().makeTranslation(d.x,d.y,d.z));st.legLengthError=Math.max(st.legLengthError||0,Math.abs(gamePos(rig,hip).distanceTo(gamePos(rig,knee))-L1),Math.abs(gamePos(rig,knee).distanceTo(gamePos(rig,ankle))-L2));return true;
}
// Expand the original forward/back walk excursion around that foot's source-rest
// ankle using articulated leg reach, not character/mesh scaling. A small visual
// pelvis adjustment only as needed keeps the original segment lengths and avoids
// wrenching an extended leg. Source contacts and all other clips are unchanged.
function extendWalkPose(st,rig,g){
 if(st.current!=='walk'||g.climbing||st.stance!=='stand'||g.grounded===false||g.reduced)return false;
 const blend=st.from&&st.fade<1?st.fade*st.fade*(3-2*st.fade):1;
 const factor=1+(Math.max(1,st.strideM/SOURCE_WALK_STRIDE_M)-1)*blend;
 const legs=[[5,7,8],[10,12,13]],targets=[];let lower=-Infinity;
 for(const [hip,knee,ankle] of legs){
  const H=gamePos(rig,hip),K=gamePos(rig,knee),A=gamePos(rig,ankle),rest=new T.Vector3().setFromMatrixPosition(rig.correction.clone().multiply(rig.restGlobal[ankle]));
  const targetZ=rest.z+(A.z-rest.z)*factor,deltaZ=clamp(targetZ-A.z,-.25,.25);
  const horizontal=Math.hypot(A.x-H.x,A.z+deltaZ-H.z),len=H.distanceTo(K)+K.distanceTo(A)-.008;
  const vMax=Math.sqrt(Math.max(0,len*len-horizontal*horizontal));
  lower=Math.max(lower,H.y-A.y-vMax);
  targets.push({deltaZ});
 }
 lower=clamp(lower,-.045,.05);
 if(Math.abs(lower)>.003)applyGameTransform(rig,st,Array.from({length:71},(_,i)=>i),new T.Matrix4().makeTranslation(0,-lower,0));
 let changed=Math.abs(lower)>.003;
 for(let j=0;j<2;j++)changed=adjustAnkleTarget(rig,st,j,new T.Vector3(0,lower,targets[j].deltaZ))||changed;
 if(changed)updateSkin(rig);return changed;
}
function supportFeet(st){
 const walk=st.current==='crouch_idle'&&st.crouchMove,clip=st.d.clips[walk?'walk':st.current],t=walk?st.phase*clip.duration:st.time;return [8,13].map(n=>(clip.contacts?.['ankle'+n]||[]).some(([a,b])=>t>=a-.002&&t<=b+.002));
}
function sampleSoles(rig,st){
 const mats=rig.skin.map(m=>m.elements),sole=[{y:Infinity,x:0,z:0},{y:Infinity,x:0,z:0}];
 for(let leg=0;leg<2;leg++)for(const [p0,v] of st.soleCandidates[leg]){const p=rig.parts[p0],i=v*3,j=v*4,x=p.rest[i],y=p.rest[i+1],z=p.rest[i+2];let px=0,py=0,pz=0;
  for(let k=0;k<4;k++){const w=p.weights[j+k];if(w<=0)continue;const m=mats[p.joints[j+k]];px+=w*(m[0]*x+m[4]*y+m[8]*z+m[12]);py+=w*(m[1]*x+m[5]*y+m[9]*z+m[13]);pz+=w*(m[2]*x+m[6]*y+m[10]*z+m[14]);}
  if(py<sole[leg].y)sole[leg]={y:py,x:px,z:pz};
 }return sole;
}
function resetPlants(st){st.plantAnchors=[null,null];for(const o of st.plantOffsets)o.set(0,0,0);st.plantRoot=null;st.plantClip=null;st.plantParent=null;st.plantYaw=null;}
function plantDeltas(root,rig,st,g,support,dt){
 const dx=[new T.Vector3(),new T.Vector3()],clip=st.current,loop=['walk','run','stairs_up','stairs_down','crouch_idle','idle'].includes(clip);
 if(!root||!loop||g.reduced||g.grounded===false||st.transition){resetPlants(st);return dx;}
 const yaw=root.rotation.y,kind=st.crouchMove?'crouch_walk':clip,parent=root.parent;
 if(st.plantParent!==parent||st.plantClip!==kind||!st.plantRoot||st.plantRoot.distanceTo(root.position)>.65||Math.abs(wrap(yaw-(st.plantYaw??yaw)))>.70){resetPlants(st);st.plantParent=parent;st.plantClip=kind;}
 st.plantRoot=root.position.clone();st.plantYaw=yaw;const inv=root.quaternion.clone().invert();
 for(let j=0;j<2;j++){const ankle=gamePos(rig,j===0?8:13),anchor=ankle.clone().applyQuaternion(root.quaternion).add(root.position);
  if(support[j]){
   if(!st.plantAnchors[j])st.plantAnchors[j]=anchor;
   const q=st.plantAnchors[j].clone().sub(root.position).applyQuaternion(inv).sub(ankle);q.y=0;
   // Bounded to original leg reach. A very fast reposition/turn releases an
   // anchor instead of dragging the source boot or stretching its limb.
   if(q.length()>.25){q.setLength(.25);st.plantAnchors[j]=ankle.clone().add(q).applyQuaternion(root.quaternion).add(root.position);}
   dx[j].copy(q);st.plantOffsets[j].copy(q);
  }else{st.plantAnchors[j]=null;st.plantOffsets[j].multiplyScalar(Math.exp(-Math.min(.1,dt)*19));if(st.plantOffsets[j].length()<.004)st.plantOffsets[j].set(0,0,0);dx[j].copy(st.plantOffsets[j]);}
 }return dx;
}
function contactCorrection(st,rig,g,sole,root=null,dt=.033){
 const clip=st.current,support=supportFeet(st);st.contact=support;let changed=false;
 if(st.airborne){resetPlants(st);const dy=-rig.bounds.minY;if(Math.abs(dy)>.005){applyGameTransform(rig,st,st.descendants[0].length===71?st.descendants[0]:Array.from({length:71},(_,i)=>i),new T.Matrix4().makeTranslation(0,dy,0));changed=true;}return changed;}
 if((st.stance==='prone'||clip==='crawl')&&rig.bounds.minY<-.006){resetPlants(st);applyGameTransform(rig,st,Array.from({length:71},(_,i)=>i),new T.Matrix4().makeTranslation(0,Math.min(.05,-rig.bounds.minY),0));return true;}
 if(typeof g.footGroundAt!=='function'||st.stance==='prone'||['seat_entry','seated','seat_exit','to_prone','rise_prone'].includes(clip)){resetPlants(st);return false;}
 const delta=plantDeltas(root,rig,st,g,support,dt),dy=[null,null];
 for(let j=0;j<2;j++)if(support[j]&&Number.isFinite(sole[j].y)){const want=g.footGroundAt(sole[j].x+delta[j].x,sole[j].z+delta[j].z);if(Number.isFinite(want)&&Math.abs(want-sole[j].y)<.30)dy[j]=want-sole[j].y;}
 // Existing visual root-height support correction; original capsule/game root
 // and both actual source leg segment lengths remain authoritative.
 const lower=clamp(Math.min(0,...dy.filter(v=>v!==null)),-.12,0),shift=lower<-.008?lower:0;
 if(shift){applyGameTransform(rig,st,Array.from({length:71},(_,i)=>i),new T.Matrix4().makeTranslation(0,shift,0));changed=true;}
 for(let j=0;j<2;j++){if(dy[j]!==null)delta[j].y=dy[j]-shift;if(delta[j].lengthSq()>.000016)changed=adjustAnkleTarget(rig,st,j,delta[j])||changed;}
 return changed;
}
export function poseAstraClip(root,name,t=0,{headYaw=0,headPitch=0,gesture='none',footGroundAt,rawSource=false,exactHead=false}={}){
 const rig=root?.userData.userRig,st=rig?.astraMotion;if(!st||!st.d.clips[name])return false;
 resetPlants(st);st.current=name;st.time=clamp(t,0,st.d.clips[name].duration);st.fade=1;st.from=null;st.crouchMove=false;st.airborne=false;sampleClip(st.d,name,st.time,st.output);
 // Explicit bridge pose sampling follows the already controlled camera look.
 // Repeated rendering at the same pose/time must not advance head damping.
 // Other source locomotion, guide and vehicle callers retain their existing smoothing.
 if(exactHead){st.headYaw=clamp(headYaw||0,-1.05,1.05);st.headPitch=clamp(headPitch||0,-.46,.46);}
 if(exactHead||headYaw||headPitch||gesture!=='none')applyPose(st,rig,{headYaw,headPitch,gesture},.1);
 calculateGlobals(st,rig,rawSource);let sole=skin(rig,st,true);if(!rawSource&&contactCorrection(st,rig,{footGroundAt},sole)){updateSkin(rig);sole=skin(rig,st,true);}rig.motionDiagnostics={clip:name,time:st.time,sole,bounds:rig.bounds,support:st.contact};return true;
}
export function poseUserAstronaut(root,g={}){
 const rig=root?.userData.userRig;if(!rig)return;
 if(!rig.astraMotion){attachAstraMotion(root);fallbackPose(root,g);return;}
 const st=rig.astraMotion,dt=clamp(Number(g.dt)||.033,.001,.1);if(g.actionClip&&g.actionClip!==st.lastAction){requestAstraAction(root,g.actionClip);st.lastAction=g.actionClip;}else if(!g.actionClip)st.lastAction=null;
 st.legLengthError=0;choose(st,root,g,dt);applyPose(st,rig,g,dt);calculateGlobals(st,rig);extendWalkPose(st,rig,g);const pre=st.airborne||st.stance==='prone'||st.current==='crawl'?skin(rig,st,false):sampleSoles(rig,st);if(contactCorrection(st,rig,g,pre,root,dt))updateSkin(rig);let sole=skin(rig,st,true);
 // Actual terrain or discrete stair treads may change under the final weighted sole
 // point after IK; refine only residual source-height mismatches, with leg reach unchanged.
 if((g.climbing||st.current==='walk')&&typeof g.footGroundAt==='function'&&!st.airborne){let refine=false;for(let j=0;j<2;j++)if(st.contact[j]){const want=g.footGroundAt(sole[j].x,sole[j].z),dy=want-sole[j].y;if(Number.isFinite(dy)&&Math.abs(dy)>.022&&Math.abs(dy)<.26)refine=adjustAnkleTarget(rig,st,j,new T.Vector3(0,dy,0))||refine;}if(refine){updateSkin(rig);sole=skin(rig,st,true);}}
 rig.gait={active:g.speed>.10?1:0,phase:st.phase,legs:st.contact.map((v,i)=>({stance:v,phase:st.phase+i*.5})),stance:st.stance,headYaw:st.headYaw,posture:{crouch:st.stance==='crouch'?1:0,prone:st.stance==='prone'?1:0,seat:st.seat}};
 rig.motionDiagnostics={clip:st.current,time:st.time,sole,bounds:rig.bounds,support:st.contact,plantLocked:st.plantAnchors.map(Boolean),legLengthErrorM:st.legLengthError||0,groundReference:g.groundReference||'local game floor',strideM:st.strideM,source:'Astra actual action curves; stand walk retimed/leg reach corrected in game'};root.userData.motionClip=st.current;
}
