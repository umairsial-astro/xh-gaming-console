// Original synthesized, non-musical diegetic sound. No exterior-vacuum sound.
// Breath and footsteps are heard through the fictional suit's internal acoustics.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function noiseBuffer(seed,frames){const a=new Float32Array(frames);let n=seed>>>0;for(let i=0;i<frames;i++){n=(Math.imul(n,1664525)+1013904223)>>>0;a[i]=n/2147483648-1;}return a;}
export class SurfaceAudio{
 constructor(settings){this.settings=settings;this.ctx=null;this.master=null;this.breath=null;this.gait=0;this.lastTime=null;this.dead=false;this.enabled=settings.sound&&settings.masterVolume>0;this.events=0;this.cabinSound=false;}
 activate(){
  if(this.dead||!this.enabled)return;
  try{
   if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.ctx=new AC();let c=this.ctx;this.master=c.createGain();this.master.gain.value=this.settings.masterVolume/100*.34;this.master.connect(c.destination);
    const buffer=c.createBuffer(1,c.sampleRate*3,c.sampleRate);buffer.copyToChannel(noiseBuffer(8262,buffer.length),0);this.noise=buffer;
    const air=c.createBufferSource();air.buffer=buffer;air.loop=true;let bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=740;bp.Q.value=.65;let low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=1600;
    this.breath=c.createGain();this.breath.gain.value=.015;air.connect(bp).connect(low).connect(this.breath).connect(this.master);air.start();this.air=air;
    const roll=c.createBufferSource();roll.buffer=buffer;roll.loop=true;const rollFilter=c.createBiquadFilter();rollFilter.type='lowpass';rollFilter.frequency.value=105;const rollGain=c.createGain();rollGain.gain.value=0;roll.connect(rollFilter).connect(rollGain).connect(this.master);roll.start();this.roll=roll;this.rollGain=rollGain;this.rollFilter=rollFilter;
   }
   if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  }catch{this.enabled=false;this.destroy();}
 }
 step(strength=1){if(!this.ctx||this.ctx.state!=='running'||this.dead)return;const c=this.ctx,t=c.currentTime,n=c.createBufferSource();n.buffer=this.noise;const f=c.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(770+360*strength,t);f.frequency.exponentialRampToValueAtTime(230,t+.185);const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.25*strength,t+.017);g.gain.exponentialRampToValueAtTime(.0001,t+.22);n.connect(f).connect(g).connect(this.master);n.start(t,(this.events++*.227)%1.9,.25);n.onended=()=>{n.disconnect();f.disconnect();g.disconnect();};
  const thud=c.createOscillator(),tg=c.createGain();thud.type='sine';thud.frequency.setValueAtTime(87,t);thud.frequency.exponentialRampToValueAtTime(43,t+.11);tg.gain.setValueAtTime(.041*strength,t);tg.gain.exponentialRampToValueAtTime(.0001,t+.13);thud.connect(tg).connect(this.master);thud.start(t);thud.stop(t+.15);thud.onended=()=>{thud.disconnect();tg.disconnect();};
 }
 update(dt,{speed=0,sprint=false,grounded=true,paused=false,oxygen=100,driving=false,inside=false,flying=false}={}){
  if(!this.ctx||this.ctx.state!=='running'||this.dead)return;const c=this.ctx,t=c.currentTime;
  if(paused){this.breath.gain.setTargetAtTime(0,t,.04);this.rollGain?.gain.setTargetAtTime(0,t,.05);this.cabinSound=false;this.gait=0;return;}
  this.cabinSound=driving||inside||flying;this.rollGain?.gain.setTargetAtTime(flying?.036+.057*clamp(speed/7,0,1):driving?.022+.095*clamp(speed/2.7,0,1):inside?.018:0,t,.10);this.rollFilter?.frequency.setTargetAtTime(flying?65+45*clamp(speed/7,0,1):80+55*clamp(speed/2.7,0,1),t,.1);if(driving||flying){this.breath.gain.setTargetAtTime(.012,t,.09);this.gait=0;return;}
  const hz=sprint&&speed>.2?.48:.25,phase=(Math.sin(t*Math.PI*2*hz)+1)*.5,stress=clamp((100-oxygen)/65,0,1);
  this.breath.gain.setTargetAtTime((.013+phase**1.7*(.045+(sprint?.06:0)+stress*.03)),t,.09);
  if(speed>.15&&grounded){this.gait+=Math.max(0,dt)*speed;let stride=sprint?1.2:.72;if(this.gait>=stride){this.gait%=stride;this.step(sprint?1:.68);}}else this.gait=0;
 }
 destroy(){if(this.dead)return;this.dead=true;try{this.air?.stop();this.roll?.stop();this.ctx?.close().catch(()=>{});}catch{}this.ctx=null;}
}
