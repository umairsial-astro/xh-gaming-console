import * as T from '../vendor/three/three.module.min.js';
// Pure fictional visual effects. These source-surface artistic anchors coincide
// with dark original hull recesses, not a real propulsion or hardware design.
export const VISUAL_EXHAUST_ANCHORS=Object.freeze([[-2.2176,-2,1.8369],[1.198,-3.75,.66085],[-1.638,2.75,1.78855],[-.3292,2.65,1.16288]].map(Object.freeze));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x),hash=(x,y=0)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y));return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
function fbm(x,y){return .56*noise(x,y)+.28*noise(x*2.13,y*2.13)+.11*noise(x*4.2,y*4.2)+.05*noise(x*8.4,y*8.4);}
function dataMap(type,variant=0){
 const W=64,H=type==='flame'?128:64,rgba=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x+.5)/W,v=(y+.5)/H,xx=(u-.5)*2,yy=(v-.5)*2,n=fbm(u*7+variant*14,v*7+variant*11);
  let r,g,b,a;
  if(type==='flame'){
   // image row y=0: attachment (white core), base below broadens into dim pale-blue edge.
   const width=.20+.58*Math.pow(v,.82),rad=Math.abs(xx)/width,nr=rad+.14*(n-.5);
   a=clamp((1-smooth((nr-.1)/.86))*smooth(v/.04)*(1-smooth((v-.56)/.44))*(.75+.35*n));
   const hot=clamp((1-rad)*1.5)*(1-smooth((v-.17)/.55));r=164+hot*91;g=192+hot*61;b=238+hot*10;
  }else{
   const radial=Math.sqrt(xx*xx+yy*yy),fade=1-smooth((radial-.12)/.88);
   a=clamp(fade*fade*(.70+1.04*n)*(1-smooth((radial-.72)/.28)));
   r=g=b=175+Math.floor(n*70);
  }
  let i=(y*W+x)*4;rgba[i]=r;rgba[i+1]=g;rgba[i+2]=b;rgba[i+3]=Math.round(a*255);
 }
 const tex=new T.DataTexture(rgba,W,H,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.flipY=true;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true;return tex;
}
function makeCard(geom,tex,color,additive=false){
 const mat=new T.MeshBasicMaterial({map:tex,color,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:0,fog:true,toneMapped:false,blending:additive?T.AdditiveBlending:T.NormalBlending});
 const mesh=new T.Mesh(geom,mat);mesh.frustumCulled=false;return mesh;
}
const P=new T.Vector3(),UP=new T.Vector3(0,1,0),D=new T.Vector3(),V=new T.Vector3(),CAM=new T.Quaternion();
function measuredAnchors(root){
 const hull=root.userData.hullMesh;
 if(!hull)return null;
 root.updateMatrixWorld(true);const out=[];
 for(const [x,z,nominalY] of VISUAL_EXHAUST_ANCHORS){
  P.set(x,-.8,z).applyMatrix4(root.matrixWorld);D.set(0,1,0).transformDirection(root.matrixWorld);
  const hit=new T.Raycaster(P,D).intersectObject(hull)[0];
  if(!hit)return null;
  V.copy(hit.point);root.worldToLocal(V);
  if(Math.abs(V.y-nominalY)>.20)return null;out.push(new T.Vector3(x,V.y-.014,z));
 }
 return out;
}
export function makeFlightEffects(root,scene,software=false){
 const group=new T.Group();group.name='Source-belly emissive plume cards (fictional)';root.add(group);
 const dust=new T.Group();dust.name='Soft translucent airborne exhaust and local ground dust';scene.add(dust);
 const geom=new T.PlaneGeometry(1,1),flame=dataMap('flame'),smokeMaps=[dataMap('smoke',0),dataMap('smoke',1),dataMap('smoke',2)];
 const jets=[];
 for(const [x,z,y] of VISUAL_EXHAUST_ANCHORS){
  const anchor=new T.Group();anchor.position.set(x,y-.014,z);group.add(anchor);const cards=[];
  // Three crossed, tapered translucent cards, no new geometry on hull.
  for(let i=0;i<(software?2:3);i++){
   const mesh=makeCard(geom,flame,0xffffff,!software);mesh.rotation.y=i*Math.PI/(software?2:3);anchor.add(mesh);cards.push(mesh);
  }
  jets.push({anchor,cards});
 }
 const motes=[],count=software?16:32;
 for(let i=0;i<count;i++){const mesh=makeCard(geom,smokeMaps[i%smokeMaps.length],0xc4c0b7,false);dust.add(mesh);motes.push({mesh,i,seed:hash(i+41),kind:i<count*.54?'plume':'ground',jetIndex:i%4});}
 group.visible=dust.visible=false;
 return {group,dust,jets,motes,anchored:false,root,software,lastPower:0,geom,flame,smokeMaps};
}
export function updateFlightEffects(fx,f,t,terrainHeight,wx,camera){
 if(!fx)return;
 const power=f?.piloting?clamp(f.plume||0):0,alt=f?.altitudeM||0,sec=(Number(t)||0)*.001;
 fx.group.visible=power>.015&&!!fx.root.userData.hullMesh;
 // Don't float unanchored effects over pre-load fallback model.
 if(fx.group.visible&&!fx.anchored){
  const anchors=measuredAnchors(fx.root);if(anchors){for(let i=0;i<anchors.length;i++)fx.jets[i].anchor.position.copy(anchors[i]);fx.anchored=true;}else fx.group.visible=false;
 }
 fx.dust.visible=power>.025&&fx.anchored;
 if(!fx.group.visible&&!fx.dust.visible)return;
 fx.root.updateMatrixWorld(true);
 const wind=wx?.windVectorMps||[0,0,0];
 const opacityNearGround=1-smooth((alt-2)/12);
 for(let i=0;i<fx.jets.length;i++){
  const j=fx.jets[i],length=Math.min(2.4+power*1.35,Math.max(.42,alt+j.anchor.position.y+.30)),wiggle=.93+.07*Math.sin(sec*21+i*2.7);
  for(let k=0;k<j.cards.length;k++){const c=j.cards[k];c.scale.set(.58+power*.36,length*wiggle,1);c.position.y=-length*wiggle*.5;c.material.opacity=power*(fx.software?.60:.49);}
 }
 if(camera?.getWorldQuaternion)camera.getWorldQuaternion(CAM);else CAM.setFromAxisAngle(UP,f?.heading||0);
 // Every particle is a world-space soft textured plane; no solid white spheres,
 // cards clipped to terrain, seeded smooth down/out flow and bounded counts.
 for(const m of fx.motes){
  const j=fx.jets[m.jetIndex],mesh=m.mesh,age=fract(sec*(m.kind==='plume'?.56:.24)+m.seed),envelope=smooth(age/.14)*(1-smooth((age-.67)/.33));
  j.anchor.getWorldPosition(P);
  fx.root.getWorldQuaternion(CAM);D.set(0,-1,0).applyQuaternion(CAM);
  let radius,opacity,angle=m.i*2.399963+sec*.12;
  if(m.kind==='plume'){
   const dist=.22+age*(2.7+power*2.6);
   const lateral=(.08+age*.60)*(m.seed-.45)*2;
   mesh.position.copy(P).addScaledVector(D,dist);mesh.position.x+=Math.cos(angle)*lateral+wind[0]*age*.035;mesh.position.z+=Math.sin(angle)*lateral+wind[2]*age*.035;
   radius=.55+age*1.68;opacity=power*.46*envelope;
   mesh.material.color.set(0xd0d1c9);
  }else{
   const terrainY=terrainHeight(P.x,P.z),drop=P.y-terrainY;
   const driftD=Math.max(0,drop);
   const impactX=P.x+D.x*driftD,impactZ=P.z+D.z*driftD;
   const spread=.35+age*(4.7+power*2.5);
   const x=impactX+Math.cos(angle)*spread+wind[0]*age*.075,z=impactZ+Math.sin(angle)*spread+wind[2]*age*.075;
   radius=1.35+age*3.0;mesh.position.set(x,terrainHeight(x,z)+radius*.38+.09,z);
   opacity=power*opacityNearGround*.48*envelope;mesh.material.color.set(0xb2a08c);
  }
  const ground=terrainHeight(mesh.position.x,mesh.position.z);
  if(m.kind==='plume'&&mesh.position.y<ground+radius*.27)opacity=0;
  mesh.visible=opacity>.012;mesh.material.opacity=opacity;
  if(camera?.getWorldQuaternion)camera.getWorldQuaternion(mesh.quaternion);else mesh.quaternion.setFromAxisAngle(UP,f?.heading||0);
  mesh.rotateZ(m.seed*6.28+age*.65);
  mesh.scale.set(radius*(m.kind==='ground'?1.45:1),radius*(m.kind==='ground'?.62:1),1);
 }
}
export function applyFlightAtmosphere(scene,weather,height=0){if(!scene.fog)return;const h=Math.max(0,height),factor=Math.exp(-h/8500);scene.fog.density=weather.fogDensity*factor;scene.userData.atmosphereRatio=factor;scene.userData.atmospherePressurePa=weather.pressurePa*factor;}
export function disposeFlightEffects(fx){if(!fx)return;fx.group.removeFromParent();fx.dust.removeFromParent();for(const j of fx.jets)for(const c of j.cards)c.material.dispose();for(const m of fx.motes)m.mesh.material.dispose();fx.geom.dispose();fx.flame.dispose();fx.smokeMaps.forEach(x=>x.dispose());}
