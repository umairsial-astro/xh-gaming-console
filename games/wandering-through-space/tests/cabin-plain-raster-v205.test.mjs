import test from 'node:test';import assert from 'node:assert/strict';import {DepthBuffer} from '../src/software-raster-source-occlusion-v149.mjs';
// The unchanged generic method is the executable oracle; no parallel baseline
// file, production hook, or mutation of shared runtime prototypes is needed.
class CountingCabinBuffer extends DepthBuffer{visits=0;plainCabinTriangle(...args){this.visits++;return super.plainCabinTriangle(...args);}}
function rng(seed=395){return()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/2**32;}
const W=95,H=67,make=()=>new Uint8ClampedArray(W*H*4),r=rng();
const tex={width:4,height:4,data:Uint8ClampedArray.from({length:64},()=>r()*255),repeatS:true,repeatT:false,opaque:false};
const pick=(i)=>{const q=.1+r()*1.7,x=-120+r()*300,y=-80+r()*200;return[x,y,q,r()*q,r()*q,r()*q,r()*q,r()*q,i%7===0?r()*.2*q:0]};
function check(a,b){for(const k of ['pixels','depth','receivers','depthTileDirty','depthTileMin','depthTileRejects','nearFilterBudget','triangles','fragments'])assert.deepEqual(a[k],b[k],k);}
test('exact native raster coverage, depth, receiver, clips, alpha, texture, fog, and edge/dirty summary',()=>{const a=new DepthBuffer(W,H,make()),b=new CountingCabinBuffer(W,H,make());let eligible=0;for(let i=0;i<2100;i++){if(i%70===0){a.reset(make());b.reset(make());const track=i%140===0;a.depthTilesEnabled=b.depthTilesEnabled=track;const mask=Uint8Array.from({length:W*H},()=>r()>.7?255:0);a.marsHandoffMask=b.marsHandoffMask=mask;}
 const A=pick(i),B=pick(i),C=pick(i);if(i%29===0)A[2]=1e-320;if(i%31===0)A[2]=-1;if(i%37===0)A[2]=NaN;if(i%43===0)B[8]=Number.NaN;if(i%47===0)C[2]=1e101;const alpha=i%11===0?.7:1,depthWrite=i%13!==0,receiver=i%2===0,texture=i%17===0?tex:null,clip=i%19===0?1:i%23===0?0:null,fog=i%41===0?[NaN,100,50]:[119,125,137];
 if(a.depthTilesEnabled&&Math.abs((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]))>=64&&!texture&&clip===null&&alpha===1&&depthWrite&&[A,B,C].every(v=>v[8]===0)&&Number.isFinite(fog[0]+fog[1]+fog[2])&&Math.min(A[2],B[2],C[2])>Math.max(1e-100,Math.max(A[2],B[2],C[2])*.0001)&&Math.max(A[2],B[2],C[2])<1e100)eligible++;
 assert.equal(a.triangle(A,B,C,texture,fog,alpha,receiver,null,depthWrite,null,clip),(b.depthTilesEnabled?b.cabinTriangle:b.triangle).call(b,A,B,C,texture,fog,alpha,receiver,null,depthWrite,null,clip));check(a,b);if(i%11===0){const box=[3,19,8,24,.5];assert.equal(a.coveredByOpaqueDepth(...box),b.coveredByOpaqueDepth(...box));check(a,b);}
 }console.log('eligible strict branches:',eligible,'actual visits:',b.visits);assert(eligible>500);assert.equal(b.visits,eligible);});
