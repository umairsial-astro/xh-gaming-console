import * as T from '../vendor/three/three.module.min.js';
// Pure fictional visual effects. These source-surface artistic anchors coincide
// with dark original hull recesses, not a real propulsion or hardware design.
export const VISUAL_EXHAUST_ANCHORS=Object.freeze([[-2.2176,-2,1.8369],[1.198,-3.75,.66085],[-1.638,2.75,1.78855],[-.3292,2.65,1.16288]].map(Object.freeze));
export const AFT_VISUAL_DISCS=Object.freeze([[-1.27,3.12],[1.36,3.12]].map(Object.freeze));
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
function measuredAft(root){
 const hull=root.userData.hullMesh;if(!hull)return null;root.updateMatrixWorld(true);const points=[];
 for(const [x,y] of AFT_VISUAL_DISCS){P.set(x,y,-9).applyMatrix4(root.matrixWorld);D.set(0,0,1).transformDirection(root.matrixWorld);const hit=new T.Raycaster(P,D).intersectObject(hull)[0];if(!hit)return null;root.worldToLocal(V.copy(hit.point));points.push(new T.Vector3(x,y,V.z-.016));}
 return points;
}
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
 const jets=[],aft=[],nozzleGroup=new T.Group();nozzleGroup.name='Hull-recess articulated visual exhaust collars';root.add(nozzleGroup);
 const collarGeo=new T.TorusGeometry(.24,.035,6,software?14:26),linerGeo=new T.CylinderGeometry(.202,.242,.12,software?14:26,1,true);
 const collarMat=new T.MeshStandardMaterial({color:0x878d90,metalness:.85,roughness:.4}),linerMat=new T.MeshStandardMaterial({color:0x27292b,metalness:.45,roughness:.69,side:T.DoubleSide});
 const aftFlame=dataMap('flame',3);

 for(const [x,z,y] of VISUAL_EXHAUST_ANCHORS){
  const anchor=new T.Group();anchor.position.set(x,y-.014,z);group.add(anchor);const cards=[];
  // Three crossed, tapered translucent cards, no new geometry on hull.
  for(let i=0;i<(software?2:3);i++){
   const mesh=makeCard(geom,flame,0xffffff,!software);mesh.rotation.y=i*Math.PI/(software?2:3);anchor.add(mesh);cards.push(mesh);
  }
  const pivot=new T.Group();nozzleGroup.add(pivot);const collar=new T.Mesh(collarGeo,collarMat);collar.rotation.x=Math.PI/2;collar.position.y=-.025;pivot.add(collar);const liner=new T.Mesh(linerGeo,linerMat);liner.position.y=-.035;pivot.add(liner);jets.push({anchor,cards,pivot});
 }
 for(let j=0;j<AFT_VISUAL_DISCS.length;j++){const anchor=new T.Group();anchor.rotation.x=Math.PI/2;group.add(anchor);const cards=[];for(let i=0;i<(software?2:3);i++){const card=makeCard(geom,aftFlame,0xffffff,!software);card.rotation.y=i*Math.PI/(software?2:3);anchor.add(card);cards.push(card);}aft.push({anchor,cards});}
 const motes=[],count=software?16:32;
 for(let i=0;i<count;i++){const mesh=makeCard(geom,smokeMaps[i%smokeMaps.length],0xc4c0b7,false);dust.add(mesh);motes.push({mesh,i,seed:hash(i+41),kind:i<count*.54?'plume':'ground',jetIndex:i%4});}
 const aftMotes=[];for(let i=0;i<(software?8:18);i++){const mesh=makeCard(geom,smokeMaps[i%3],0xbebfc2,false);dust.add(mesh);aftMotes.push({mesh,seed:hash(i+71),jetIndex:i%2,i});}
 group.visible=dust.visible=nozzleGroup.visible=false;
 return {group,dust,jets,aft,motes,aftMotes,anchored:false,aftAnchored:false,root,software,lastPower:0,geom,flame,aftFlame,smokeMaps,nozzleGroup,collarGeo,linerGeo,collarMat,linerMat};
}
export function updateFlightEffects(fx,f,t,terrainHeight,wx,camera){
 if(!fx)return;
 const travel=f?.piloting?clamp(f.travelBlend||0):0,power=f?.piloting?clamp(f.plume||0):0,localPower=power*(1-travel*.45),aftPower=f?.piloting&&f.altitudeM>1.25?(1-travel)*clamp((f.pitch||0)*9)*.60+travel*clamp(.76+Math.abs(f.pitch||0)*2.0):0,alt=f?.altitudeM||0,sec=(Number(t)||0)*.001;
 fx.group.visible=power>.015&&!!fx.root.userData.hullMesh;
 // Don't float unanchored effects over pre-load fallback model.
 if(fx.root.userData.hullMesh&&!fx.anchored){
  const anchors=measuredAnchors(fx.root);if(anchors){for(let i=0;i<anchors.length;i++){fx.jets[i].anchor.position.copy(anchors[i]);fx.jets[i].pivot.position.copy(anchors[i]);}fx.anchored=true;}else fx.group.visible=false;
 }
 if(fx.root.userData.hullMesh&&!fx.aftAnchored){const points=measuredAft(fx.root);if(points){for(let i=0;i<points.length;i++)fx.aft[i].anchor.position.copy(points[i]);fx.aftAnchored=true;}}
 fx.nozzleGroup.visible=fx.anchored;fx.group.visible=fx.anchored&&(power>.015||aftPower>.015);fx.dust.visible=fx.anchored&&(power>.025||aftPower>.025);
 const tiltX=f?.piloting?travel*Math.PI*.5+(1-travel)*clamp((f.pitch||0)*1.8,-.28,.28):0,tiltZ=f?.piloting?(1-travel)*clamp((f.bank||0)*.82,-.24,.24):0;
 for(const j of fx.jets){j.anchor.rotation.set(tiltX,0,tiltZ);j.pivot.rotation.copy(j.anchor.rotation);}
 if(!fx.group.visible&&!fx.dust.visible)return;
 fx.root.updateMatrixWorld(true);
 const wind=wx?.windVectorMps||[0,0,0];
 const opacityNearGround=(1-smooth((alt-2)/12))*(1-travel);
 for(let i=0;i<fx.jets.length;i++){
  const j=fx.jets[i],driveLength=Math.min(2.4+power*1.35,Math.max(.42,alt+j.anchor.position.y+.30)),length=driveLength*(1-travel)+(2.3+power*1.8)*travel,wiggle=.93+.07*Math.sin(sec*21+i*2.7);
  for(let k=0;k<j.cards.length;k++){const c=j.cards[k];c.scale.set(.58+power*.36,length*wiggle,1);c.position.y=-length*wiggle*.5;c.material.opacity=localPower*(fx.software?.60:.49);}
 }
 for(let i=0;i<fx.aft.length;i++){const j=fx.aft[i],length=5.5+aftPower*7.3,wiggle=.92+.08*Math.sin(sec*18+i*2.1);j.anchor.visible=fx.aftAnchored&&aftPower>.015;for(const c of j.cards){c.scale.set(1.8+aftPower*1.1,length*wiggle,1);c.position.y=-length*wiggle*.5;c.material.opacity=aftPower*(fx.software?.85:.77);}}
 if(camera?.getWorldQuaternion)camera.getWorldQuaternion(CAM);else CAM.setFromAxisAngle(UP,f?.heading||0);
 // Every particle is a world-space soft textured plane; no solid white spheres,
 // cards clipped to terrain, seeded smooth down/out flow and bounded counts.
 for(const m of fx.motes){
  const j=fx.jets[m.jetIndex],mesh=m.mesh,age=fract(sec*(m.kind==='plume'?.56:.24)+m.seed),envelope=smooth(age/.14)*(1-smooth((age-.67)/.33));
  j.anchor.getWorldPosition(P);
  j.anchor.getWorldQuaternion(CAM);D.set(0,-1,0).applyQuaternion(CAM);
  let radius,opacity,angle=m.i*2.399963+sec*.12;
  if(m.kind==='plume'){
   const dist=.22+age*(2.7+power*2.6);
   const lateral=(.08+age*.60)*(m.seed-.45)*2;
   mesh.position.copy(P).addScaledVector(D,dist);mesh.position.x+=Math.cos(angle)*lateral+wind[0]*age*.035;mesh.position.z+=Math.sin(angle)*lateral+wind[2]*age*.035;
   radius=.55+age*1.68;opacity=localPower*.46*envelope;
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
 for(const m of fx.aftMotes){const j=fx.aft[m.jetIndex],mesh=m.mesh,age=fract(sec*.45+m.seed),envelope=smooth(age/.15)*(1-smooth((age-.62)/.38));j.anchor.getWorldPosition(P);j.anchor.getWorldQuaternion(CAM);D.set(0,-1,0).applyQuaternion(CAM);const r=1.05+age*2.5;mesh.position.copy(P).addScaledVector(D,2.5+age*13.2);mesh.position.y+=Math.sin(m.i*2.4)*age*.7;mesh.position.x+=wind[0]*age*.06;mesh.position.z+=wind[2]*age*.06;const opacity=aftPower*envelope*.58;mesh.visible=fx.aftAnchored&&opacity>.012&&mesh.position.y>terrainHeight(mesh.position.x,mesh.position.z)+r*.24;mesh.material.opacity=opacity;if(camera?.getWorldQuaternion)camera.getWorldQuaternion(mesh.quaternion);else mesh.quaternion.setFromAxisAngle(UP,f?.heading||0);mesh.rotateZ(m.seed*6.28+age*.5);mesh.scale.set(r,r,1);}
}
export function applyFlightAtmosphere(scene,weather,height=0){if(!scene.fog)return;const h=Math.max(0,height),factor=Math.exp(-h/8500);scene.fog.density=weather.fogDensity*factor;scene.userData.atmosphereRatio=factor;scene.userData.atmospherePressurePa=weather.pressurePa*factor;}
export function disposeFlightEffects(fx){if(!fx)return;fx.group.removeFromParent();fx.dust.removeFromParent();fx.nozzleGroup.removeFromParent();for(const j of fx.aft)for(const c of j.cards)c.material.dispose();for(const m of fx.aftMotes)m.mesh.material.dispose();fx.aftFlame.dispose();fx.collarGeo.dispose();fx.linerGeo.dispose();fx.collarMat.dispose();fx.linerMat.dispose();for(const j of fx.jets)for(const c of j.cards)c.material.dispose();for(const m of fx.motes)m.mesh.material.dispose();fx.geom.dispose();fx.flame.dispose();fx.smokeMaps.forEach(x=>x.dispose());}
