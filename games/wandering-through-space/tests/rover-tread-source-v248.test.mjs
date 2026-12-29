import test from 'node:test';import assert from 'node:assert/strict';import * as T from '../vendor/three/three.module.min.js';
import {loadLezalitRover,ROVER_SOURCE} from '../src/lezalit-rover-v099.mjs';import {TREAD_WIDTH,TREAD_HEIGHT,TREAD_ALPHA} from '../src/rover-tread-mask-v248.mjs';
test('the road mark alpha shape derives from actual original Lezalit tire radial mesh',async()=>{
 const root=await loadLezalitRover({software:false}),wheel=root.userData.lezalit.wheelMeshes.find(w=>w.name==='wheel-rear-right');assert.equal(root.userData.lezalit.dimensions.creator,'Lezalit');assert.equal(root.userData.lezalit.dimensions.license,'CC BY 4.0');
 const mesh=new T.Mesh(wheel.geometry,wheel.material);mesh.updateMatrixWorld(true);const W=64,H=512,r=new Float64Array(W*H);let min=Infinity,max=-Infinity;
 for(let j=0;j<H;j++){const a=2*Math.PI*(j+.5)/H,y=Math.cos(a),z=Math.sin(a);for(let i=0;i<W;i++){const x=-.15+.3*(i+.5)/W;const ray=new T.Raycaster(new T.Vector3(x,y*.55,z*.55),new T.Vector3(0,-y,-z),0,.55),hit=ray.intersectObject(mesh)[0];assert(hit);const d=Math.fround(.55-hit.distance);min=Math.min(min,d);max=Math.max(max,d);r[j*W+i]=Math.round(d*1e6);}}
 assert(min>.35&&min<.37&&max>.40&&max<.41);
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};const generated=new Uint8Array(TREAD_WIDTH*TREAD_HEIGHT);
 for(let j=0;j<TREAD_HEIGHT;j++)for(let i=0;i<TREAD_WIDTH;i++){let sum=0;for(let y=0;y<2;y++)for(let x=0;x<2;x++)sum+=r[(j*2+y)*W+i*2+x];const radius=sum/4/1e6,pressure=smooth((radius-.379)/.024),edge=smooth(Math.min(i+.5,TREAD_WIDTH-i-.5)/TREAD_WIDTH/.11);generated[j*TREAD_WIDTH+i]=Math.round((.045+.37*pressure)*edge*255);}
 assert.deepEqual(generated,Uint8Array.from(atob(TREAD_ALPHA),c=>c.charCodeAt(0)));console.log({sourceRays:W*H,min,max,sourceGameTrackWidth:ROVER_SOURCE.trackHalfWidthM*2,sourcePatternBytes:generated.length});
});
