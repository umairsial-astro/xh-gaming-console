import * as T from '../vendor/three/three.module.min.js';
import {gameCelestialSource} from './game-celestial-reference-v177.mjs';
import {galeHullBlocked,hideGaleMarker,galeMarkerEnabled} from './gale-survey-globe-reference-v218.mjs';
const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),V=v=>new T.Vector3(...v);
const states=new WeakMap(),state=w=>{let s=states.get(w);if(!s||s.m!==w.m){s?.mark?.remove();s={m:w.m,id:null,autoId:null,target:null,suppressed:null,mark:null,lastHullAt:-Infinity,blocked:false};states.set(w,s);}return s;};
const samples=w=>w._stationSkyViews?.get(w.activeScene?.())?.samples||[];
export function bodyLocatorAvailable(w,id){try{return !!(!w.disposed&&w.activeAstra?.()&&w._astraPilotVisual?.root&&samples(w).some(s=>s.id===id&&!s.visualInside&&!s.inside&&s.rangeKm>0&&valid(s.direction))&&gameCelestialSource(w.m?.astraNavigation,id).bodySource==='dated-horizons');}catch{return false;}}
export const bodyLocatorId=w=>{const s=state(w);return s.id||s.autoId;};
export function hideBodyLocator(w){const s=states.get(w);if(s?.mark&&!s.mark.hidden)s.mark.hidden=true;}
export function clearBodyLocator(w){states.get(w)?.mark?.remove();states.delete(w);}
const resetRay=s=>{s.lastHullAt=-Infinity;s.lastRay=null;s.blocked=false;};
export function toggleBodyLocator(w,id){const s=state(w),current=s.id||s.autoId;if(current===id||!id){s.target=w.m?.astraNavigation?.target??null;s.suppressed=s.target;s.id=null;s.autoId=null;hideBodyLocator(w);return null;}if(w.overlay||!bodyLocatorAvailable(w,id))return current;s.id=id;s.autoId=null;s.suppressed=null;resetRay(s);return s.id;}
export function enableBodyLocator(w,id){if(!bodyLocatorAvailable(w,id))return bodyLocatorId(w);const s=state(w);s.id=id;s.autoId=null;s.suppressed=null;resetRay(s);return id;}
export function bodyBearing(camera,rotation,unit){if(!camera||!rotation?.isQuaternion||!valid(unit)||Math.hypot(...unit)<.999)return null;camera.updateMatrixWorld(true);const dir=V(unit).applyQuaternion(rotation).normalize(),eye=camera.getWorldPosition(new T.Vector3()),p=dir.clone().applyQuaternion(camera.getWorldQuaternion(new T.Quaternion()).invert());const z=-p.z,screen=z>1e-8?eye.clone().addScaledVector(dir,Math.min(100,Math.max(camera.near*2,camera.far*.5))).project(camera):null;const visible=!!(screen&&Math.abs(screen.x)<=1&&Math.abs(screen.y)<=1);const safe=visible&&Math.abs(screen.x)<=.70&&screen.y<=.56&&screen.y>=-.48;const bearing=Math.abs(p.x)<1e-7&&Math.abs(p.y)<1e-7?'':Math.abs(p.x)>=Math.abs(p.y)?p.x>=0?'right':'left':p.y>=0?'up':'down';return {direction:dir,eye,unit,visible,safe,x:screen?(screen.x+1)*50:50,y:screen?(1-screen.y)*50:50,bearing,status:z<=1e-8?'behind camera'+(bearing?' · '+bearing:''):visible?'in view':'offscreen · '+(bearing||'ahead')};}
export function foregroundBody(ray,s,all){for(const f of all){if(f.id===s.id||!valid(f.direction)||!(f.rangeKm>0&&f.rangeKm<s.rangeKm))continue;const r=Math.max(f.visualEquatorialRadiusKm||0,f.visualPolarRadiusKm||0,f.body?.radiusKm||0);if(!(r>0))continue;const d=V(f.direction).multiplyScalar(f.rangeKm),a=d.dot(V(ray.unit));if(a>0&&d.lengthSq()-a*a<=r*r)return f.body?.name||f.id;}return null;}
const km=n=>Math.round(n).toLocaleString('en-US'),angle=n=>n>=3600?(n/3600).toFixed(2)+'°':n>=60?(n/60).toFixed(2)+'′':Math.max(0,n).toPrecision(3)+'″';
export function updateBodyLocator(w,rotation,controller,now=Date.now()){const s=state(w),root=w._astraPilotVisual?.root;
 const target=w.m?.astraNavigation?.target;
 if(s.target!==target){s.target=target;s.suppressed=null;s.autoId=null;resetRay(s);}
 if(w._ceresReference||w.overlay||w.settings?.camera!=='third-person'||!root?.visible||w.planetSurface?.active||w.crewDeck?.active||w.m.planetExpedition){hideBodyLocator(w);return false;}
 // Current actual dated game target, never NAV preview or an invented sky location.
 // Auto cue is a bearing only when the real disk is tiny/offscreen/occluded.
 // Explicit locators retain the prior behavior and override the default cue.
 const explicit=!!s.id,id=s.id||(target!==s.suppressed&&!galeMarkerEnabled(w)?target:null);
 if(!id||!bodyLocatorAvailable(w,id)){s.autoId=null;hideBodyLocator(w);return false;}
 if(s.rayId!==id){s.rayId=id;resetRay(s);}
 const body=controller?.samples?.find(x=>x.id===id),ray=body&&bodyBearing(w.camera,rotation,body.direction);if(!ray||!Number.isFinite(body.angularRadiusRad)){hideBodyLocator(w);return false;}
 let status=ray.status,markable=ray.safe;
 if(ray.visible){const foreground=foregroundBody(ray,body,controller.samples);if(foreground){status='centre may be masked by '+foreground;markable=false;}
 else if(markable){if(now-s.lastHullAt>=150||!s.lastRay||s.lastRay.direction.distanceTo(ray.direction)>.03||s.lastRay.eye.distanceTo(ray.eye)>.01){s.blocked=galeHullBlocked(ray,root);s.lastHullAt=now;s.lastRay=ray;}if(s.blocked){status='centre behind Astra';markable=false;}}
 else status='in view · near screen edge';}
 if(!explicit&&markable&&body.angularRadiusRad>=Math.asin(.006)){s.autoId=null;hideBodyLocator(w);return false;}
 s.autoId=explicit?null:id;
 const host=w.stage?.host;if(!host?.appendChild||typeof document==='undefined'||typeof document.createElement!=='function')return false;
 if(!s.mark){const m=document.createElement('div');m.id='body-reference-marker';m.setAttribute('role','img');s.caption=document.createElement('span');m.appendChild(s.caption);host.appendChild(m);s.mark=m;}
 const a=2*body.angularRadiusRad*180/Math.PI*3600,label=(explicit?'LOCATOR':'TARGET CONTACT')+' · '+body.body.name+' · '+km(body.rangeKm)+' km · '+angle(a)+' · '+status,m=s.mark;
 m.hidden=false;m.style.left=(markable?ray.x:50)+'%';m.style.top=(markable?ray.y:78)+'%';m.setAttribute('data-locator-mode',markable?'reticle':'bearing');m.setAttribute('data-label-side',ray.x>54?'left':'right');if(s.caption.textContent!==label)s.caption.textContent=label;
 const aria=label+'; approximate mean angular diameter from catalogue radius, dated JPL game centre; locator symbol is not a visible body disk or navigation waypoint. Camera and flight unchanged.';if(m.getAttribute?.('aria-label')!==aria)m.setAttribute('aria-label',aria);hideGaleMarker(w);return true;}
