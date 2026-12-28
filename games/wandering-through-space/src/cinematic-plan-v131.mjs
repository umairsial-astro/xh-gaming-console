// Original storyboard. Scene-space distances are cinematic compositions, not
// an orbital trajectory or physically simulated event-horizon transit.
import {SITES,terrainHeight} from './surface-physics-machinery-mars-v124.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),add=(a,b)=>a.map((v,i)=>v+b[i]);
const seg=(u,a,b)=>clamp((u-a)/(b-a)),e=(u,a,b)=>smooth(a,b,u);
const edge=(u,a,b,w=.045)=>Math.max(1-smooth(a,a+w,u),smooth(b-w,b,u));
export const SHOTS=Object.freeze([
 {duration:12000,art:'earth',subtitles:[[450,'Mission control: Surveyor, orbital departure cleared.'],[5200,'Flight recorder: Navigation solution valid.'],[8700,'Surveyor: Deep-space survey initiated.']]},
 {duration:15000,art:'hole',subtitles:[[500,'Surveyor: I have lost the star fix.'],[4200,'Navigation: Strong gravitational source. Stand clear of the horizon.'],[9700,'Warning: Experimental displacement drive fault.'],[13100,'Flight recorder: Signal lost.']]},
 {duration:20800,art:'surface',subtitles:[[300,'Signal reacquired: Mars. Emergency descent.'],[7200,'Surveyor: Terrain radar active. Landing supports deployed.'],[11700,'Flight recorder: Hard ground contact.'],[13800,'Emergency egress recorded.'],[17000,'Suit systems restored. No radio contact.']]}
]);
export function cinematicPlan(index,u,reduced=false){
 u=clamp(u);let p;
 if(index===0){
  if(u<.43){const v=e(u,0,.43),ship=mix([2,.3,1],[5,.8,-2],v);p={mode:'earth',ship,camera:add(ship,mix([14,5,17],[10,4,18],v)),look:add(ship,[-4,-1,-3]),yaw:-.55,pitch:.02,roll:0,fov:46,fade:edge(u,0,.43,.035),location:'EARTH ORBIT / DEPARTURE',listener:'external'};}
  else if(u<.73){const v=e(u,.43,.73);p={mode:'cockpit',camera:mix([-.48,1.42,-2.76],[-.44,1.40,-2.93],v),look:[.25,1.02,-4.18],fov:65,fade:edge(u,.43,.73,.025),location:'SURVEYOR / FLIGHT DECK',listener:'cabin',fault:0,input:{forward:.28,right:.08,jump:true}};}
  else{const v=e(u,.73,1),ship=mix([1,.3,0],[4,1,-12],v);p={mode:'earth',ship,camera:add(ship,mix([13,5,17],[11,4,23],v)),look:add(ship,[-4,0,-3]),yaw:-.42,pitch:.025,roll:0,fov:47,fade:edge(u,.73,1,.035),location:'DEEP SPACE SURVEY / OUTBOUND',listener:'external'};}
 }else if(index===1){
  if(u<.32){const v=e(u,0,.32);p={mode:'cockpit',camera:mix([-.22,1.40,-3.18],[-.34,1.35,-3.36],v),look:[.22,1.02,-4.19],fov:59,fade:edge(u,0,.32,.025),location:'SURVEYOR / NAVIGATION FAULT',listener:'cabin',fault:v,input:{forward:.1,right:-.35,jump:false}};}
  else if(u<.72){const v=e(u,.32,.72),ship=mix([6,-2.3,0],[9,-1.5,-4],v);p={mode:'hole',ship,camera:[7+v,3.8,23-v*2],look:mix([1.3,-.65,0],[4.0,-.50,-1.6],v),yaw:.66+.20*v,pitch:.06,roll:.07*v,fov:50,fade:edge(u,.32,.72,.027),location:'BLACK HOLE VICINITY / OUTSIDE HORIZON',listener:'external',holeOpacity:1,holeScale:1.12+.09*v};}
  else{const v=e(u,.72,1),q=reduced?0:Math.sin(u*135)*.013*(1-v);p={mode:'cockpit',camera:[-.27+q,1.39,-3.25],look:[.2,1.07,-4.23],fov:59,fade:Math.max(1-smooth(.72,.76,u),smooth(.89,1,u)),location:'SURVEYOR / FICTIONAL DRIVE FAULT',listener:'cabin',fault:1,input:{forward:.85,right:-.8,jump:true},blackout:u>.96};}
 }else{
  if(u<.28){const v=e(u,0,.28),ship=mix([5,0,1],[4,-1,-4],v);p={mode:'mars',ship,camera:add(ship,mix([14,5,17],[12,4,20],v)),look:add(ship,[-5,-1.5,-4]),yaw:-.53,pitch:.035,roll:.025,fov:47,fade:edge(u,0,.28,.025),location:'MARS ORBIT / EMERGENCY APPROACH',listener:'external'};}
  else if(u<.66){const v=e(u,.28,.605),x=SITES.ship.x+34*(1-v),z=SITES.ship.z+40*(1-v),alt=36*(1-v),ship=[x,terrainHeight(x,z)+alt,z],landing=alt<.001;
   const impact=smooth(.592,.606,u)*(1-smooth(.606,.64,u)),shake=reduced?0:Math.sin(u*260)*impact*.12;
   const cOffset=mix([11,5.5,16],[7.6,3.2,12.8],v);
   p={mode:'descent',ship,altitude:alt,camera:add(ship,[cOffset[0]+shake,cOffset[1],cOffset[2]]),look:add(ship,[0,1.9,0]),yaw:.14+(.70-.14)*(1-v),pitch:.08*(1-v),roll:.065*(1-v),gear:smooth(.33,.54,u),plume:landing?0:.42+.46*e(u,.37,.60),dust:impact,fov:50,fade:Math.max(1-smooth(.28,.31,u),smooth(.635,.66,u)),location:u<.57?'MARS / GALE REGION / EMERGENCY DESCENT':'MARS / HARD TOUCHDOWN',listener:u>.60?'cabin':'external-atmosphere'};}
  else{
   const v=e(u,.67,.94),rise=seg(u,.73,.88),y=terrainHeight(0,0),fp=u>=.935;
   p={mode:'wake',ship:[SITES.ship.x,terrainHeight(SITES.ship.x,SITES.ship.z),SITES.ship.z],altitude:0,gear:1,yaw:.14,pitch:0,roll:0,plume:0,dust:0,crew:[0,y,0],rise,firstPerson:fp,
   camera:mix([2.15,y+.75,1.9],[1.147,y+2.44,3.99],v),look:mix([0,y+.35,-.3],[0,y+1.02,-.13],v),fov:69,
   fade:Math.max(1-smooth(.66,.705,u),smooth(.915,.934,u)*(1-smooth(.94,.963,u))),location:'MARS / GALE REGION / SOL 1',listener:'suit'};
  }
 }
 if(reduced){p.roll=0;p.fade=Math.min(1,p.fade);p.input=p.input?{forward:p.input.forward,right:0,jump:p.input.jump}:p.input;}
 return p;
}
// Visible elapsed time; hidden tabs never advance. Long suspension is ignored.
// A one-second slow CPU frame advances one second, not zero (old >350ms cutoff).
export function cinemaTick(elapsed,last,now,hidden=false){if(hidden)return {elapsed,last:null};if(last===null||!Number.isFinite(last)||!Number.isFinite(now)||now<last||now-last>5000)return {elapsed,last:now};return {elapsed:elapsed+Math.min(1000,Math.max(0,now-last)),last:now};}
