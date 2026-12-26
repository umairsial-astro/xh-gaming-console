// Original Astra OGG effects only. External vacuum shots are silent.
const files={cabin:'cabin-ventilation',suit:'suit-breath-calm','external-atmosphere':'mars-wind',impact:'dust-hull-contact',control:'control-toggle'};
const gains={cabin:.12,suit:.25,'external-atmosphere':.13,impact:.16,control:.12};
export class CinematicSound{
 constructor(ctx,settings={}){this.ctx=ctx;this.enabled=!!ctx&&settings.sound!==false&&(settings.masterVolume??65)>0;this.buffers=new Map;this.pending=new Map;this.voices=new Set;this.cued=new Set;this.epoch=0;this.route=null;this.dead=false;if(this.enabled){this.master=ctx.createGain();this.master.gain.value=(settings.masterVolume??65)/100;this.master.connect(ctx.destination);}}
 async fetch(name){if(this.buffers.has(name))return this.buffers.get(name);if(!this.pending.has(name)){this.pending.set(name,globalThis.fetch(new URL('../assets/audio/loops/'+files[name]+'.ogg',import.meta.url)).then(r=>{if(!r.ok)throw Error('Audio source unavailable');return r.arrayBuffer()}).then(a=>this.ctx.decodeAudioData(a)).then(b=>{if(!this.dead)this.buffers.set(name,b);return b}).catch(()=>null).finally(()=>this.pending.delete(name)));}return this.pending.get(name);}
 stop(voice){if(!voice)return;this.voices.delete(voice);try{const t=this.ctx.currentTime;voice.gain.gain.cancelScheduledValues(t);voice.gain.gain.setTargetAtTime(0,t,.035);voice.source.stop(t+.12);}catch{}}
 async start(name,loop,epoch){const b=await this.fetch(name);if(!b||this.dead||this.epoch!==epoch||this.ctx.state!=='running')return null;const n=this.ctx.createBufferSource(),g=this.ctx.createGain(),t=this.ctx.currentTime;n.buffer=b;n.loop=loop;g.gain.value=0;g.gain.setTargetAtTime(gains[name],t,.08);n.connect(g).connect(this.master);n.start(t);const voice={source:n,gain:g};this.voices.add(voice);n.onended=()=>{try{n.disconnect();g.disconnect();}catch{}this.voices.delete(voice);};return voice;}
 update(route,index,u){if(!this.enabled||this.dead||this.ctx.state!=='running')return;if(route!==this.route){this.route=route;const epoch=++this.epoch;for(const v of this.voices)this.stop(v);if(files[route])this.start(route,true,epoch);}
 if(route==='cabin'&&index===1&&u>.14&&!this.cued.has('control')){this.cued.add('control');this.start('control',false,this.epoch);}
 if(route==='cabin'&&index===2&&u>.603&&!this.cued.has('impact')){this.cued.add('impact');this.start('impact',false,this.epoch);}
 }
 pause(){this.route=null;++this.epoch;for(const v of this.voices)this.stop(v);}
 destroy(){this.dead=true;this.pause();try{this.master?.disconnect();}catch{}}
}
