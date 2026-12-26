import * as T from '../vendor/three/three.module.min.js';
import {CABINS} from './interior-state-v08.mjs';
const material=(color,roughness=.64,metalness=.12)=>new T.MeshStandardMaterial({color,roughness,metalness});
const glowing=(color)=>new T.MeshBasicMaterial({color});
function box(root,m,x,y,z,w,h,d){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;}
function cylinder(root,m,x,y,z,r,h){let a=new T.Mesh(new T.CylinderGeometry(r,r,h,20),m);a.position.set(x,y,z);root.add(a);return a;}
function textPanel(root,txt,x,y,z,w,h,angle=0,bg='#1a1b1a',ink='#e9ece5'){
 const mat=glowing(0xdeddd5);if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=512;c.height=128;const p=c.getContext?.('2d');if(p){p.fillStyle=bg;p.fillRect(0,0,512,128);p.fillStyle=ink;let px=39;p.font='bold '+px+'px system-ui';if(p.measureText){while(px>16&&p.measureText(txt).width>470){p.font='bold '+(--px)+'px system-ui';}}else if(txt.length>19)p.font='bold 26px system-ui';p.textAlign='center';p.fillText(txt,256,77);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;mat.map=tex;mat.color.set(0xffffff);}}
 const o=new T.Mesh(new T.PlaneGeometry(w,h),mat);o.position.set(x,y,z);o.rotation.y=angle;root.add(o);return o;
}
function rail(root,m,x,y,z,w){const bar=cylinder(root,m,x,y,z,.025,w);bar.rotation.z=Math.PI/2;}
export function makeInterior(kind,software=false){
 const d=CABINS[kind],s=new T.Scene(),r=new T.Group();s.add(r);s.name=d.name;s.background=new T.Color(0x22221f);
 const panel=material(kind==='hab'?0xc9c6be:0xa6a9a8,.72,.16),trim=material(0x545953,.47,.45),railMat=material(0x979e9b,.39,.56),dark=material(0x242a29,.82,.14),floor=material(0x57574f,.9,.07),fabric=material(0x5c6e65,.92,.03),warm=material(0xab6c35,.68,.17),light=glowing(0xf6edd5),indicator=glowing(0x94d6a4);
 const W=d.width,L=d.length,H=d.height;let terminal=null;
 // Real room volume, floor, ceiling, and physical walls. Every furniture
 // footprint below uses the same dimensions as the walking collision model.
 box(r,floor,0,-.045,0,W,.09,L);box(r,panel,0,H+.045,0,W,.09,L);
 box(r,panel,-W/2-.04,H/2,0,.08,H,L);box(r,panel,W/2+.04,H/2,0,.08,H,L);
 box(r,panel,0,H/2,-L/2-.045,W,H,.09);box(r,panel,0,H/2,L/2+.045,W,H,.09);
 for(let k=0;k<Math.ceil(L/.57);k++){const z=-L/2+.285+k*.57;if(z>L/2)continue;box(r,trim,0,.007,z,W-.13,.012,.019);for(const a of [-1,1]){box(r,trim,a*(W/2-.025),1.1,z,.038,2.15,.026);box(r,railMat,a*(W/2-.05),2.03,z,.045,.043,.55);}}
 for(const a of [-1,1]){box(r,trim,a*(W/2-.06),.10,0,.1,.17,L);box(r,dark,a*.36,2.28,0,.065,.055,L-.20);box(r,light,a*.36,2.245,0,.035,.015,L-.28);}
 // Sloped service raceways make the pressure-envelope corners legible.
 for(const a of [-1,1]){const ch=box(r,trim,a*(W/2-.19),H-.15,0,.33,.13,L-.10);ch.rotation.z=a*.58;for(let j=0;j<Math.ceil(L/.75);j++){const z=-L/2+.38+j*.75;if(z>L/2)break;box(r,railMat,a*(W/2-.14),H-.32,z,.12,.055,.42);}}
 // Entry hatch and visible grab rails; cycling is an abstract game transition.
 const hz=L/2-.065,doorW=1.04;box(r,trim,0,1.08,hz,doorW+.18,2.05,.10);box(r,dark,0,1.07,hz-.07,doorW,1.85,.045);
 for(let k=0;k<7;k++)box(r,panel,0,.27+k*.25,hz-.10,doorW-.10,.232,.020);
 box(r,warm,.39,1.06,hz-.13,.075,.22,.055);box(r,indicator,.48,1.68,hz-.135,.045,.07,.025);
 textPanel(r,'AIRLOCK / EXIT',0,2.13,hz-.12,.89,.19,Math.PI);
 for(const a of [-1,1]){box(r,railMat,a*.62,1.14,hz-.10,.045,.85,.07);box(r,warm,a*.63,.38,hz-.11,.12,.15,.045);}
 // Furniture fronts face central aisle, with tangible handle/vent/material details.
 for(const f of d.racks){
  const left=f.x<-.1,side=Math.abs(f.x)>.1,angle=side?(left?Math.PI/2:-Math.PI/2):0,faceX=side?f.x+(left?1:-1)*(f.w/2+.014):f.x,faceZ=side?f.z:f.z+f.d/2+.015;
  if(f.id==='rest'){box(r,trim,f.x,.32,f.z,f.w,.64,f.d);box(r,fabric,f.x,.72,f.z,f.w-.07,.17,f.d-.09);box(r,panel,f.x,.83,f.z-.64,f.w-.17,.11,.34);for(let k=0;k<3;k++)box(r,dark,f.x,.81,f.z-.35+k*.45,f.w-.12,.023,.055);textPanel(r,'BERTH 01',faceX,.39,faceZ,.65,.16,angle);continue;}
  if(f.id.startsWith('seat')){box(r,trim,f.x,.26,f.z,.30,.48,.34);box(r,fabric,f.x,.56,f.z,.58,.12,.59);box(r,fabric,f.x,.97,f.z+.23,.55,.76,.14);for(const a of [-1,1])box(r,dark,f.x+a*.28,.75,f.z,.055,.07,.36);continue;}
  const high=['science','diagnostics'].includes(f.id)?1.83:1.80;
  box(r,trim,f.x,high/2,f.z,f.w,high,f.d);const front=side?{x:faceX,z:f.z,w:.030,d:f.d-.08}:{x:f.x,z:faceZ,w:f.w-.06,d:.025};
  box(r,panel,front.x,high-.15,front.z,front.w,.23,front.d);box(r,dark,front.x,high-.45,front.z,front.w,.31,front.d);
  textPanel(r,f.name.toUpperCase().replace('ENVIRONMENTAL ','').replace('EMERGENCY ','').replace('SUIT ',''),faceX+(side?(left?.022:-.022):0),high-.15,faceZ+(side?0:.022),side?f.d*.89:f.w*.9,.18,angle);
  for(let k=0;k<3;k++){box(r,panel,front.x,.32+k*.25,front.z,front.w,.21,front.d);if(side)box(r,railMat,front.x+(left?.025:-.025),.36+k*.25,front.z,.04,.025,Math.min(.30,f.d*.5));else rail(r,railMat,front.x,.36+k*.25,front.z+.04,.34);}
  if(f.id.includes('oxygen')){for(let i=0;i<2;i++){let z=f.z+(i-.5)*.35;const a=cylinder(r,railMat,f.x,1.05,z,.13,.66);cylinder(r,trim,f.x,1.42,z,.10,.095);box(r,warm,f.x,1.24,z,.30,.045,.27);a.castShadow=true;}}
  if(f.id==='science'||f.id==='diagnostics'){const displayMat=glowing(0x242b27);if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=768;cv.height=288;const ctx=cv.getContext?.('2d');if(ctx){const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;displayMat.map=map;displayMat.color.set(0xffffff);terminal={ctx,map,last:''};}}const screen=new T.Mesh(new T.PlaneGeometry(f.w*.86,.40),displayMat);screen.position.set(faceX,1.42,faceZ+.046);r.add(screen);for(let i=0;i<6;i++)box(r,i===0?warm:indicator,f.x+(i-2.5)*.15,1.13,faceZ+.06,.10,.068,.05);}
  if(f.id==='water'||f.id==='food'){box(r,dark,front.x,.90,front.z,front.w,.28,front.d);box(r,indicator,front.x+(left?.04:-.04),1.05,front.z,.034,.035,.045);}
 }
 // Separate lighting and geometry; outdoor terrain is not drawn while inside.
 s.add(new T.HemisphereLight(0xfff2dd,0x6f746e,1.9),new T.AmbientLight(0xe5e6e2,.65));
 for(const z of [-L*.30,L*.30]){const l=new T.PointLight(0xfff4d8,24,5.5,1.8);l.position.set(0,H-.20,z);s.add(l);}
 s.userData.interior={kind,root:r,terminal,materialState:'original physical panels'};
 if(typeof Image!=='undefined'){import('../assets/ship/alloy-plate-albedo-v062.mjs').then(mod=>new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=mod.default;})).then(img=>{if(s.userData.interior.disposed)return;const tex=new T.Texture(img);tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;floor.map=tex;floor.color.set(0x888888);floor.needsUpdate=true;s.userData.interior.materialState='CC0 MetalPlates001 floor / original physical panels';}).catch(()=>{});}s.userData.sunDirection=new T.Vector3(.1,.94,.25).normalize();return s;
}
export function drawCabinMap(canvas,m,large){
 const ctx=canvas.getContext('2d');if(!ctx?.arc||!ctx?.setLineDash)return;
 const c=m.surface.interior,d=CABINS[c.kind],W=canvas.width,H=canvas.height,scale=Math.min(W/(d.width+1.1),H/(d.length+1.1)),X=x=>W/2+x*scale,Y=z=>H/2+z*scale;
 ctx.clearRect(0,0,W,H);ctx.fillStyle='#121212';ctx.fillRect(0,0,W,H);ctx.strokeStyle='#e1e1e1';ctx.lineWidth=2;ctx.strokeRect(X(-d.width/2),Y(-d.length/2),scale*d.width,scale*d.length);
 for(const f of d.racks){ctx.fillStyle=f.id.includes('oxygen')?'#96cdd8':'#5e615d';ctx.fillRect(X(f.x-f.w/2),Y(f.z-f.d/2),scale*f.w,scale*f.d);if(large){ctx.font='11px system-ui';ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(f.id.replace('ship-','').toUpperCase(),X(f.x),Y(f.z)+3);}}
 ctx.fillStyle='#ffaa65';ctx.fillRect(X(-.48),Y(d.length/2-.08),.96*scale,.12*scale);
 ctx.save();ctx.translate(X(c.x),Y(c.z));ctx.rotate(-m.player.yawRad);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(6,7);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();ctx.restore();
 if(large){ctx.fillStyle='#ddd';ctx.font='bold 12px system-ui';ctx.textAlign='left';ctx.fillText(d.name,10,17);ctx.fillText('AIRLOCK / EXIT',10,H-10);}
}

export function updateInteriorDisplay(scene,m,wx){
 const c=scene?.userData.interior,d=c?.terminal;if(!d)return;
 const res=m.surface.cabins[c.kind],ship=c.kind==='ship',line1=ship?'HULL INTEGRITY '+Math.round(m.vehicle.conditionPercent)+'%':(wx?.weather||'LOCAL CONDITIONS').toUpperCase(),line2=ship?'STATUS: GROUNDED':Math.round(wx.pressurePa)+' Pa  /  '+Math.round(wx.temperatureK-273.15)+' C',line3='CABIN AIR '+(res.airSeconds/3600).toFixed(1)+' h',key=[line1,line2,line3].join('|');if(key===d.last)return;d.last=key;const p=d.ctx;p.fillStyle='#111713';p.fillRect(0,0,768,288);p.strokeStyle='#869d8d';p.lineWidth=4;p.strokeRect(8,8,752,272);p.fillStyle='#e8e5da';p.font='bold 34px system-ui';p.fillText(ship?'SURVEYOR SYSTEM STATUS':'FIELD SURVEY / LOCAL',24,46);p.fillStyle='#a9d8a7';p.font='bold 48px system-ui';p.fillText(line1,24,111);p.font='bold 34px system-ui';p.fillStyle='#f2eee1';p.fillText(line2,24,172);p.fillText(line3,24,231);d.map.needsUpdate=true;
}
