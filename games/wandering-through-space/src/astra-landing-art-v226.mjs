import * as T from '../vendor/three/three.module.min.js';
import {COMPACT_BODY} from './station-compact-body-v222.mjs';
// Decorative civil space-game landing art only. Coordinates are existing
// authored game scene metres, not real vehicle hardware/engineering specs.
export const ASTRA_LANDING_ART='Astra source-fit retracting landing visual';
export const ASTRA_LANDING_CONTACTS=Object.freeze([
 Object.freeze({id:'aft-port',x:-22.5,z:-8.2,mountZ:-5,mountY:-.6826219344461784}),
 Object.freeze({id:'aft-starboard',x:-22.5,z:8.2,mountZ:5,mountY:-.6826219344461784}),
 Object.freeze({id:'fore-port',x:23.5,z:-7.2,mountZ:-5,mountY:-3.180000066757202}),
 Object.freeze({id:'fore-starboard',x:23.5,z:7.2,mountZ:5,mountY:-3.180000066757202})]);
export const ASTRA_LANDING_CONTACT_Y=Object.freeze({min:-11.5,max:-5.5});
export const ASTRA_LANDING_PAD_RADIUS=1.05;
const up=new T.Vector3(0,1,0),v=new T.Vector3(),to=new T.Vector3(),delta=new T.Vector3(),normal=new T.Vector3(),identity=new T.Quaternion(),incline=new T.Quaternion();
const name=(id,part)=>'Astra landing '+id+' / '+part;
function add(p,g,m,n,pos=null){const o=new T.Mesh(g,m);o.name=n;if(pos)o.position.set(...pos);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
function cylinder(p,m,n,r1,r2,h,pos,segments=12){return add(p,new T.CylinderGeometry(r1,r2,h,segments,1,false),m,n,pos);}
function decor(p,spec,m,trim){const {id,x,mountY:y,mountZ:z}=spec,g=new T.Group();g.name=name(id,'assembly');p.add(g);
 // Source-fit collar intersects only the existing underside artwork.
 // Broad dark perimeter and metallic faces are the original game palette.
 cylinder(g,trim,name(id,'socket graphite lip'),.82,.87,.27,[x,y-.04,z],12);
 cylinder(g,m,name(id,'socket satin cover'),.66,.79,.40,[x,y-.18,z],12);
 const ring=new T.TorusGeometry(.66,.065,6,16);ring.rotateX(Math.PI/2);add(g,ring,trim,name(id,'socket inlay'),[x,y-.34,z]);
 // The segment geometry is a visual silhouette; all pose changes are simple
 // interpolated game art and no hardware designs or real calculations.
 for(const [n,r,mat]of [['outer sleeve',.49,m],['dark collar stripe',.55,trim],['inner bright sleeve',.35,m],['front decorative strut',.17,trim],['rear decorative strut',.17,trim]]){
  cylinder(g,mat,name(id,n),r,r,1,[x,y,z],10);
 }
 const foot=new T.Group();foot.name=name(id,'foot');g.add(foot);
 // Bevelled joined metal pad and dark contact tread, lower face at y=0.
 cylinder(foot,trim,name(id,'ground contact tread'),ASTRA_LANDING_PAD_RADIUS,1.01,.13,[0,.065,0],16);
 cylinder(foot,m,name(id,'main sculpted pad'),.90,ASTRA_LANDING_PAD_RADIUS,.23,[0,.245,0],16);
 cylinder(foot,trim,name(id,'pad upper inlay'),.53,.69,.13,[0,.425,0],12);
 cylinder(foot,m,name(id,'pad ankle cover'),.37,.47,.35,[0,.625,0],12);
 // Four visible accent tabs are visual detail, not functional mechanisms.
 for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/4;cylinder(foot,m,name(id,'decorative pad cap '+k),.095,.12,.13,[Math.cos(a)*.72,.41,Math.sin(a)*.72],8);}
 return g;
}
export function installAstraLandingArt(root){
 const compact=root?.getObjectByName?.(COMPACT_BODY);if(!compact)return null;
 const old=compact.getObjectByName(ASTRA_LANDING_ART);if(old)return old;
 const m=compact.children.find(o=>o.material?.name==='XH compact lower satin artwork')?.material,trim=compact.children.find(o=>o.material?.name==='XH compact graphite artwork')?.material;if(!m?.isMeshStandardMaterial||!trim?.isMeshStandardMaterial)return null;
 const g=new T.Group();g.name=ASTRA_LANDING_ART;for(const q of ASTRA_LANDING_CONTACTS)decor(g,q,m,trim);g.visible=false;compact.add(g);return g;
}
function orient(o,a,b){delta.subVectors(b,a);const l=delta.length();o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,delta.normalize());o.scale.set(1,Math.max(.001,l),1);}
const mix=(a,b,t)=>a+(b-a)*t;
function poseOne(root,spec,p,contact){const {id,x,z,mountY,mountZ}=spec,assembly=root.getObjectByName(name(id,'assembly')),foot=assembly.getObjectByName(name(id,'foot')),part=n=>assembly.getObjectByName(name(id,n));
 const y=typeof contact==='number'?contact:contact.y,nn=typeof contact==='number'?[0,1,0]:contact.normal||[0,1,0];normal.set(...nn).normalize();incline.setFromUnitVectors(up,normal);
 // Source assembly stows into the visual underside. At full extension the
 // actual terrain contact plane under each pad is provided by the caller.
 foot.position.set(x,mix(mountY+.2,y,p),mix(mountZ,z,p));foot.quaternion.copy(identity).slerp(incline,p);
 const ankle=new T.Vector3(0,.77,0).applyQuaternion(foot.quaternion).add(foot.position),base=new T.Vector3(x,mountY-.34,mountZ),joint=new T.Vector3().lerpVectors(base,ankle,.55);
 orient(part('outer sleeve'),base,joint);orient(part('inner bright sleeve'),joint,ankle);
 const a=new T.Vector3().lerpVectors(base,joint,.82),b=new T.Vector3().lerpVectors(base,joint,.97);orient(part('dark collar stripe'),a,b);
 for(const [pname,sign]of [['front decorative strut',1],['rear decorative strut',-1]]){v.set(x+sign*.74,mountY-.24,mountZ);to.copy(ankle);to.x+=sign*.37;orient(part(pname),v,to);}
 return true;
}
// contacts are finite local terrain target heights at the four exact exported
// positions, optionally with measured local ground normals. No fake terrain,
// pose mutation, or automatic craft movement. Invalid geometry fails closed.
export function setAstraLandingArt(root,{progress=0,contacts=[]}={}){
 const art=root?.name===ASTRA_LANDING_ART?root:root?.getObjectByName?.(ASTRA_LANDING_ART);if(!art)return false;
 if(!Number.isFinite(progress)||progress<0||progress>1){art.visible=false;return false;}
 if(progress===0){art.visible=false;return true;}
 if(!Array.isArray(contacts)||contacts.length!==4||contacts.some(c=>{const y=typeof c==='number'?c:c?.y,n=typeof c==='object'?c?.normal:null;return !Number.isFinite(y)||y<ASTRA_LANDING_CONTACT_Y.min||y>ASTRA_LANDING_CONTACT_Y.max||n&&(!Array.isArray(n)||n.length!==3||n.some(v=>!Number.isFinite(v))||new T.Vector3(...n).normalize().y<.94); })){art.visible=false;return false;}
 const p=progress*progress*(3-2*progress);for(let i=0;i<ASTRA_LANDING_CONTACTS.length;i++)poseOne(art,ASTRA_LANDING_CONTACTS[i],p,contacts[i]);art.visible=true;return true;
}
// Only the newly created geometry is owned. Source hull palette reused by
// identity and must remain alive while the source deck is still resident.
export function releaseAstraLandingArt(root){const art=root?.name===ASTRA_LANDING_ART?root:root?.getObjectByName?.(ASTRA_LANDING_ART);if(!art)return false;const once=new Set();art.traverse(o=>{if(o.geometry&&!once.has(o.geometry)){once.add(o.geometry);o.geometry.dispose();}});art.removeFromParent();return true;}
