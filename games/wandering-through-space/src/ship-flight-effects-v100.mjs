import * as T from '../vendor/three/three.module.min.js';
// Purely artistic light/smoke presentation for a fictional civilian game craft.
// Anchors are measured against the uploaded hull surface, not actual propulsion
// geometry or real engine design. CPU fallback uses transparent mesh layers.
const anchorSites=[[-1.25,-2.7],[1.25,-2.7],[-.56,1.9],[.56,1.9]];
const VERT='varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const FRAG=`varying vec2 vUv; varying vec3 vP;uniform float t;uniform float power;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){float axial=clamp(vUv.y,0.,1.);float n=h(floor(vec2(vUv.x*19.,axial*34.-t*27.)));float grain=.55+.45*n;float fade=smoothstep(0.,.25,axial)*(1.-smoothstep(.88,1.,axial)*.35);vec3 hot=mix(vec3(.27,.54,.82),vec3(.98,.88,.64),smoothstep(.38,.92,axial));gl_FragColor=vec4(hot,fade*grain*power*.46);}`;
function locateHull(root,newGroup){let list=[];root.traverse(o=>{if(o.isMesh&&!newGroup.children.includes(o)&&(/hull|skin|source/i.test(o.name)||o.userData.sourceHull))list.push(o);});return list.length?list:root.children.filter(o=>o!==newGroup);}
function measureAnchor(root,group,x,z){root.updateMatrixWorld(true);const start=new T.Vector3(x,-.8,z).applyMatrix4(root.matrixWorld),direction=new T.Vector3(0,1,0).transformDirection(root.matrixWorld),ray=new T.Raycaster(start,direction);let hit=ray.intersectObjects(locateHull(root,group),true)[0];if(hit){const p=root.worldToLocal(hit.point.clone());if(p.y>.2&&p.y<3.8)return p.y-.03;}return 1.6;}
export function makeFlightEffects(root,scene,software=false){
 const group=new T.Group();group.name='Fictional downward exhaust light';root.add(group);const jets=[];
 for(const [x,z] of anchorSites){const jet=new T.Group();jet.position.set(x,1.6,z);group.add(jet);
  const layers=[];for(let j=0;j<3;j++){let mat;
   if(!software&&j===2)mat=new T.ShaderMaterial({uniforms:{t:{value:0},power:{value:0}},vertexShader:VERT,fragmentShader:FRAG,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});
   else mat=new T.MeshBasicMaterial({color:j===0?0xfff4c8:j===1?0xb9dcfa:0x6eb9ef,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:software?T.NormalBlending:T.AdditiveBlending});
   const shape=new T.CylinderGeometry(.075+j*.05,.24+j*.14,1.4+j*.35,software?10:22,software?1:5,true),mesh=new T.Mesh(shape,mat);mesh.position.y=-(1.4+j*.35)*.5;jet.add(mesh);layers.push(mesh);}
  jets.push({jet,layers,x,z});
 }
 const dust=new T.Group();dust.name='Near-surface dust response';scene.add(dust);const motes=[];
 for(let i=0;i<(software?7:18);i++){const m=new T.MeshBasicMaterial({color:0xa78b6b,transparent:true,opacity:0,depthWrite:false}),mesh=new T.Mesh(new T.SphereGeometry(1,software?7:10,5),m);dust.add(mesh);motes.push(mesh);}
 group.visible=dust.visible=false;return{group,jets,dust,motes,anchored:false,root,software};
}
export function updateFlightEffects(fx,f,t,terrainHeight,wx){
 const p=f?.piloting?f.plume||0:0;fx.group.visible=p>.015;fx.dust.visible=p>.03&&f.altitudeM<7;if(!fx.group.visible)return;
 if(!fx.anchored&&fx.root.userData.sourceTriangles){for(const j of fx.jets)j.jet.position.y=measureAnchor(fx.root,fx.group,j.x,j.z);fx.anchored=true;}
 for(let i=0;i<fx.jets.length;i++){const j=fx.jets[i],flicker=.88+.12*Math.sin(t*.043+i*2.37);j.jet.scale.set(.72+p*.40,Math.min(1.9,.38+p*1.25)*flicker,.72+p*.40);
  for(let k=0;k<j.layers.length;k++){const m=j.layers[k].material;if(m.uniforms){m.uniforms.t.value=t*.001;m.uniforms.power.value=p;}else m.opacity=p*[.91,.48,.18][k];}}
 if(fx.dust.visible){const strength=p*(1-f.altitudeM/7),wind=wx?.windMps||0;for(let i=0;i<fx.motes.length;i++){const a=i*2.399963+(t*.0002),r=1.5+(i%5)*.75+(t*.0006%1.3),x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r,mesh=fx.motes[i];mesh.position.set(x,terrainHeight(x,z)+.17+(i%3)*.17,z);mesh.scale.set(1.1+wind*.055+(i%4)*.27,.2+(i%3)*.16,.85+(i%3)*.21);mesh.material.opacity=strength*.13;}}
}
export function applyFlightAtmosphere(scene,weather,height=0){if(!scene.fog)return;const h=Math.max(0,height),factor=Math.exp(-h/8500);scene.fog.density=weather.fogDensity*factor;scene.userData.atmosphereRatio=factor;scene.userData.atmospherePressurePa=weather.pressurePa*factor;}
