import * as T from '../vendor/three/three.module.min.js';
import {COMPACT_BODY} from './station-compact-body-v222.mjs';
// A fictional game walkway visually joins the actual native rear dock's
// port aisle to the measured local terrain. No real hardware design.
export const ASTRA_RAMP_ART='Astra native rear-port access ramp';
export const ASTRA_RAMP_LAYOUT=Object.freeze({upperX:-34.70,levelEndX:-36.10,lowerX:-52.00,centerZ:-4.50,halfWidth:.90,rows:34,columns:8});
const finite=Number.isFinite,lerp=(a,b,t)=>a+(b-a)*t;
export function makeAstraLandingRampSpec(field,park){
 const r=ASTRA_RAMP_LAYOUT;
 // Use the approved native +X game frame at the current measured park.
 // Unknown frame or unsupported measured ramp path remains rejected.
 if(!field?.measuredSourceValidated||typeof field.heightAt!=='function'||!finite(park?.y)||!finite(park.x)||!finite(park.z)||Math.hypot(park.x,park.z)>250+1e-8||Math.abs(park.yaw||0)>1e-8)return null;
 const z=Array.from({length:r.columns+1},(_,i)=>r.centerZ-r.halfWidth+2*r.halfWidth*i/r.columns),x=[r.upperX,r.levelEndX,...Array.from({length:r.rows},(_,i)=>lerp(r.levelEndX,r.lowerX,(i+1)/r.rows))];
 const bottom=z.map(v=>field.heightAt(park.x+r.lowerX,park.z+v)-park.y);
 if(bottom.some(v=>!finite(v)||v>=-.5||v< -9.5))return null;
 const y=x.map(u=>z.map((v,i)=>u>=r.levelEndX?0:bottom[i]*(r.levelEndX-u)/(r.levelEndX-r.lowerX)));
 // Native measured floor under every actual walkway column. The articulated
 // end sits exactly on measured source triangles, never an invented plane.
 for(let j=0;j<x.length;j++)for(let i=0;i<z.length;i++){const h=field.heightAt(park.x+x[j],park.z+z[i])-park.y;if(!finite(h)||h>y[j][i]+.025)return null;}
 return Object.freeze({...r,x:Object.freeze(x),z:Object.freeze(z),y:Object.freeze(y.map(Object.freeze)),bottom:Object.freeze(bottom),floorY:park.y,parkKey:[park.x,park.z,park.y].join('/')});
}
export function astraLandingRampContains(s,x,z,radius=.26){
 return !!(s&&finite(x)&&finite(z)&&finite(radius)&&radius>=0&&radius<s.halfWidth&&x>=s.lowerX-1e-8&&x<=s.upperX+1e-8&&Math.abs(z-s.centerZ)<=s.halfWidth-radius+1e-8);
}
// The exact same triangulation as the visual mesh, including non-flat
// source-aligned lower edge. Callers handle measured terrain outside ramp.
export function astraLandingRampFloor(s,x,z){
 if(!astraLandingRampContains(s,x,z,0))return NaN;
 let j=0;while(j<s.x.length-2&&x<s.x[j+1])j++;let i=0;while(i<s.z.length-2&&z>s.z[i+1])i++;
 const u=T.MathUtils.clamp((s.x[j]-x)/(s.x[j]-s.x[j+1]),0,1),v=T.MathUtils.clamp((z-s.z[i])/(s.z[i+1]-s.z[i]),0,1),a=s.y[j][i],b=s.y[j][i+1],c=s.y[j+1][i],d=s.y[j+1][i+1];
 return u+v<=1?a+u*(c-a)+v*(b-a):d+(1-u)*(b-d)+(1-v)*(c-d);
}
function mesh(g,m,n,p){const o=new T.Mesh(g,m);o.name=n;o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function quad(v,i,a,b,c,d){const k=v.length/3;v.push(...a,...b,...c,...d);i.push(k,k+1,k+2,k,k+2,k+3);}
function geometry(v,i){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(i);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
const Y=new T.Vector3(0,1,0);
function beam(p,m,n,a,b,width=.045,depth=width){const va=new T.Vector3(...a),vb=new T.Vector3(...b),delta=vb.clone().sub(va),g=new T.BoxGeometry(width,delta.length(),depth),o=mesh(g,m,n,p);o.position.copy(va).add(vb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(Y,delta.normalize());return o;}
export function installAstraLandingRamp(root,s){
 const compact=root?.getObjectByName?.(COMPACT_BODY);if(!compact||!s?.x||!s?.y)return null;
 const old=compact.getObjectByName(ASTRA_RAMP_ART);if(old&&old.userData.parkKey===s.parkKey)return old;if(old)releaseAstraLandingRamp(old);
 const metal=compact.children.find(o=>o.material?.name==='XH compact lower satin artwork')?.material,trim=compact.children.find(o=>o.material?.name==='XH compact graphite artwork')?.material;if(!metal||!trim)return null;
 const g=new T.Group();g.name=ASTRA_RAMP_ART;g.userData.parkKey=s.parkKey;g.position.x=s.upperX;const base=(j,i,h=0)=>[s.x[j]-s.upperX,s.y[j][i]+h,s.z[i]];
 const v=[],ix=[],bottom=[],bi=[];for(let j=0;j<s.x.length;j++)for(let i=0;i<s.z.length;i++)v.push(...base(j,i));
 for(let j=0;j<s.x.length-1;j++)for(let i=0;i<s.z.length-1;i++){const a=j*s.z.length+i,b=a+1,c=(j+1)*s.z.length+i,d=c+1;ix.push(a,c,b,b,c,d);}
 mesh(geometry(v,ix),metal,'Actual native ramp walk surface',g);
 for(let j=0;j<s.x.length-1;j++){// side edges taper flush to the measured ground endpoint
  const end=j===s.x.length-2?0:-.12;
  for(const i of [0,s.z.length-1])quad(bottom,bi,base(j,i),base(j+1,i),base(j+1,i,end),base(j,i,-.12));
  quad(bottom,bi,base(j,0,-.12),base(j+1,0,end),base(j+1,s.z.length-1,end),base(j,s.z.length-1,-.12));
 }
 mesh(geometry(bottom,bi),trim,'Satin recessed ramp deck edge',g);
 // Narrow non-raised contrasting traction marks coincide with fully
 // walkable visual top. Rails sit at actual path boundary, not in aisle.
 const lines=[],li=[];for(let j=1;j<s.x.length-1;j++){const x=s.x[j],dx=.027;for(let i=0;i<s.z.length-1;i++){const z0=s.z[i],z1=s.z[i+1],p=(u,z)=>[u-s.upperX,astraLandingRampFloor(s,u,z)+.006,z];quad(lines,li,p(x-dx,z0),p(x+dx,z0),p(x+dx,z1),p(x-dx,z1));}}
 mesh(geometry(lines,li),trim,'Contrasting deck tread marks',g);
 for(const i of [0,s.z.length-1]){const stride=4,posts=[1];for(let j=5;j<s.x.length-1;j+=stride)posts.push(j);posts.push(s.x.length-2);for(let k=0;k<posts.length;k++){const j=posts[k],a=base(j,i,.03),b=base(j,i,.92);beam(g,metal,'Ramp rail stanchion',a,b,.07,.07);if(k){const old=posts[k-1];beam(g,metal,'Ramp upper continuous rail',base(old,i,.92),b,.08,.08);beam(g,trim,'Ramp lower continuous rail',base(old,i,.42),base(j,i,.42),.05,.05);}}}
 g.visible=false;compact.add(g);return g;
}
// This telescoping visual changes only while the actual bay door is open;
// travel controller permits walking only at full deployment and parked.
export function setAstraLandingRamp(root,progress){const g=root?.name===ASTRA_RAMP_ART?root:root?.getObjectByName?.(ASTRA_RAMP_ART);if(!g)return false;if(!finite(progress)||progress<0||progress>1){g.visible=false;return false;}g.visible=progress>0;if(progress>0){const p=progress*progress*(3-2*progress);g.scale.set(Math.max(.001,p),Math.max(.001,p),1);}return true;}
export function releaseAstraLandingRamp(root){const g=root?.name===ASTRA_RAMP_ART?root:root?.getObjectByName?.(ASTRA_RAMP_ART);if(!g)return false;const seen=new Set();g.traverse(o=>{if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose();}});g.removeFromParent();return true;}
