import * as T from '../vendor/three/three.module.min.js';
// Original: (FREE) Cyberpunk Hovercar — Lionsharp Studios.
// Adaptation (mesh coordinates, material restoration, LOD and encoded texture derivatives)
// offered under CC BY-SA 4.0. See licenses/lionsharp-hovercar-CC-BY-SA-4.0.txt.
// Fictional civilian vehicle art only; separate from X HORIZON's original game code.
export const HOVERCAR_SOURCE=Object.freeze({
 name:'(FREE) Cyberpunk Hovercar',creator:'Lionsharp Studios',
 url:'https://sketchfab.com/3d-models/free-cyberpunk-hovercar-3205b1075bb44ffc826bce0c2a04d74c',
 license:'CC BY-SA 4.0',licenseUrl:'https://creativecommons.org/licenses/by-sa/4.0/',
 lengthM:5.8,widthM:2.793922,heightM:1.794551,collisionRadiusM:3.22,
 bounds:Object.freeze([Object.freeze([-1.396961,0,-2.9]),Object.freeze([1.396961,1.794551,2.9])]),
 parkedFloorClearanceM:0,nominalHangarSlotM:Object.freeze([3.4,2.2,6.4]),
 frontAxis:'+Z',upAxis:'+Y'
});
const files={
 bodyHigh:()=>import('../assets/models/lionsharp-hovercar-body-base-high-v102.mjs'),
 bodyLow:()=>import('../assets/models/lionsharp-hovercar-body-base-low-v102.mjs'),
 metalHigh:()=>import('../assets/models/lionsharp-hovercar-metal-base-high-v102.mjs'),
 metalLow:()=>import('../assets/models/lionsharp-hovercar-metal-base-low-v102.mjs'),
 plasticHigh:()=>import('../assets/models/lionsharp-hovercar-plastic-base-high-v102.mjs'),
 plasticLow:()=>import('../assets/models/lionsharp-hovercar-plastic-base-low-v102.mjs'),
 lightsHigh:()=>import('../assets/models/lionsharp-hovercar-lights-high-v102.mjs'),
 lightsLow:()=>import('../assets/models/lionsharp-hovercar-lights-low-v102.mjs'),
 bodyRough:()=>import('../assets/models/lionsharp-hovercar-body-rough-v102.mjs'),
 metalRough:()=>import('../assets/models/lionsharp-hovercar-metal-rough-v102.mjs'),
 bodyNormal:()=>import('../assets/models/lionsharp-hovercar-body-normal-v102.mjs'),
 bodySpec:()=>import('../assets/models/lionsharp-hovercar-body-spec-v102.mjs'),
 metalSpec:()=>import('../assets/models/lionsharp-hovercar-metal-spec-v102.mjs'),
 plasticSpec:()=>import('../assets/models/lionsharp-hovercar-plastic-spec-v102.mjs')
};
function decode(s,Type){return new Type(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)}
async function tex(key,srgb){
 const {default:url}=await files[key]();
 return new Promise((ok,fail)=>new T.TextureLoader().load(url,t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;ok(t)},undefined,fail));
}
async function material(software,neutralPalette=false){
 const Mats={
 cdp_body:new T.MeshPhysicalMaterial({color:0xbdc3c8,metalness:.48,roughness:.42,clearcoat:.15}),
 cdp_metal:new T.MeshPhysicalMaterial({color:0x818080,metalness:.72,roughness:.40}),
 cdp_plastic:new T.MeshPhysicalMaterial({color:0x585653,metalness:0,roughness:.53}),
 gloss:new T.MeshPhysicalMaterial({color:0x16242e,metalness:.2,roughness:.17,clearcoat:.85,clearcoatRoughness:.13}),
 paint:new T.MeshStandardMaterial({color:0x325965,metalness:.4,roughness:.26}),
 Material:new T.MeshStandardMaterial({color:0x1c3036,metalness:.20,roughness:.5}),
 'white light':new T.MeshStandardMaterial({color:0xfffff0,emissive:0xffecd0,emissiveIntensity:1.2,roughness:.35}),
 thruster:new T.MeshStandardMaterial({color:0x54bfea,emissive:0x0064a2,emissiveIntensity:1.6,roughness:.4})
 };
 if(neutralPalette){for(const [key,m]of Object.entries(Mats)){m.name=key;m.color.set(/plastic|gloss|Material/.test(key)?0x343638:/light|thruster/.test(key)?0xf5f5f5:key==='cdp_metal'?0x9da0a3:0xd5d7d9);if(/light|thruster/.test(key))m.emissive.set(0xffffff);}}
 Object.values(Mats).forEach(m=>m.side=T.DoubleSide);
 if(typeof Image==='undefined')return {Mats,textured:false};
 const lod=software?'Low':'High';
 async function attach(mat,prop,key,srgb,finish){try{const map=await tex(key,srgb);mat[prop]=map;if(finish)finish(mat,map);return true}catch{return false}}
 const jobs=neutralPalette?[]:[
 attach(Mats.cdp_body,'map','body'+lod,true,m=>m.color.set(0xffffff)),
 attach(Mats.cdp_metal,'map','metal'+lod,true,m=>m.color.set(0xffffff)),
 attach(Mats.cdp_plastic,'map','plastic'+lod,true,m=>m.color.set(0xffffff)),
 attach(Mats['white light'],'map','lights'+lod,true,(m,t)=>{m.color.set(0xffffff);m.emissive.set(0xffffff);m.emissiveMap=t})
 ];
 if(!software)jobs.push(attach(Mats.cdp_body,'roughnessMap','bodyRough',false,m=>m.roughness=1),attach(Mats.cdp_metal,'roughnessMap','metalRough',false,m=>m.roughness=1),
 attach(Mats.cdp_body,'normalMap','bodyNormal',false,m=>m.normalScale.set(.7,.7)),attach(Mats.cdp_body,'specularColorMap','bodySpec',true),attach(Mats.cdp_metal,'specularColorMap','metalSpec',true),attach(Mats.cdp_plastic,'specularIntensityMap','plasticSpec',false));
 const statuses=await Promise.all(jobs);
 Object.values(Mats).forEach(m=>m.needsUpdate=true);
 return {Mats,textured:statuses.slice(0,4).every(Boolean)};
}
export async function loadLionsharpHovercar({software=false,retryToken=null,neutralPalette=false}={}){
 // Failed native ES-module imports can remain cached in a browser session.
 // Explicit retry reloads the same credited source LOD, never substitute art.
 const native=software?new URL('../assets/models/lionsharp-hovercar-low-v102.mjs',import.meta.url):new URL('../assets/models/lionsharp-hovercar-high-v102.mjs',import.meta.url);
 if(retryToken!==null)native.searchParams.set('source-retry',String(retryToken));
 const [{default:obj}, {Mats,textured}]=await Promise.all([import(native.href),material(software,neutralPalette)]);
 if(!obj?.parts?.length||!Number.isFinite(obj.meta?.triangles))throw Error('Native hovercar geometry incomplete');
 const root=new T.Group();root.name='Lionsharp Studios | civilian hovercar | CC BY-SA 4.0';
 for(const d of obj.parts){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(d.p,Int16Array),x=>x*d.scale),3));
  geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(d.n,Int16Array),x=>x/32767),3));
  geo.setAttribute('uv',new T.BufferAttribute(Float32Array.from(decode(d.uv,Uint16Array),(x,j)=>d.uvMin[j%2]+x/65535*d.uvRange[j%2]),2));
  geo.setIndex(new T.BufferAttribute(decode(d.i,Uint16Array),1));geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,Mats[d.material]||Mats.Material);mesh.name=d.name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
 }
 root.userData.hovercar={source:HOVERCAR_SOURCE,triangles:obj.meta.triangles,software,textured,neutralPalette,materials:Mats,hasPlayableInterior:false};
 return root;
}
// Cosmetic source-aligned blue illumination only. The original native
// thruster mesh remains intact; this is neither a motor model nor a flight mechanic.
function installHoverBoostLight(root){
 const mats=root.userData.hovercar?.materials,part=root.children.find(o=>o.isMesh&&o.material===mats?.thruster);if(!part)return null;
 const box=part.geometry.boundingBox; if(!box||box.min.z>=0)return null;
 const group=new T.Group();group.name='Original hovercar | fictional blue boost light';group.position.set((box.min.x+box.max.x)/2,(box.min.y+box.max.y)/2,box.min.z);
 const W=64,H=32,data=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=x/(W-1),v=Math.abs(y/(H-1)*2-1),envelope=Math.max(0,1-v/(.22+.78*(1-u))),a=Math.pow(1-u,1.6)*envelope**2,i=(y*W+x)*4;data[i]=root.userData.hovercar.neutralPalette?245:90+130*(1-u);data[i+1]=root.userData.hovercar.neutralPalette?245:176+68*(1-u);data[i+2]=root.userData.hovercar.neutralPalette?245:255;data[i+3]=Math.round(225*a);}
 const map=new T.DataTexture(data,W,H,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([-.42,0,0,.42,0,0,.42,0,-1,-.42,0,-1],3));geom.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));geom.setIndex([0,1,2,0,2,3]);geom.computeVertexNormals();
 const cards=[];for(const rot of [0,Math.PI/2]){const mat=new T.MeshBasicMaterial({map,color:0xffffff,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});const mesh=new T.Mesh(geom,mat);mesh.rotation.z=rot;mesh.visible=false;mesh.name='Fictional blue boost light card';group.add(mesh);cards.push(mesh);}
 root.add(group);return{group,cards,power:0};
}
// Pure artistic pose, no simulation or real engine modelling.
// Coordinates are full world position (parked Y exactly deck height). Optional fictional visual banking/wobble.
export function poseLionsharpHovercar(root,{x=0,y=0,z=0,yaw=0,pitch=0,roll=0,hoverM=0,time=0,boost=false}={}){
 root.position.set(x,y+Math.max(0,hoverM),z);root.rotation.set(pitch,yaw,roll,'YXZ');
 const mats=root.userData.hovercar?.materials;if(mats){mats.thruster.emissiveIntensity=boost?4.2:hoverM>0?1.25+.35*Math.sin(time*3):.2;mats.thruster.emissive.set(root.userData.hovercar.neutralPalette?0xffffff:boost?0x168dff:0x0064a2);mats['white light'].emissiveIntensity=hoverM>0?1.25:.45;}
 const state=root.userData.hovercar;if(state&&boost&&!state.boostLight)state.boostLight=installHoverBoostLight(root);
 const effect=state?.boostLight;if(effect){effect.power=boost?1:0;effect.group.visible=!!boost;effect.group.scale.set(1,1,1.1+.12*Math.sin(time*11));for(const c of effect.cards){c.visible=!!boost;c.material.opacity=boost?.84:0;}}
 return root;
}
