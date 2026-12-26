import * as T from '../vendor/three/three.module.min.js';
// Pure fictional visual effects. These source-surface artistic anchors coincide
// with dark original hull recesses, not a real propulsion or hardware design.
export const VISUAL_EXHAUST_ANCHORS=Object.freeze([[-2.2176,-2,1.8369],[1.198,-3.75,.66085],[-1.638,2.75,1.78855],[-.3292,2.65,1.16288]].map(Object.freeze));
export const AFT_VISUAL_DISCS=Object.freeze([[-1.27,3.12],[1.36,3.12]].map(Object.freeze));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fract=x=>x-Math.floor(x),hash=(x,y=0)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
function noise(x,y){const a=Math.floor(x),b=Math.floor(y),u=smooth(fract(x)),v=smooth(fract(y));return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
function fbm(x,y){return .56*noise(x,y)+.28*noise(x*2.13,y*2.13)+.11*noise(x*4.2,y*4.2)+.05*noise(x*8.4,y*8.4);}
function dataMap(type,variant=0){
 const W=64,H=type==='flame'||type==='core'?128:64,rgba=new Uint8Array(W*H*4);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=(x+.5)/W,v=(y+.5)/H,xx=(u-.5)*2,yy=(v-.5)*2,n=fbm(u*7+variant*14,v*7+variant*11);
  let r,g,b,a;
  if(type==='flame'||type==='core'){
   // image row y=0: attachment (white core), base below broadens into dim pale-blue edge.
   const width=type==='core'?.10+.24*Math.pow(v,.82):.18+.68*Math.pow(v,.82),rad=Math.abs(xx)/width,nr=rad+.14*(n-.5);
   a=clamp((1-smooth((nr-.1)/.86))*smooth(v/.04)*(1-smooth((v-.56)/.44))*(.75+.35*n));
   const hot=clamp((1-rad)*1.5)*(1-smooth((v-.17)/.55));r=type==='core'?223+hot*32:139+hot*116;g=type==='core'?236+hot*19:175+hot*80;b=244+hot*11;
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
 for(const [x,y] of AFT_VISUAL_DISCS){P.set(x,y,-9).applyMatrix4(root.matrixWorld);D.set(0,0,1).transformDirection(root.matrixWorld);const hit=new T.Raycaster(P,D).intersectObject(hull,false)[0];if(!hit)return null;root.worldToLocal(V.copy(hit.point));points.push(new T.Vector3(x,y,V.z-.016));}
 return points;
}
function measuredAnchors(root){
 const hull=root.userData.hullMesh;
 if(!hull)return null;
 root.updateMatrixWorld(true);const out=[];
 for(const [x,z,nominalY] of VISUAL_EXHAUST_ANCHORS){
  P.set(x,-.8,z).applyMatrix4(root.matrixWorld);D.set(0,1,0).transformDirection(root.matrixWorld);
  const hit=new T.Raycaster(P,D).intersectObject(hull,false)[0];
  if(!hit)return null;
  V.copy(hit.point);root.worldToLocal(V);
  if(Math.abs(V.y-nominalY)>.20)return null;out.push(new T.Vector3(x,V.y-.014,z));
 }
 return out;
}
// The in-space world can be rebuilt directly after Pause, without running a
// surface flight frame. Measure the same actual source exhaust anchors on demand.
export function anchorAftExhaust(fx){
 if(!fx?.root?.userData.hullMesh)return false;
 if(fx.aftAnchored)return true;
 const points=measuredAft(fx.root);if(!points)return false;
 for(let i=0;i<points.length;i++)fx.aft[i].anchor.position.copy(points[i]);
 fx.aftAnchored=true;return true;
}
export function makeFlightEffects(root,scene,software=false){
 const group=new T.Group();group.name='Source-belly emissive plume cards (fictional)';root.add(group);
 const dust=new T.Group();dust.name='Soft translucent airborne exhaust and local ground dust';scene.add(dust);
 const geom=new T.PlaneGeometry(1,1),flame=dataMap('flame'),coreMap=dataMap('core'),smokeMaps=[dataMap('smoke',0),dataMap('smoke',1),dataMap('smoke',2)];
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
  const pivot=new T.Group();nozzleGroup.add(pivot);const cores=[];for(let i=0;i<2;i++){const c=makeCard(geom,coreMap,0xffffff,!software);c.rotation.y=i*Math.PI/2;anchor.add(c);cores.push(c);}jets.push({anchor,cards,pivot,cores});
 }
 for(let j=0;j<AFT_VISUAL_DISCS.length;j++){const anchor=new T.Group();anchor.rotation.x=Math.PI/2;group.add(anchor);const cards=[];for(let i=0;i<(software?2:3);i++){const card=makeCard(geom,aftFlame,0xffffff,!software);card.rotation.y=i*Math.PI/(software?2:3);anchor.add(card);cards.push(card);}const cores=[];for(let k=0;k<2;k++){const c=makeCard(geom,coreMap,0xffffff,!software);c.rotation.y=k*Math.PI/2;anchor.add(c);cores.push(c);}aft.push({anchor,cards,cores});}
 const motes=[],count=software?16:32;
 for(let i=0;i<count;i++){const mesh=makeCard(geom,smokeMaps[i%smokeMaps.length],0xc4c0b7,false);dust.add(mesh);motes.push({mesh,i,seed:hash(i+41),kind:i<count*.54?'plume':'ground',jetIndex:i%4,age:99,life:1.4,velocity:new T.Vector3(),spawn:hash(i+87)*.7});}
 const aftMotes=[];for(let i=0;i<(software?8:18);i++){const mesh=makeCard(geom,smokeMaps[i%3],0xbebfc2,false);dust.add(mesh);aftMotes.push({mesh,seed:hash(i+71),jetIndex:i%2,i,age:99,life:1.8,velocity:new T.Vector3(),spawn:hash(i+17)*.7});}
 group.visible=dust.visible=nozzleGroup.visible=false;
 return {group,dust,jets,aft,motes,aftMotes,anchored:false,aftAnchored:false,root,software,lastPower:0,geom,flame,aftFlame,smokeMaps,coreMap,nozzleGroup,collarGeo,linerGeo,collarMat,linerMat};
}
export function updateFlightEffects(fx,f,t,terrainHeight,wx,camera){
 if(!fx)return;
 const travel=f?.piloting?clamp(f.travelBlend||0):0,raw=f?.piloting?clamp(f.plume||0):0,alt=f?.altitudeM||0,sec=(Number(t)||0)*.001;
 const dt=Number.isFinite(fx.sec)&&sec>=fx.sec?Math.min(.10,Math.max(.001,sec-fx.sec)):.016;fx.sec=sec;
 const targetAft=f?.piloting&&alt>1.25?(1-travel)*clamp((f.pitch||0)*9)*.60+travel*clamp(.76+Math.abs(f.pitch||0)*2.0):0;
 fx.filteredPower=(fx.filteredPower||0)+(raw-(fx.filteredPower||0))*(1-Math.exp(-dt*(raw>(fx.filteredPower||0)?13:7)));
 fx.filteredAft=(fx.filteredAft||0)+(targetAft-(fx.filteredAft||0))*(1-Math.exp(-dt*(targetAft>(fx.filteredAft||0)?10:6)));
 const power=fx.filteredPower,localPower=power*(1-travel*.45),aftPower=fx.filteredAft,atmosphere=Number.isFinite(wx?.pressurePa)?clamp(wx.pressurePa/610):1;
 fx.group.visible=power>.015&&!!fx.root.userData.hullMesh;
 // Don't float unanchored effects over pre-load fallback model.
 if(fx.root.userData.hullMesh&&!fx.anchored){
  const anchors=measuredAnchors(fx.root);if(anchors){for(let i=0;i<anchors.length;i++){fx.jets[i].anchor.position.copy(anchors[i]);fx.jets[i].pivot.position.copy(anchors[i]);}fx.anchored=true;}else fx.group.visible=false;
 }
 anchorAftExhaust(fx);
 fx.nozzleGroup.visible=false;fx.group.visible=fx.anchored&&(power>.015||aftPower>.015);fx.dust.visible=fx.anchored&&(power>.025||aftPower>.025||[...fx.motes,...fx.aftMotes].some(m=>m.age<m.life));
 const tiltX=f?.piloting?travel*Math.PI*.5+(1-travel)*clamp((f.pitch||0)*1.8,-.28,.28):0,tiltZ=f?.piloting?(1-travel)*clamp((f.bank||0)*.82,-.24,.24):0;
 for(const j of fx.jets){j.anchor.rotation.set(tiltX,0,tiltZ);j.pivot.rotation.copy(j.anchor.rotation);}
 if(!fx.group.visible&&!fx.dust.visible)return;
 fx.root.updateMatrixWorld(true);
 const wind=wx?.windVectorMps||[0,0,0];
 const opacityNearGround=(1-smooth((alt-2)/12))*(1-travel);
 for(let i=0;i<fx.jets.length;i++){
  const j=fx.jets[i],driveLength=Math.min(2.4+power*1.35,Math.max(.42,alt+j.anchor.position.y+.30)),length=driveLength*(1-travel)+(2.3+power*1.8)*travel,wiggle=.93+.07*Math.sin(sec*21+i*2.7);
  for(let k=0;k<j.cards.length;k++){const c=j.cards[k];c.scale.set(.58+power*.36,length*wiggle,1);c.position.y=-length*wiggle*.5;c.material.opacity=localPower*(fx.software?.41:.45);}for(const c of j.cores){const k=length*.70;c.position.y=-k*.5;c.scale.set(.34+power*.18,k,1);c.material.opacity=localPower*(fx.software?.70:.86);}
 }
 for(let i=0;i<fx.aft.length;i++){const j=fx.aft[i],length=5.5+aftPower*7.3,wiggle=.92+.08*Math.sin(sec*18+i*2.1);j.anchor.visible=fx.aftAnchored&&aftPower>.015;for(const c of j.cards){c.scale.set(1.8+aftPower*1.1,length*wiggle,1);c.position.y=-length*wiggle*.5;c.material.opacity=aftPower*(fx.software?.48:.61);}for(const c of j.cores){const k=length*.68;c.position.y=-k*.5;c.scale.set(.95+aftPower*.35,k,1);c.material.opacity=aftPower*(fx.software?.77:.91);}}
 if(camera?.getWorldQuaternion)camera.getWorldQuaternion(CAM);else CAM.setFromAxisAngle(UP,f?.heading||0);
 // Puffs retain world-space positions after source passes, so the previous
 // flight leaves a short dissipating trail rather than teleporting smoke.
 const updateMote=(m,j,power,ground=false,aft=false)=>{
  const mesh=m.mesh;m.age+=dt;
  if(m.age>=m.life){m.spawn-=dt;if(power*atmosphere>.055&&m.spawn<=0){j.anchor.getWorldPosition(P);j.anchor.getWorldQuaternion(CAM);D.set(0,-1,0).applyQuaternion(CAM);m.age=0;m.life=(ground?2.15:aft?1.65:1.15)+m.seed*.55;m.power=power*atmosphere;m.spawn=.18+.40*m.seed;mesh.position.copy(P);
    if(ground){const g=terrainHeight(P.x,P.z),drop=Math.max(0,P.y-g),x=P.x+D.x*drop,z=P.z+D.z*drop,a=m.i*2.399963;m.velocity.set(Math.cos(a)*(2.2+power),0,Math.sin(a)*(2.2+power));mesh.position.set(x,terrainHeight(x,z)+.12,z);}
    else {const a=m.i*2.399963;m.velocity.copy(D).multiplyScalar((aft?5.0:3.4)+power*2.4);m.velocity.x+=Math.cos(a)*.45;m.velocity.z+=Math.sin(a)*.45;}
   }else{mesh.visible=false;return;}
  }
  const age=clamp(m.age/m.life),envelope=smooth(age/.11)*(1-smooth((age-.54)/.46)),size=ground?.8+age*3.0:aft?.65+age*2.6:.30+age*1.55;
  mesh.position.addScaledVector(m.velocity,dt);mesh.position.x+=wind[0]*dt*.025;mesh.position.z+=wind[2]*dt*.025;
  const g=terrainHeight(mesh.position.x,mesh.position.z);if(ground)mesh.position.y=g+.13+size*.28;
  const opacity=(ground?.45:aft?.24:.38)*(m.power||0)*envelope*(ground?opacityNearGround:1);
  mesh.visible=opacity>.011&&(ground||mesh.position.y>g+size*.22);mesh.material.opacity=opacity;mesh.material.color.set(ground?0xb39a82:0xd0d4d7);if(camera?.getWorldQuaternion)camera.getWorldQuaternion(mesh.quaternion);else mesh.quaternion.setFromAxisAngle(UP,f?.heading||0);mesh.rotateZ(m.seed*6.28+age*.8);mesh.scale.set(size*(ground?1.55:1),size*(ground?.62:1),1);
 };
 for(const m of fx.motes)updateMote(m,fx.jets[m.jetIndex],m.kind==='ground'?localPower*opacityNearGround:localPower,m.kind==='ground');
 for(const m of fx.aftMotes)updateMote(m,fx.aft[m.jetIndex],fx.aftAnchored?aftPower:0,false,true);

}
export function applyFlightAtmosphere(scene,weather,height=0){if(!scene.fog)return;const h=Math.max(0,height),factor=Math.exp(-h/8500);scene.fog.density=weather.fogDensity*factor;scene.userData.atmosphereRatio=factor;scene.userData.atmospherePressurePa=weather.pressurePa*factor;}
export function disposeFlightEffects(fx){if(!fx)return;fx.group.removeFromParent();fx.dust.removeFromParent();fx.nozzleGroup.removeFromParent();for(const j of fx.aft)for(const c of [...j.cards,...j.cores])c.material.dispose();for(const m of fx.aftMotes)m.mesh.material.dispose();fx.aftFlame.dispose();fx.collarGeo.dispose();fx.linerGeo.dispose();fx.collarMat.dispose();fx.linerMat.dispose();for(const j of fx.jets)for(const c of [...j.cards,...j.cores])c.material.dispose();fx.coreMap.dispose();for(const m of fx.motes)m.mesh.material.dispose();fx.geom.dispose();fx.flame.dispose();fx.smokeMaps.forEach(x=>x.dispose());}
