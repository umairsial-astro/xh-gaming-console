import * as T from '../vendor/three/three.module.min.js';
import {BODIES} from './cosmos-data-v160.mjs';
const TAU=Math.PI*2, rad=Math.PI/180;
// Planet maps and licenses in assets/astronomy/ORBITAL-MAPS.md
const maps={mercury:'astronomy/2k_mercury.jpg',venus:'astronomy/2k_venus_surface.jpg',
 saturn:'astronomy/2k_saturn.jpg',uranus:'astronomy/2k_uranus.jpg',neptune:'astronomy/2k_neptune.jpg',
 mars:'mars-globe/Mars-optical-high.webp',moon:'planets/Moon-high.webp',jupiter:'astronomy/jupiter.webp'};
const decks={
 earth:[['earth-low-cumulus',.76,1.008],['earth-high-cirrus',.52,1.017]],
 venus:[['venus_atmosphere',1,1.012]],mars:[['mars-thin-ice',.54,1.005],['dust',.22,1.003]],
 titan:[['titan-methane-cloud',.68,1.012]],
 ...Object.fromEntries(['saturn','jupiter','neptune','uranus'].map(id=>[id,[['giant-banded-cloud',({jupiter:.12,saturn:.17,uranus:.045,neptune:.16})[id],1.004]]]))
};
// Illustrative zonal wind speeds (m/s) relative to each rotating globe.
// Eastward in local spin coordinates. Wind phases are simulated, not forecasts.
const wind={earth:[12,48],venus:[100],mars:[22,14],jupiter:[115],saturn:[380],uranus:[85],neptune:[-460],titan:[34]};
const jets={jupiter:12,saturn:9,uranus:4,neptune:5};
const colours={
 titan:'#db872c',io:'#d5a548',europa:'#d6c6b5',ganymede:'#a39a88',callisto:'#605957',
 enceladus:'#ebf5ff',triton:'#cea59a',pluto:'#c29a82',charon:'#958f87',phobos:'#736058',deimos:'#988773',
 sol:'#ffbd53','proxima-b':'#925751','proxima-d':'#c57447','ross128-b':'#6c829b',
 'teegarden-b':'#b8704e','teegarden-c':'#507e80','teegarden-d':'#a4bedb'
};
function rng(id){
 let n=11;
 for(const c of id)n=(n*31+c.charCodeAt(0))>>>0;
 return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
// Seamless original art, evaluated once per selected globe. No photographic
// disks are wrapped as cylindrical maps. Cloud patterns are illustrative.
function noiseVolume(random){
 const table=Float32Array.from({length:32768},()=>random()-.5);
 const smooth=t=>t*t*(3-2*t);
 const mix=(a,b,t)=>a+(b-a)*t;
 const at=(x,y,z)=>table[(x&31)+((y&31)<<5)+((z&31)<<10)];
 return (x,y,z)=>{
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
  const plane=t=>mix(mix(at(i,j,t),at(i+1,j,t),a),mix(at(i,j+1,t),at(i+1,j+1,t),a),b);
  return mix(plane(k),plane(k+1),c);
 };
}
function paint(body,random){
 const id=body.id,banded=['saturn','uranus','neptune','venus','titan'].includes(id);
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;
 const img=ctx.createImageData(512,256),data=img.data;
 const color=new T.Color(colours[id]||body.color||'#968e82').convertLinearToSRGB();
 const phase=random()*TAU,noise=noiseVolume(random);
 for(let y=0;y<256;y++){
  const lat=(y-128)*Math.PI/256,ct=Math.cos(lat),s=Math.sin(lat);
  for(let x=0;x<512;x++){
   const lon=x*TAU/512,xx=Math.cos(lon)*ct,zz=Math.sin(lon)*ct;
   const a=Math.sin(7*xx+phase+4*s)+Math.sin(11*zz-5*s)+Math.cos(13*s-8*xx+zz);
   const b=Math.sin(21*zz+a+15*s)*Math.cos(27*xx-a-14*s);
   let k=1;
   if(!banded){
    const sample=f=>noise(xx*f,s*f,zz*f);
    const terrain=sample(5)+.57*sample(12)+.32*sample(23)+.18*sample(55)+.12*sample(101);
    k=.93+.48*terrain+.12*(random()-.5);
    if(body.star)k=.92+.33*random()+.57*terrain+.34*sample(45);
    if(body.days&&id!=='proxima-d')k=terrain<-.08?.58+.11*terrain:1+.56*terrain;
   }
   if(banded){
    const t=lat+.014*a+.006*b;
    k=.91+(id==='uranus'?.3:1)*(.105*Math.sin(26*t)+.048*Math.sin(92*t)+.065*Math.cos(13*t)+.03*Math.sin(199*t))+.018*random();
   }

   if(id==='io')k=.95+.14*Math.sin(7*a)+.18*b;
   if(id==='pluto')k+=.22*Math.abs(s);
   const p=(y*512+x)*4;
   data[p]=255*k*color.r;data[p+1]=255*k*color.g;data[p+2]=255*k*color.b;data[p+3]=255;
  }
 }
 ctx.putImageData(img,0,0);
 if(!banded&&!body.star&&!body.days){
  for(let i=0;i<640;i++){
   const x=random()*512,y=random()*256,r=.25+random()**7*(id==='europa'?1:8);
   for(const u of [x,x-512,x+512]){
    ctx.fillStyle='rgba(27,20,17,.17)';ctx.strokeStyle='rgba(255,248,227,.21)';
    ctx.beginPath();ctx.arc(u,y,r,0,TAU);ctx.fill();ctx.stroke();
   }
  }
  if(['europa','enceladus','ganymede'].includes(id)){
   ctx.strokeStyle=id==='enceladus'?'#509bba55':'#63180866';ctx.lineWidth=.6;
   for(let i=0;i<104;i++){
    const x=random()*512,y=random()*256;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x-60*random(),y+45*random(),x+40*random(),y-80*random());ctx.stroke();
   }
  }
 }
 if(id==='neptune'){
  ctx.fillStyle='#172c644c';ctx.beginPath();ctx.ellipse(370,154,25,10,.1,0,TAU);ctx.fill();
 }
 return tex;
}
function field(body,root,random){
 const cloud=body.id==='oort',trojan=body.id.startsWith('trojans');
 const mesh=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({flatShading:true}),cloud?850:460);
 const rock=new T.Object3D(),tint=new T.Color();
 for(let i=0;i<mesh.count;i++){
  const a=random()*TAU,r=.25+.68*random(),s=.003+.024*random()**6;
  if(cloud)rock.position.randomDirection().multiplyScalar(r);
  else rock.position.set(Math.cos(a)*r,(random()-.5)*.21,Math.sin(a)*r*(trojan?.47:1));
  rock.scale.set(s,s*(.4+.5*random()),s*(.55+.6*random()));rock.rotation.set(a,random()*TAU,random()*TAU);
  rock.updateMatrix();mesh.setMatrixAt(i,rock.matrix);mesh.setColorAt(i,tint.setHSL(cloud?.55:.08,.18,.33+.45*random()));
 }
 root.add(mesh);
 root.update=ms=>{mesh.rotation.y=(ms%180000)/180000*TAU;mesh.rotation.x=.27;};
}
function rings(id,g,random){
 const sat=id==='saturn';
 const intervals=sat?[[1.28,1.58,.3],[1.59,2.02,.91],[2.1,2.28,.58],[2.29,2.35,.53],[2.4,2.407,.45]]:
 id==='uranus'?[[1.64,1.65,.3],[1.78,1.79,.4],[1.87,1.88,.3],[2,2.016,.55]]:
 id==='jupiter'?[[1.75,1.84,.08]]:id==='neptune'?[[2.15,2.17,.15],[2.55,2.57,.18]]:[];
 for(const [a,b,alpha] of intervals){
  const n=Math.ceil((b-a)*54);
  for(let i=0;i<n;i++){
   const ring=new T.Mesh(new T.RingGeometry(a+(b-a)*i/n,a+(b-a)*(i+1)/n,128),
    new T.MeshBasicMaterial({color:sat?0xe8d3b5:0xb4b6c7,transparent:true,opacity:alpha*(.68+.32*random()),side:T.DoubleSide,depthWrite:false}));
   ring.rotation.x=-Math.PI/2;g.add(ring);
  }
 }
}
export function makeGlobe(id){
 const body=BODIES.find(b=>b.id===id);
 if(!body)throw new RangeError('Unknown globe '+id);
 const g=new T.Group(),random=rng(id);
 let released=false;
 g.name=body.name;
 g.dispose=()=>{
  if(released)return;
  released=true;
  g.removeFromParent();
  g.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose();if(m.isInstancedMesh)m.dispose();});
 };
 if(body.region){field(body,g,random);return g;}
 const pivot=new T.Group();
 g.add(pivot);pivot.rotation.z=(body.tiltDeg||0)*rad;
 const sphere=(r,mat)=>{
  const mesh=new T.Mesh(new T.SphereGeometry(r,64,36),mat);pivot.add(mesh);return mesh;
 };
 const mat=body.star?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:1});
 const globe=sphere(1,mat),layers=[];
 if(body.parent&&body.radiusKm<200)globe.scale.set(1,.74+.18*random(),.87+.11*random());
 pivot.scale.y=({saturn:.902,jupiter:.935,uranus:.977,neptune:.983,earth:.99665,mars:.9941})[id]||1;
 rings(id,pivot,random);
 if(typeof document!=='undefined'){
  const loader=new T.TextureLoader();
  const load=(m,url)=>{
   if(released)return;
   if(m===mat)m.color.set(body.color||0xbcb5ad);
   else m.visible=false;
   const tex=loader.load(url,()=>{
    if(released){tex.dispose();return;}
    m.map=tex;m.color.set(m.name==="dust"?0xba6533:0xffffff);m.visible=true;m.needsUpdate=true;
   },undefined,()=>{
    if(!released){m.map=null;m.color.set(colours[id]||body.color||0xbcb5ad);m.needsUpdate=true;}
    tex.dispose();
   });
   tex.colorSpace=T.SRGBColorSpace;
   return tex;
  };
  const path=file=>new URL('../assets/'+file,import.meta.url).href;
  if(id==='earth')mat.color.set(0x27659a);
  if(id==='earth')import('../assets/cinematics/earth.mjs').then(module=>load(mat,module.default)).catch(()=>mat.color.set(0x27659a));
  else if(maps[id]){
   const tex=load(mat,path(maps[id]));
   if(id==='jupiter'){tex.repeat.y=90/79.9;tex.offset.y=(1-tex.repeat.y)/2;}
  }else mat.map=paint(body,random);
  for(const [key,opacity,r] of decks[id]||[]){
   const m=new T.MeshStandardMaterial({transparent:true,opacity,depthWrite:false});
   m.name=key;
   const venus=key==='venus_atmosphere';
   const file=venus?'astronomy/2k_venus_atmosphere.jpg':'atmosphere/layers/'+(key==='dust'?'mars-thin-ice':key)+'-mobile.webp';
   const tex=load(m,path(file));
   tex.wrapS=T.RepeatWrapping;tex.repeat.x=venus?1:2;
   const layer=sphere(r,m);
   layer.name=key;
   layers.push(layer);
  }
 }
 if(decks[id]||body.star){
  const halo=sphere(body.star?1.21:1.043,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,
   uniforms:{tint:{value:new T.Color(id==='earth'?0x69bcff:colours[id]||body.color)},width:{value:body.star?.56:.285}},
   vertexShader:'varying vec3 n; varying vec3 eye; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); eye=projectionMatrix[3][3] == 1.0 ? vec3(0.,0.,1.) : -p.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec3 n; varying vec3 eye; uniform vec3 tint; uniform float width; void main(){ float s=abs(dot(normalize(n),normalize(eye))); gl_FragColor=vec4(tint,.56*pow(clamp(s/width,0.,1.),5.)); }'
  }));
  halo.renderOrder=2;
 }
 g.update=ms=>{
  const period=Math.abs(body.siderealHours||24)*3600000;
  // Obliquities >90° already encode retrograde rotation.
  globe.rotation.y=(ms%period)/period*TAU;
  layers.forEach((m,i)=>{
   const seconds=ms/1000;
   const drift=wind[id][i]/(body.radiusKm*1000);
   m.rotation.y=globe.rotation.y+(seconds*drift)%TAU;
   if(m.name==='dust')m.material.opacity=.06+.23*Math.pow(.5+.5*Math.sin(seconds/17500),4);
   // Differential shear across the cloud layer only. UVs derive from
   // immutable sphere latitudes so a suspended frame never adds drift.
   if(jets[id]){
    const uv=m.geometry.attributes.uv,tick=Math.floor(seconds/5);
    if(m.userData.tick===tick)return;
    m.userData.tick=tick;
    for(let row=0;row<=36;row++){
     const lat=(row/36-.5)*Math.PI;
     const offset=.012*Math.sin(jets[id]*lat)*Math.cos(lat)*Math.sin(tick*5*drift*18);
     for(let col=0;col<=64;col++)uv.setX(row*65+col,col/64+offset);
    }
    uv.needsUpdate=true;
   }
  });
 };
 return g;
}
