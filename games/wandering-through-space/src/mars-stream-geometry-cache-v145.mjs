// Bounded detached source geometry only: no textures or active scene meshes.
// Clear on canonical ground-frame revision. Byte count is actual typed-array
// storage (attribute/index buffers), not a JavaScript object-overhead estimate.
function geometryBytes(g){let bytes=g.index?.array?.byteLength||0;const seen=new Set();for(const a of Object.values(g.attributes||{})){const b=a.array;if(b&&!seen.has(b)){seen.add(b);bytes+=b.byteLength;}}return bytes;}
export class MarsGeometryCache{
 constructor(limit=32,limitBytes=1024*1024){this.limit=limit;this.limitBytes=limitBytes;this.entries=new Map();this.bytes=0;this.hits=0;this.misses=0;this.evictions=0;}
 key(v){return [v.ix,v.iz,v.size,v.res,v.mapped||'local'].join(':');}
 take(v){const k=this.key(v),entry=this.entries.get(k);if(entry){this.entries.delete(k);this.bytes-=entry.bytes;this.hits++;return entry.g;}this.misses++;return null;}
 put(v,g){const k=this.key(v),bytes=geometryBytes(g);if(this.entries.has(k)){const old=this.entries.get(k);if(old.g!==g)old.g.dispose();this.bytes-=old.bytes;this.entries.delete(k);}if(bytes>this.limitBytes){g.dispose();this.evictions++;return;}this.entries.set(k,{g,bytes});this.bytes+=bytes;while(this.entries.size>this.limit||this.bytes>this.limitBytes){const [old,q]=this.entries.entries().next().value;this.entries.delete(old);this.bytes-=q.bytes;q.g.dispose();this.evictions++;}}
 clear(){for(const q of this.entries.values())q.g.dispose();this.entries.clear();this.bytes=0;}
 stats(){return {detached:this.entries.size,bytes:this.bytes,hits:this.hits,misses:this.misses,evictions:this.evictions,limit:this.limit,limitBytes:this.limitBytes};}
}
