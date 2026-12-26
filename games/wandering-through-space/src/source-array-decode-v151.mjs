// Original base64 payload bytes, exact typed views. Avoid the iterable
// Array.from path allocating per-character transient JS values.
export function decodeSourceArray(s,Type){
 const fast=Uint8Array.fromBase64;
 if(typeof fast==='function')return new Type(fast.call(Uint8Array,s).buffer);
 const raw=atob(s),bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Type(bytes.buffer);
}
// Bounded parallel image decoding. No persistent cache of decoded source
// images or live textures: scene owners still dispose their private maps.
const imageTasks=[];let activeImages=0;const MAX_IMAGE_DECODES=8;
function pumpImages(){
 while(activeImages<MAX_IMAGE_DECODES&&imageTasks.length){
  const {task,resolve,reject}=imageTasks.shift();activeImages++;
  Promise.resolve().then(task).then(resolve,reject).finally(()=>{activeImages--;pumpImages();});
 }
}
export function queueSourceImage(task){return new Promise((resolve,reject)=>{imageTasks.push({task,resolve,reject});pumpImages();});}
