// Original procedural, non-musical diegetic sound. Thin atmosphere sounds
// are muffled via fictional suit/cabin acoustics; no exterior vacuum audio.
import {SurfaceAudio as Base,noiseBuffer} from './surface-audio-v09.mjs';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export {noiseBuffer};
export class SurfaceAudio extends Base{
 activate(){super.activate();if(!this.ctx||!this.master||this.windGain)return;try{const c=this.ctx,n=c.createBufferSource();n.buffer=this.noise;n.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=170;f.Q.value=.7;const gain=c.createGain();gain.gain.value=0;n.connect(f).connect(gain).connect(this.master);n.start();this.wind=n;this.windFilter=f;this.windGain=gain;}catch{}}
 update(dt,opts={}){super.update(dt,opts);if(!this.ctx||this.ctx.state!=='running'||!this.windGain||this.dead)return;
  const wx=opts.weather,t=this.ctx.currentTime,wind=clamp((wx?.gustMps||0)/14),density=clamp((wx?.densityKgM3||0)/.02);
  const exterior=!opts.inside&&!opts.driving&&!opts.flying&&!opts.paused;
  this.windGain.gain.setTargetAtTime(exterior?density*(.012+.07*wind)*(.62+.38*(wx?.dust||0)):0,t,.16);
  this.windFilter.frequency.setTargetAtTime(110+wind*230,t,.15);
 }
 impact(severity=1){if(this.dead||!this.ctx||this.ctx.state!=='running'||!this.master)return;const c=this.ctx,t=c.currentTime,n=c.createBufferSource();n.buffer=this.noise;
  const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(370,t);f.frequency.exponentialRampToValueAtTime(48,t+.3);
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.12+.45*clamp(severity),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.38);
  n.connect(f).connect(g).connect(this.master);n.start(t,0,.42);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
 }
 destroy(){try{this.wind?.stop();}catch{}super.destroy();}
}
