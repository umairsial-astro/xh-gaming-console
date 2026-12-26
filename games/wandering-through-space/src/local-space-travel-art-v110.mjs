import * as T from '../vendor/three/three.module.min.js';
import {makeLocalOrbitView,attachOrbitModel,frameLocalOrbit,releaseLocalOrbit} from './local-space-art-v105.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function clearFX(view){
 const fx=view?.travelArt;if(!fx)return;
 fx.group.removeFromParent();fx.group.traverse(o=>{if(o.isMesh)o.material.dispose();});fx.geometry.dispose();view.travelArt=null;
}
export {makeLocalOrbitView};
export function attachTravelOrbitModel(view,source){clearFX(view);return attachOrbitModel(view,source);}
export function releaseTravelOrbit(view,camera){clearFX(view);releaseLocalOrbit(view,camera);}
function makeFX(view,localFX){
 if(!localFX?.aftAnchored||!view.shipAnchor.children[0]?.children[0])return null;
 const clone=view.shipAnchor.children[0].children[0],group=new T.Group();group.name='Anchored illustrated aft flame / cinematic ascent';clone.add(group);
 const geometry=new T.PlaneGeometry(1,1),jets=[];
 for(const source of localFX.aft){
  const anchor=new T.Group();anchor.position.copy(source.anchor.position);anchor.rotation.copy(source.anchor.rotation);group.add(anchor);
  const cards=[];for(let k=0;k<3;k++){
   const material=new T.MeshBasicMaterial({map:localFX.aftFlame,color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:0,toneMapped:false,blending:localFX.software?T.NormalBlending:T.AdditiveBlending});
   const mesh=new T.Mesh(geometry,material);mesh.rotation.y=k*Math.PI/3;anchor.add(mesh);cards.push(mesh);
  }jets.push(cards);
 }
 return view.travelArt={geometry,group,jets};
}
export function frameTravelOrbit(view,m,camera,settings,localFX,t=0){
 if(!frameLocalOrbit(view,m,camera,settings))return false;
 const s=m.spaceTravel,p=s.phase==='orbit'?1:clamp(Math.log1p(s.altitudeM)/Math.log1p(180000)),fade=clamp((p-.26)/.74),atmo=(1-fade)**2;
 // Hold an atmospheric palette near the lower start, gradually darken; values
 // are visual storytelling only, not pressure/temperature inference.
 const black=new T.Color(0x010204),zenith=black.clone().lerp(new T.Color(0x34454c),atmo),horizon=black.clone().lerp(new T.Color(0x8b9690),atmo*.65),ground=black.clone().lerp(new T.Color(0x6b7572),atmo*.7);
 view.scene.background=zenith;Object.assign(view.scene.userData.sky,{zenith,horizon,ground,day:1});
 const stars=view.scene.children.find(o=>o.name==='Fictional field stars');if(stars){stars.material.transparent=true;stars.material.opacity=fade;stars.visible=fade>.06;}
 const fx=view.travelArt||makeFX(view,localFX),active=s.phase==='ascent'&&settings.camera!=='first-person';
 if(fx){fx.group.visible=active;const power=active?clamp(1-(s.legRealSeconds/s.legDurationSeconds)**3*.72):0;const sec=(Number(t)||0)*.001;
  for(let j=0;j<fx.jets.length;j++)for(const card of fx.jets[j]){const length=(6+7.5*power)*(.94+.06*Math.sin(sec*18+j*2.1));card.position.y=-length*.5;card.scale.set(2.1+power*.8,length,1);card.material.opacity=power*.8;}
 }
 // A modest visual pitch relative to the path while ascending. No steering
 // or real lift model implied; keep camera and anchor coordinates untouched.
 if(active)view.shipAnchor.rotateX(-.22*(1-fade*.6));
 return true;
}
