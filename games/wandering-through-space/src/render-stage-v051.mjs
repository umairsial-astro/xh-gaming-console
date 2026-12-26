import * as T from '../vendor/three/three.module.min.js';
import {disposeTree} from './models.mjs';
import {analyticShadow} from './environment-v05.mjs';
import {terrainHeight} from './surface-physics.mjs';
// Lightweight stage renderer. Intentionally uses independent canvas for CPU fallback.
export class RenderStage {
 constructor(host,quality='balanced'){
  this.host=host;this.quality=quality;this.canvas=document.createElement('canvas');this.canvas.className='scene-canvas';this.renderer=null;this.ctx=null;this.mode='software';this.width=0;this.height=0;this.disposed=false;this.last=0;this.lastDrawAt=0;this.drawFps=0;this.drawMs=0;this.mapCache=new WeakMap();
  try{const context=this.canvas.getContext('webgl2',{alpha:true,antialias:quality!=='low',powerPreference:quality==='low'?'low-power':'high-performance'});if(context){this.renderer=new T.WebGLRenderer({canvas:this.canvas,context,alpha:true,antialias:true});this.renderer.setClearColor(0x000000,0);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.18;this.mode='webgl2';}}catch(e){this.renderer?.dispose();this.renderer=null;}
  if(!this.renderer){this.canvas=document.createElement('canvas');this.canvas.className='scene-canvas';this.ctx=this.canvas.getContext('2d',{alpha:true});}
  host.replaceChildren(this.canvas);host.dataset.renderer=this.mode;this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
 }
 resize(){if(this.disposed)return;const r=this.host.getBoundingClientRect(),w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height));if(w===this.width&&h===this.height)return;this.width=w;this.height=h;const p=this.quality==='low'?.8:this.quality==='high'?Math.min(1.75,devicePixelRatio||1):Math.min(1.2,devicePixelRatio||1);if(this.renderer){this.renderer.setPixelRatio(p);this.renderer.setSize(w,h,false);}else{let maxW=this.quality==='high'?1080:this.quality==='low'?680:900;let scale=Math.min(1,maxW/w,720/h);this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale);}}
 draw(scene,camera,now=performance.now()){if(this.disposed)return;this.resize();camera.aspect=this.width/this.height;camera.updateProjectionMatrix();if(!this.renderer&&(!this.ctx||now-this.last<30))return;this.last=now;const started=performance.now();if(this.renderer){this.renderer.render(scene,camera);}else{scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.cpuDraw(scene,camera);}const duration=performance.now()-started;if(this.lastDrawAt){const fps=1000/Math.max(1,now-this.lastDrawAt);this.drawFps=this.drawFps?this.drawFps*.86+fps*.14:fps;}this.lastDrawAt=now;this.drawMs=this.drawMs?this.drawMs*.86+duration*.14:duration;this.host.dataset.renderFps=this.drawFps.toFixed(1);this.host.dataset.renderMs=this.drawMs.toFixed(1);}
 cpuDraw(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;ctx.clearRect(0,0,W,H);if(scene.userData.sky)paintSky(ctx,W,H,camera,scene.userData.sky);
  const polys=[],light=scene.userData.sunDirection||new T.Vector3(-.6,1.0,.75).normalize(),eye=camera.getWorldPosition(new T.Vector3()),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),n=new T.Vector3(),cent=new T.Vector3(),view=new T.Vector3();
  const pa=new T.Vector3(),pb=new T.Vector3(),pc=new T.Vector3(),color=new T.Color(),smoothN=new T.Vector3(),tmpN=new T.Vector3(),halfVec=new T.Vector3(),normalMatrix=new T.Matrix3();const day=scene.userData.sky?.day??1; const viewMatrix=camera.matrixWorldInverse,projection=camera.projectionMatrix,near=-camera.near,far=-camera.far;const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(projection,viewMatrix));let budget=this.quality==='low'?18000:32000,scanned=0,maxScanned=this.quality==='low'?80000:150000;
  scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position||budget<1||scanned>=maxScanned)return;if(!frustum.intersectsObject(o))return;const g=o.geometry,p=g.attributes.position,ind=g.index,mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||!mat.visible)return;const count=ind?ind.count:p.count,uv=g.attributes.uv,vc=g.attributes.color,norm=g.attributes.normal;normalMatrix.getNormalMatrix(o.matrixWorld);let mapPixels=null,pattern=null;if(mat.map?.image&&uv){try{mapPixels=this.mapCache.get(mat.map);if(!mapPixels||mapPixels.version!==mat.map.version){const img=mat.map.image;let ci=document.createElement('canvas');ci.width=Math.min(512,img.width);ci.height=Math.min(512,img.height);let cc=ci.getContext('2d',{willReadFrequently:true});if(img.data&&img.width===ci.width&&img.height===ci.height){mapPixels={data:img.data,width:img.width,height:img.height};if(cc?.putImageData&&typeof ImageData!=='undefined')cc.putImageData(new ImageData(new Uint8ClampedArray(img.data),img.width,img.height),0,0);}else{cc.drawImage(img,0,0,ci.width,ci.height);mapPixels=cc.getImageData(0,0,ci.width,ci.height);}if(mat.userData.cpuPattern&&ctx.createPattern&&typeof DOMMatrix!=='undefined')mapPixels.pattern=ctx.createPattern(ci,'repeat');mapPixels.version=mat.map.version;this.mapCache.set(mat.map,mapPixels);}}catch{mapPixels=null;}pattern=mapPixels?.pattern||null;}
   for(let i=0;i+2<count&&budget>0&&scanned<maxScanned;i+=3,scanned++){a.fromBufferAttribute(p,ind?ind.getX(i):i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,ind?ind.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,ind?ind.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
    ab.subVectors(b,a);ac.subVectors(c,a);n.crossVectors(ab,ac).normalize();cent.copy(a).add(b).add(c).multiplyScalar(1/3);view.subVectors(eye,cent);
    if(mat.side!==T.DoubleSide&&n.dot(view)<=0)continue;
    // Clip the polygon in camera space before perspective division. A vertex behind
    // the camera used to project onto the opposite side and paint terrain across the sky.
    pa.copy(a).applyMatrix4(viewMatrix);pb.copy(b).applyMatrix4(viewMatrix);pc.copy(c).applyMatrix4(viewMatrix);
    let points=[pa,pb,pc],clipped=false;if(points.every(v=>v.z>near)||points.every(v=>v.z<far))continue;
    if(points.some(v=>v.z>near)){points=clipCameraPolygon(points,near,true);clipped=true;}
    if(points.some(v=>v.z<far)){points=clipCameraPolygon(points,far,false);clipped=true;}
    if(points.length<3)continue;
    const projected=points.map(v=>v.clone().applyMatrix4(projection));if(projected.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)))continue;
    if(projected.every(v=>v.x<-1)||projected.every(v=>v.x>1)||projected.every(v=>v.y<-1)||projected.every(v=>v.y>1))continue;
    const ia=ind?ind.getX(i):i,ib=ind?ind.getX(i+1):i+1,ic=ind?ind.getX(i+2):i+2;
    if(norm&&!mat.flatShading){smoothN.fromBufferAttribute(norm,ia).add(tmpN.fromBufferAttribute(norm,ib)).add(tmpN.fromBufferAttribute(norm,ic)).applyNormalMatrix(normalMatrix);if(smoothN.lengthSq()>.1)n.copy(smoothN);}
    if(mat.side===T.DoubleSide&&n.dot(view)<0)n.negate();
    let d=mat.isMeshBasicMaterial?1:(.095+.29*day)+(.10+.515*day)*Math.max(0,n.dot(light));
    if(mat.userData.receiverTerrain&&scene.userData.groundOccluders&&!ctx.createRadialGradient)d*=analyticShadow(scene.userData.groundOccluders,cent.x,cent.z,light,day);
    color.copy(mat.color||new T.Color(0x9faeb3));
    if(vc&&mat.vertexColors){color.multiply(new T.Color((vc.getX(ia)+vc.getX(ib)+vc.getX(ic))/3,(vc.getY(ia)+vc.getY(ib)+vc.getY(ic))/3,(vc.getZ(ia)+vc.getZ(ib)+vc.getZ(ic))/3));}
    const z=-points.reduce((sum,v)=>sum+v.z,0)/points.length,pts=projected.flatMap(v=>[(v.x+1)*W/2,(1-v.y)*H/2]);
    const area=points.length===3?Math.abs((pts[2]-pts[0])*(pts[5]-pts[1])-(pts[4]-pts[0])*(pts[3]-pts[1]))*.5:0;let texTransform=null;if(pattern&&!clipped&&points.length===3&&(mat.userData.cpuDisplay||area>80)){const scale=mapPixels.width,t=mapPixels.height,uvs=[ia,ib,ic].flatMap(k=>[uv.getX(k)*scale,(1-uv.getY(k))*t]);texTransform=triangleTextureTransform(uvs,pts);}
    if(mapPixels&&!texTransform){const U=(uv.getX(ia)+uv.getX(ib)+uv.getX(ic))/3,V=(uv.getY(ia)+uv.getY(ib)+uv.getY(ic))/3,f=(v)=>((v%1)+1)%1,xx=Math.min(mapPixels.width-1,Math.floor(f(U)*mapPixels.width)),yy=Math.min(mapPixels.height-1,Math.floor(f(1-V)*mapPixels.height)),k=4*(yy*mapPixels.width+xx);color.multiply(new T.Color().setRGB(mapPixels.data[k]/255,mapPixels.data[k+1]/255,mapPixels.data[k+2]/255,T.SRGBColorSpace));}
    color.multiplyScalar(d);
    if(!mat.isMeshBasicMaterial&&!mat.userData.receiverTerrain&&mat.roughness!=null&&day>0){halfVec.copy(view).normalize().add(light).normalize();const rough=Math.max(.07,mat.roughness),glint=Math.pow(Math.max(0,n.dot(halfVec)),Math.min(110,2/(rough*rough)))*(.035+.23*(mat.metalness||0))*day;color.r+=glint;color.g+=glint*.91;color.b+=glint*.75;}
    if(mat.emissive){const q=.18*(mat.emissiveIntensity||0);color.r+=mat.emissive.r*q;color.g+=mat.emissive.g*q;color.b+=mat.emissive.b*q;}
    const fog=scene.fog?.isFogExp2&&mat.fog!==false?1-Math.exp(-Math.pow(z*scene.fog.density,2)):0;
    if(fog)color.lerp(scene.fog.color,fog);const css='#'+color.getHexString(T.SRGBColorSpace);
    budget--;polys.push({z,layer:mat.userData.receiverTerrain||mat.userData.terrainBackground?0:mat.userData.cpuScreen?2:1,pts,css,alpha:mat.transparent?(mat.opacity??1):1,pattern:texTransform?pattern:null,texTransform,textureOpacity:mat.userData.cpuDisplay?1:Math.max(.12,(mat.userData.receiverTerrain?.84:.65)-fog*.53),textureBlend:mat.userData.cpuDisplay?'source-over':(mat.userData.receiverTerrain||mat.userData.cpuMultiply?'multiply':'source-over'),fog});
   }
  });
  this.host.dataset.visibleTriangles=String(polys.length);this.host.dataset.scannedTriangles=String(scanned);polys.sort((x,y)=>x.layer-y.layer||y.z-x.z);
  ctx.lineJoin='round';ctx.lineWidth=.48;let shadows=false;for(const p of polys){if(!shadows&&p.layer>0){shadows=true;paintContactShadows(ctx,W,H,camera,scene.userData.groundOccluders,light,day);}const x=p.pts;ctx.globalAlpha=p.alpha;ctx.fillStyle=p.css;ctx.strokeStyle=p.css;ctx.beginPath();ctx.moveTo(x[0],x[1]);for(let i=2;i<x.length;i+=2)ctx.lineTo(x[i],x[i+1]);ctx.closePath();ctx.fill();if(p.pattern&&p.texTransform){try{p.pattern.setTransform(new DOMMatrix(p.texTransform));ctx.globalAlpha=p.textureOpacity;ctx.globalCompositeOperation=p.textureBlend;ctx.fillStyle=p.pattern;ctx.fill();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=p.alpha;}catch{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=p.alpha;}}else if(p.layer===0){ctx.stroke();}}ctx.globalAlpha=1;
 }
 destroy(){if(this.disposed)return;this.disposed=true;this.observer?.disconnect();this.renderer?.dispose();this.renderer?.forceContextLoss();this.host.replaceChildren();delete this.host.dataset.renderer;}
}
export function paintContactShadows(ctx,w,h,camera,occluders,sun,day){
 if(!occluders?.length||sun.y<=.05||day<.01||!ctx.createRadialGradient||!ctx.transform)return;
 const pos=camera.getWorldPosition(new T.Vector3()),dir=camera.getWorldDirection(new T.Vector3()),proj=(x,z)=>{let p=new T.Vector3(x,terrainHeight(x,z)+.025,z);if(p.clone().sub(pos).dot(dir)<.25)return null;p.project(camera);return [(p.x+1)*w/2,(1-p.y)*h/2];};
 for(const o of occluders){let x=o.x-sun.x*o.height/Math.max(.3,sun.y),z=o.z-sun.z*o.height/Math.max(.3,sun.y),a=proj(x,z),b=proj(x+o.rx,z),c=proj(x,z+o.rz);if(!a||!b||!c)continue;
 const m=[b[0]-a[0],b[1]-a[1],c[0]-a[0],c[1]-a[1],a[0],a[1]];if(!m.every(Number.isFinite)||Math.max(Math.abs(m[0]),Math.abs(m[1]),Math.abs(m[2]),Math.abs(m[3]))>w*2)continue;
 ctx.save();ctx.transform(...m);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(25,23,20,'+(Math.min(.69,o.opacity*.61)*day)+')');g.addColorStop(.55,'rgba(32,26,20,'+(o.opacity*.30*day)+')');g.addColorStop(1,'rgba(32,26,20,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}
export function paintSky(ctx,w,h,camera,sky){
 if(!ctx?.createLinearGradient)return;const dir=camera.getWorldDirection(new T.Vector3()),pitch=Math.asin(Math.max(-1,Math.min(1,dir.y))),tan=Math.tan(camera.fov*Math.PI/360);
 const horizon=h*.5+Math.tan(pitch)/tan*h*.5,span=h*.9,lo=Math.min(h*2,Math.max(-h,horizon-span)),hi=Math.max(lo+1,Math.min(h*3,horizon+span*.2));
 if(horizon<0)ctx.fillStyle='#'+sky.ground.getHexString(T.SRGBColorSpace);
 else if(horizon>h*2)ctx.fillStyle='#'+sky.zenith.getHexString(T.SRGBColorSpace);
 else{const gradient=ctx.createLinearGradient(0,lo,0,hi);gradient.addColorStop(0,'#'+sky.zenith.getHexString(T.SRGBColorSpace));gradient.addColorStop(Math.max(0,Math.min(.99,(horizon-lo)/(hi-lo))),'#'+sky.horizon.getHexString(T.SRGBColorSpace));gradient.addColorStop(1,'#'+sky.ground.getHexString(T.SRGBColorSpace));ctx.fillStyle=gradient;}
 ctx.fillRect(0,0,w,h);
 if(sky.day>.01&&sky.direction.dot(dir)>.01&&ctx.createRadialGradient){const v=camera.getWorldPosition(new T.Vector3()).addScaledVector(sky.direction,1000).project(camera),x=(v.x+1)*w/2,y=(1-v.y)*h/2,r=Math.max(2,h*.0047/tan),halo=r*13;
 if(Number.isFinite(x)&&Number.isFinite(y)&&x>-halo&&x<w+halo&&y>-halo&&y<h+halo){const g=ctx.createRadialGradient(x,y,r,x,y,halo);g.addColorStop(0,'rgba(255,236,193,'+(.25*sky.day)+')');g.addColorStop(1,'rgba(255,216,161,0)');ctx.fillStyle=g;ctx.fillRect(x-halo,y-halo,halo*2,halo*2);if(ctx.arc){ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle='rgba(255,244,218,'+sky.day+')';ctx.fill();}}}
}
export function triangleTextureTransform(uv,xy){
 const [u0,v0,u1,v1,u2,v2]=uv,[x0,y0,x1,y1,x2,y2]=xy,du1=u1-u0,dv1=v1-v0,du2=u2-u0,dv2=v2-v0,det=du1*dv2-du2*dv1;if(Math.abs(det)<1e-7)return null;
 const a=((x1-x0)*dv2-(x2-x0)*dv1)/det,c=((x2-x0)*du1-(x1-x0)*du2)/det,b=((y1-y0)*dv2-(y2-y0)*dv1)/det,d=((y2-y0)*du1-(y1-y0)*du2)/det;
 const out=[a,b,c,d,x0-a*u0-c*v0,y0-b*u0-d*v0];return out.every(Number.isFinite)?out:null;
}
export function clipCameraPolygon(vertices,plane,keepLess){
 const out=[];let a=vertices.at(-1),insideA=keepLess?a.z<=plane:a.z>=plane;
 for(const b of vertices){const insideB=keepLess?b.z<=plane:b.z>=plane;
  if(insideA!==insideB){const t=(plane-a.z)/(b.z-a.z);out.push(a.clone().lerp(b,t));}
  if(insideB)out.push(b);a=b;insideA=insideB;
 }return out;
}
export function lightScene(scene){scene.add(new T.HemisphereLight(0xc6d7ed,0x514034,1.5));const s=new T.DirectionalLight(0xffe5c2,3.0);s.position.set(-6,9,5);scene.add(s);const rim=new T.DirectionalLight(0x6e9bba,1.3);rim.position.set(3,1,-8);scene.add(rim);}
export function clearScene(scene){disposeTree(scene);scene.clear();}
export async function earthTexture(){const {default:url}=await import('../assets/cinematics/earth.mjs');return new Promise((resolve,reject)=>new T.TextureLoader().load(url,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;resolve(t);},undefined,reject));}
export async function globeURL(){return (await import('../assets/cinematics/globe.mjs')).default;}

