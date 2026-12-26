// Fictional cinematic scale and staging, not a real trajectory or engineering
// model. The observed Earth texture and NASA black-hole visualization are
// retained as credited references, never evidence of a real encounter.
import {terrainHeight,SITES} from './surface-physics-v091-core.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},lerp=(a,b,t)=>a+(b-a)*t;
export const SHOTS=Object.freeze([
 {duration:11200,art:'earth',subtitles:[[600,'Mission control: Surveyor, departure cleared.'],[4200,'Surveyor: Earth is behind us. Beginning the survey.'],[8200,'Telemetry: Navigation signal remains nominal.']]},
 {duration:13500,art:'hole',subtitles:[[500,'Surveyor: Control, I have lost the star fix.'],[3800,'Navigation: Uncatalogued gravitational source detected.'],[6900,'Surveyor: Keeping clear of the horizon. I cannot get a position.'],[10400,'Navigation: Experimental displacement drive fault.'],[12100,'Signal lost.']]},
 {duration:17600,art:'surface',subtitles:[[400,'Surveyor: Unknown rocky body ahead. Emergency descent.'],[4800,'Terrain proximity. Cabin systems damaged.'],[8700,'Impact detected.'],[12800,'Surveyor: …Control? No response.'],[15400,'I need to find out where I am.']]}
]);
function add(a,b){return a.map((v,i)=>v+b[i]);}
function mix(a,b,t){return a.map((v,i)=>lerp(v,b[i],t));}
export function cinematicPlan(index,u,reduced=false){
 u=clamp(u);const t=reduced?u:smooth(0,1,u),first=1-smooth(0,.055,u);let p;
 if(index===0){
  const ship=[lerp(-4,9,t),lerp(.2,2.2,t),lerp(-1,17,t)],offset=mix([17,9,35],[8,4,20],smooth(0,1,u));
  p={ship,camera:add(ship,offset),look:add(ship,[-7+4*t,-2,-8+5*t]),yaw:.54,pitch:0,roll:.035*(1-t),fov:43,fade:Math.max(first,smooth(.92,1,u)),fadeColor:'black',location:u<.45?'EARTH ORBIT · DEPARTURE':'DEPARTURE · SURVEYOR',earthRotation:.21+t*.21};
 }else if(index===1){
  const pass=smooth(.18,.88,u),ship=[lerp(-8,8,pass),-4-.55*Math.sin(pass*Math.PI),lerp(1,0,pass)],fault=smooth(.73,.94,u),shake=reduced?0:Math.sin(u*61)*.08*fault;
  p={ship,camera:[8+2*pass+shake,3.5,23-3*pass],look:[0,-.45,0],yaw:.52+.54*pass,pitch:.07*fault,roll:.22*fault,fov:44,fade:Math.max(first,smooth(.95,1,u)),fadeColor:'black',holeOpacity:smooth(.15,.40,u),holeScale:1.02+.14*pass,location:u<.30?'DEEP SPACE · NAVIGATION LOST':u<.78?'BLACK HOLE VICINITY · OUTSIDE HORIZON':'FICTIONAL DRIVE DISPLACEMENT'};
 }else{
  const landing=smooth(0,.52,u),x=lerp(-95,SITES.ship.x,landing),z=lerp(-118,SITES.ship.z,landing),height=lerp(57,0,landing),ship=[x,terrainHeight(x,z)+height-.03,z];
  const yaw=lerp(.80,.14,landing),wake=smooth(.71,.96,u),walk=smooth(.72,.90,u),spawn=[0,terrainHeight(0,0),0];
  const impact=smooth(.44,.52,u)*(1-smooth(.52,.67,u)),shake=reduced?0:Math.sin(u*157)*impact*.20,cut=smooth(.605,.66,u)*(1-smooth(.68,.735,u));
  if(u<.68){const offset=mix([25,12,32],[11,5,16],landing);p={ship,camera:add(ship,[offset[0]+shake,offset[1],offset[2]]),look:add(ship,[0,2.1,0]),yaw,pitch:lerp(-.14,0,landing),roll:lerp(.23,0,landing),fov:50,fade:Math.max(first,cut),location:u<.47?'UNKNOWN WORLD · EMERGENCY DESCENT':'IMPACT · SIGNAL LOST',dust:impact,wake:false};}
  else{const camera=mix([3.4,terrainHeight(3.4,4)+2.4,4],[0,spawn[1]+1.61,0],wake),look=mix([SITES.ship.x,terrainHeight(SITES.ship.x,SITES.ship.z)+2.5,SITES.ship.z],[0,spawn[1]+1.61,-12],wake);
   p={ship:[SITES.ship.x,terrainHeight(SITES.ship.x,SITES.ship.z)-.03,SITES.ship.z],camera,look,yaw:.14,pitch:0,roll:0,fov:lerp(50,69,wake),fade:cut,location:'UNKNOWN WORLD · SOL 1',wake:true,dust:0,crew:[lerp(.65,0,walk),lerp(2.3,0,walk)],walk,crewVisible:u<.925,meter:u>.94};}
  p.fadeColor='black';
 }
 if(reduced){p.fade=Math.min(.85,p.fade||0);p.roll=0;}
 return p;
}
// Story time advances on visible animation frames only, never by hidden-tab wall
// clock. Ignore long suspension deltas and cap unusually slow frame gaps.
export function cinemaTick(elapsed,last,now,hidden=false){
 if(hidden)return {elapsed,last:null};
 if(last===null||!Number.isFinite(last)||now-last>350||now<last)return {elapsed,last:now};
 return {elapsed:elapsed+Math.min(160,Math.max(0,now-last)),last:now};
}
