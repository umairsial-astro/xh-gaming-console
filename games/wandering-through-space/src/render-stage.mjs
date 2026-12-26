import * as T from '../vendor/three/three.module.min.js';
import {disposeTree} from './models.mjs';
// Lightweight stage renderer. Intentionally uses independent canvas for CPU fallback.
export class RenderStage {
 constructor(host,quality='balanced'){
  this.host=host;this.quality=quality;this.canvas=document.createElement('canvas');this.canvas.className='scene-canvas';this.renderer=null;this.ctx=null;this.mode='software';this.width=0;this.height=0;this.disposed=false;this.last=0;this.mapCache=new WeakMap();
  try{const context=this.canvas.getContext('webgl2',{alpha:true,antialias:quality!=='low',powerPreference:quality==='low'?'low-power':'high-performance'});if(context){this.renderer=new T.WebGLRenderer({canvas:this.canvas,context,alpha:true,antialias:true});this.renderer.setClearColor(0x000000,0);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.18;this.mode='webgl2';}}catch(e){this.renderer?.dispose();this.renderer=null;}
  if(!this.renderer){this.canvas=document.createElement('canvas');this.canvas.className='scene-canvas';this.ctx=this.canvas.getContext('2d',{alpha:true});}
  host.replaceChildren(this.canvas);host.dataset.renderer=this.mode;this.resize();this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
 }
 resize(){if(this.disposed)return;const r=this.host.getBoundingClientRect(),w=Math.max(1,Math.floor(r.width)),h=Math.max(1,Math.floor(r.height));if(w===this.width&&h===this.height)return;this.width=w;this.height=h;const p=this.quality==='low'?.8:this.quality==='high'?Math.min(1.75,devicePixelRatio||1):Math.min(1.2,devicePixelRatio||1);if(this.renderer){this.renderer.setPixelRatio(p);this.renderer.setSize(w,h,false);}else{let scale=Math.min(1,1080/w,850/h);this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale);}}
 draw(scene,camera,now=performance.now()){if(this.disposed)return;this.resize();camera.aspect=this.width/this.height;camera.updateProjectionMatrix();if(this.renderer){this.renderer.render(scene,camera);return;}if(!this.ctx||now-this.last<30)return;this.last=now;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);this.cpuDraw(scene,camera);}
 cpuDraw(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;ctx.clearRect(0,0,W,H);
  const polys=[],light=new T.Vector3(-.6,1.0,.75).normalize(),eye=camera.getWorldPosition(new T.Vector3()),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ab=new T.Vector3(),ac=new T.Vector3(),n=new T.Vector3(),cent=new T.Vector3(),view=new T.Vector3();
  const pa=new T.Vector3(),pb=new T.Vector3(),pc=new T.Vector3(),color=new T.Color(); const viewMatrix=camera.matrixWorldInverse,projection=camera.projectionMatrix,near=-camera.near,far=-camera.far;const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(projection,viewMatrix));let budget=this.quality==='low'?12000:22000;
  scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes.position||budget<1)return;if(!frustum.intersectsObject(o))return;const g=o.geometry,p=g.attributes.position,ind=g.index,mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||!mat.visible)return;const count=ind?ind.count:p.count,uv=g.attributes.uv,vc=g.attributes.color;let mapPixels=null;if(mat.map?.image&&uv){try{mapPixels=this.mapCache.get(mat.map);if(!mapPixels){let ci=document.createElement('canvas');ci.width=Math.min(512,mat.map.image.width);ci.height=Math.min(256,mat.map.image.height);let cc=ci.getContext('2d',{willReadFrequently:true});cc.drawImage(mat.map.image,0,0,ci.width,ci.height);mapPixels=cc.getImageData(0,0,ci.width,ci.height);this.mapCache.set(mat.map,mapPixels);}}catch{mapPixels=null;}}
   for(let i=0;i+2<count&&budget>0;i+=3,budget--){a.fromBufferAttribute(p,ind?ind.getX(i):i).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,ind?ind.getX(i+1):i+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,ind?ind.getX(i+2):i+2).applyMatrix4(o.matrixWorld);
    ab.subVectors(b,a);ac.subVectors(c,a);n.crossVectors(ab,ac).normalize();cent.copy(a).add(b).add(c).multiplyScalar(1/3);view.subVectors(eye,cent);
    if(mat.side!==T.DoubleSide&&n.dot(view)<=0)continue;
    // Clip the polygon in camera space before perspective division. A vertex behind
    // the camera used to project onto the opposite side and paint terrain across the sky.
    pa.copy(a).applyMatrix4(viewMatrix);pb.copy(b).applyMatrix4(viewMatrix);pc.copy(c).applyMatrix4(viewMatrix);
    let points=[pa,pb,pc];if(points.every(v=>v.z>near)||points.every(v=>v.z<far))continue;
    if(points.some(v=>v.z>near))points=clipCameraPolygon(points,near,true);
    if(points.some(v=>v.z<far))points=clipCameraPolygon(points,far,false);
    if(points.length<3)continue;
    const projected=points.map(v=>v.clone().applyMatrix4(projection));if(projected.some(v=>!Number.isFinite(v.x)||!Number.isFinite(v.y)))continue;
    if(projected.every(v=>v.x<-1)||projected.every(v=>v.x>1)||projected.every(v=>v.y<-1)||projected.every(v=>v.y>1))continue;
    let d=mat.isMeshBasicMaterial?1:.26+.72*Math.max(0,n.dot(light));color.copy(mat.color||new T.Color(0x9faeb3));const ia=ind?ind.getX(i):i,ib=ind?ind.getX(i+1):i+1,ic=ind?ind.getX(i+2):i+2;if(mapPixels){const U=(uv.getX(ia)+uv.getX(ib)+uv.getX(ic))/3,V=(uv.getY(ia)+uv.getY(ib)+uv.getY(ic))/3,xx=Math.max(0,Math.min(mapPixels.width-1,Math.floor(U*mapPixels.width))),yy=Math.max(0,Math.min(mapPixels.height-1,Math.floor((1-V)*mapPixels.height))),k=4*(yy*mapPixels.width+xx);color.multiply(new T.Color().setRGB(mapPixels.data[k]/255,mapPixels.data[k+1]/255,mapPixels.data[k+2]/255,T.SRGBColorSpace));}else if(vc&&mat.vertexColors){color.multiply(new T.Color((vc.getX(ia)+vc.getX(ib)+vc.getX(ic))/3,(vc.getY(ia)+vc.getY(ib)+vc.getY(ic))/3,(vc.getZ(ia)+vc.getZ(ib)+vc.getZ(ic))/3));}color.multiplyScalar(d);if(mat.emissive){const q=.18*(mat.emissiveIntensity||0);color.r+=mat.emissive.r*q;color.g+=mat.emissive.g*q;color.b+=mat.emissive.b*q;}const css='#'+color.getHexString(T.SRGBColorSpace);polys.push({z: -points.reduce((sum,v)=>sum+v.z,0)/points.length,pts:projected.flatMap(v=>[(v.x+1)*W/2,(1-v.y)*H/2]),css,alpha:mat.transparent?(mat.opacity??1):1});
   }
  });
  polys.sort((x,y)=>y.z-x.z);
  ctx.lineJoin='round';ctx.lineWidth=.55;for(const p of polys){const x=p.pts;ctx.globalAlpha=p.alpha;ctx.fillStyle=p.css;ctx.strokeStyle=p.css;ctx.beginPath();ctx.moveTo(x[0],x[1]);for(let i=2;i<x.length;i+=2)ctx.lineTo(x[i],x[i+1]);ctx.closePath();ctx.fill();ctx.stroke();}ctx.globalAlpha=1;
 }
 destroy(){if(this.disposed)return;this.disposed=true;this.observer?.disconnect();this.renderer?.dispose();this.renderer?.forceContextLoss();this.host.replaceChildren();delete this.host.dataset.renderer;}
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

