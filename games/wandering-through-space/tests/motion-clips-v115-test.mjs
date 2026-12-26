import assert from 'node:assert/strict';import {loadUserAstronaut,poseAstraClip,poseUserAstronaut,requestAstraAction} from '../src/antropik-motion-v113.mjs';
const root=await loadUserAstronaut({software:true}),r=root.userData.userRig;assert(r.astraMotion,'source rig matched 71 joints');
const bounds={};for(const [name,c]of Object.entries(r.astraMotion.d.clips)){
 let lo=Infinity,hi=-Infinity,footErr=0,delta=0,first=null;
 for(let k=0;k<=6;k++){const t=c.duration*k/6;assert(poseAstraClip(root,name,t));const b=r.bounds;lo=Math.min(lo,b.minY);hi=Math.max(hi,b.maxY);assert(Number.isFinite(b.minY)&&Number.isFinite(b.maxY));const p=r.parts[0].mesh.geometry.attributes.position.array;assert(p.every(Number.isFinite));if(!first)first=p.slice();else for(let i=0;i<p.length;i+=17)delta=Math.max(delta,Math.abs(p[i]-first[i]));for(let j=0;j<2;j++)if(r.motionDiagnostics.support[j])footErr=Math.max(footErr,Math.abs(r.motionDiagnostics.sole[j].y));}
 bounds[name]={lo,hi,footErr,delta};console.log(name,bounds[name]);
 if(!['idle','crouch_idle','prone_idle','seated'].includes(name))assert(delta>.015);
}
assert(bounds.prone_idle.hi<.75);assert(bounds.crouch_idle.hi<1.5);assert(bounds.idle.hi>1.7);assert(bounds.run.delta>.1);
function step(o,n){for(let i=0;i<n;i++)poseUserAstronaut(root,{dt:.033,...o});}
step({stance:'stand',speed:0},100);step({stance:'stand',speed:1,strideDistance:.033},40);assert.equal(root.userData.motionClip,'walk');
step({stance:'crouch',speed:0},70);assert.equal(root.userData.motionClip,'crouch_idle');step({stance:'prone',speed:.4,strideDistance:.013},130);assert.equal(root.userData.motionClip,'crawl');step({stance:'stand',speed:0},110);assert.equal(root.userData.motionClip,'idle');
step({grounded:false,stance:'stand'},16);assert.equal(root.userData.motionClip,'jump_land');assert(Math.abs(r.bounds.minY)<.003);step({grounded:true,stance:'stand'},55);assert.equal(root.userData.motionClip,'idle');
step({stance:'stand',speed:.8,climbing:true,stairsDirection:-1,strideDistance:.025},40);assert.equal(root.userData.motionClip,'stairs_down');step({stance:'stand',speed:0,seatBlend:.66},30);assert.equal(root.userData.motionClip,'seat_entry');step({stance:'stand',speed:0,seatBlend:1},30);assert.equal(root.userData.motionClip,'seated');step({stance:'stand',speed:0,seatBlend:0},70);assert.equal(root.userData.motionClip,'idle');
assert(requestAstraAction(root,'pickup'));step({stance:'stand',speed:0},10);assert.equal(root.userData.motionClip,'pickup');step({stance:'stand',speed:0},85);
poseAstraClip(root,'idle',.5);let h0=r.global[22].elements.slice(),l0=r.global[8].elements.slice();poseAstraClip(root,'idle',.5,{headYaw:.7,headPitch:.25,gesture:'raise'});assert(r.global[22].elements.some((x,i)=>Math.abs(x-h0[i])>.01));assert(r.global[8].elements.every((x,i)=>Math.abs(x-l0[i])<.00001));
console.log('PASS all actual clips finite & meaningful poses, stride/stance/jump/seated/stairs/action transitions, independent head overlay');
const slope=(x,z)=>.05*x/.17;
for(const [name,time]of [['idle',.5],['walk',.1],['walk',.7],['stairs_up',.65],['stairs_down',.65]]){
 poseAstraClip(root,name,time,{footGroundAt:slope});
 for(let j=0;j<2;j++)if(r.motionDiagnostics.support[j]){const v=r.motionDiagnostics.sole[j];assert(Math.abs(v.y-slope(v.x,v.z))<.01,name+' sampled support-foot terrain error');}
}
console.log('PASS all sampled support-feet on uneven slope; swing feet deliberately not locked');
