import {RenderStage as Base,paintSky} from './render-stage-v051.mjs';
import {SoftwareRaster} from './software-raster-material-v117.mjs';
export {clearScene} from './render-stage-v051.mjs';
// Keep the full WebGL path unchanged. On devices without a WebGL context use
// a depth-buffered perspective-correct software raster rather than sorted Canvas polygons.
export class RenderStage extends Base {
 // A guide loading/selection transition is a discrete redraw, not part of a
 // continuous simulation loop. Render exactly one CPU frame even when the
 // previous loading clear was <30ms ago. Use the genuine current timestamp.
 drawSelection(scene,camera,now=performance.now()){if(!this.renderer&&this.ctx&&now-this.last<30)this.last=now-31;super.draw(scene,camera,now);}
 resize(){super.resize();if(this.renderer||!this.ctx)return;const maxW=this.quality==='high'?1000:this.quality==='low'?560:760,scale=Math.min(1,maxW/this.width,620/this.height),w=Math.round(this.width*scale),h=Math.round(this.height*scale);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;}}
 cpuDraw(scene,camera){
  const ctx=this.ctx,W=this.canvas.width,H=this.canvas.height;
  if(!ctx?.getImageData||!ctx?.putImageData){super.cpuDraw(scene,camera);return;}
  ctx.clearRect(0,0,W,H);if(scene.userData.sky)paintSky(ctx,W,H,camera,scene.userData.sky);
  let image=ctx.getImageData(0,0,W,H);this.raster??=new SoftwareRaster();
  const stats=this.raster.draw(scene,camera,image,W,H);ctx.putImageData(image,0,0);
  this.host.dataset.visibleTriangles=String(stats.visible);this.host.dataset.scannedTriangles=String(stats.scanned);this.host.dataset.rasterFragments=String(stats.fragments);this.host.dataset.shadowedPixels=String(stats.shadowed);this.host.dataset.raster='depth-buffer / authored CPU materials / texture LOD';
 }
}
