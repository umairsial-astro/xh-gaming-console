import {withCabinExposure} from './cabin-exposure-v144.mjs';
import {RenderStage as Base,clearScene} from './render-stage-v051.mjs';
import {paintMarsSky as paintSky} from './mars-sky-raster-v135.mjs';
import {SoftwareRaster} from './software-raster-source-occlusion-v149.mjs';
export {clearScene};
// When no hardware WebGL is available, adapt the CPU pixel budget to the
// actual frame time, preserving full geometry/materials and the GPU path.
// Existing compatibility raster resolution bounds are unchanged. Prior 105ms
// downshift threshold accepted ~9.5 rendered frames/sec. Early adaptation is
// explicit in Options; source geometry, PBR maps and simulation are untouched.
export function compatibilityBudget(width,quality,drawMs){const min=quality==='high'?600:quality==='low'?360:480,max=quality==='high'?1000:quality==='low'?560:760;if(drawMs>55)return Math.max(min,Math.round(width*.88));if(drawMs<27)return Math.min(max,width+24);return width;}
export class RenderStage extends Base{
 resize(){
  super.resize();if(this.renderer||!this.ctx)return;
  const high=this.quality==='high',low=this.quality==='low',maxW=high?1000:low?560:760,minW=high?600:low?360:480;
  this.cpuWidth??=maxW;const wBudget=Math.min(maxW,Math.max(minW,this.cpuWidth));
  const scale=Math.min(1,wBudget/this.width,(high?620:low?460:530)/this.height);
  const w=Math.max(1,Math.round(this.width*scale)),h=Math.max(1,Math.round(this.height*scale));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}
  this.host.dataset.cpuResolution=w+'x'+h;
 }
 draw(scene,camera,now=performance.now()){
  // No terrain view update or adaptive decision for a frame that the existing
  // software throttle would not draw. Resize still runs in base so CSS/touch
  // layout remains exact; camera orientation is sampled on the next real draw.
  if(!this.renderer&&(!this.ctx||now-this.last<30)){return super.draw(scene,camera,now);}
  scene?.userData?.terrainViewUpdate?.(camera);
  const shadows=this.renderer?.shadowMap,moon=!!scene?.userData?.moonDirectionalShadows,previous=shadows?.enabled,previousAuto=shadows?.autoUpdate;if(shadows&&moon){shadows.enabled=true;shadows.autoUpdate=true;}try{if(this.renderer)withCabinExposure(scene,camera,()=>super.draw(scene,camera,now));else super.draw(scene,camera,now);}finally{if(shadows&&moon){shadows.enabled=previous;shadows.autoUpdate=previousAuto;}}if(this.renderer||!this.ctx||typeof this.ctx.getImageData!=='function'||this.drawMs<=0)return;
  this.lastAdapt??=now;if(now-this.lastAdapt<750)return;this.lastAdapt=now;
  this.cpuWidth=compatibilityBudget(this.cpuWidth,this.quality,this.drawMs);
 }
 cpuDraw(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;
  if(!ctx?.getImageData||!ctx?.putImageData){super.cpuDraw(scene,camera);return;}
  let image;
  try{
   if(!this.skyCanvas){this.skyCanvas=document.createElement('canvas');this.skyCtx=this.skyCanvas.getContext('2d',{alpha:true,willReadFrequently:true});}
   if(!this.skyCtx?.getImageData||!ctx.createImageData)throw Error('no reusable image surface');
   if(this.skyCanvas.width!==W||this.skyCanvas.height!==H||!this.cpuImage){this.skyCanvas.width=W;this.skyCanvas.height=H;this.cpuImage=ctx.createImageData(W,H);this.skyKey=null;}
   const sky=scene.userData.sky,e=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
   // Existing exact sky painter reused. Translation cancels in its distant-sun
   // direction projection; include orientation and every visible color/day value.
   const key=sky?[W,H,e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10],p[0],p[5],sky.day,sky.zenith?.r,sky.zenith?.g,sky.zenith?.b,sky.horizon?.r,sky.horizon?.g,sky.horizon?.b,sky.ground?.r,sky.ground?.g,sky.ground?.b,sky.direction?.x,sky.direction?.y,sky.direction?.z,sky.marsOptics?.pressureVisual,sky.marsOptics?.twilight,sky.vacuum].join(','):'transparent:'+W+'x'+H;
   if(key!==this.skyKey){this.skyCtx.clearRect(0,0,W,H);if(sky?.vacuum){this.skyCtx.fillStyle='#000';this.skyCtx.fillRect(0,0,W,H);}else if(sky)paintSky(this.skyCtx,W,H,camera,sky);this.skyPixels=this.skyCtx.getImageData(0,0,W,H).data;this.skyKey=key;}
   this.cpuImage.data.set(this.skyPixels);image=this.cpuImage;
  }catch{ctx.clearRect(0,0,W,H);if(scene.userData.sky?.vacuum){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);}else if(scene.userData.sky)paintSky(ctx,W,H,camera,scene.userData.sky);image=ctx.getImageData(0,0,W,H);}
  this.raster??=new SoftwareRaster();const stats=this.raster.draw(scene,camera,image,W,H);ctx.putImageData(image,0,0);
  this.host.dataset.visibleTriangles=String(stats.visible);this.host.dataset.scannedTriangles=String(stats.scanned);this.host.dataset.rasterFragments=String(stats.fragments);this.host.dataset.shadowedPixels=String(stats.shadowed);this.host.dataset.raster='depth-buffer / exact lazy shading / static mesh frustum / cached sky';
 }
}
