/** Original ASTRA effects runtime, with bounded smooth gain and contact event controls. All original OGG bytes unchanged. */
export const SILENT_CONTEXT = Object.freeze({
  medium: 'vacuum', listener: 'external', cabinPressurized: false,
  externalMic: false, groundContact: false, hullContact: false, gasPath: false,
});

const ROUTES = {
  suit_internal: c => c.listener === 'suit',
  suit_ground_contact: c => c.listener === 'suit' && c.groundContact === true,
  cabin_air: c => c.listener === 'cabin' && c.cabinPressurized === true,
  hull_contact: c => (c.listener === 'suit' || c.listener === 'cabin') && c.hullContact === true,
  pressurized_gas_path: c => c.listener === 'cabin' && c.cabinPressurized === true && c.gasPath === true,
  atmospheric_air: c => c.medium === 'atmosphere' && (
    c.listener === 'external' || (c.externalMic === true && (
      c.listener === 'suit' || (c.listener === 'cabin' && c.cabinPressurized === true)
    ))
  ),
};

export function permittedRoutes(asset, context = SILENT_CONTEXT) {
  const c = { ...SILENT_CONTEXT, ...context };
  if (!['vacuum','atmosphere'].includes(c.medium) || !['external','suit','cabin'].includes(c.listener)) return [];
  return (asset.routes || []).filter(route => ROUTES[route]?.(c));
}

export function canPlay(asset, context) {
  return permittedRoutes(asset, context).length > 0;
}

export class AstraAudioPack {
  constructor({ baseURL = new URL('../assets/audio/', import.meta.url), maxCached = 4, maxVoices = 8 } = {}) {
    this.baseURL = new URL(baseURL, import.meta.url);
    this.maxCached = Math.max(1, maxCached | 0);
    this.maxVoices = Math.max(1, maxVoices | 0);
    this.context = { ...SILENT_CONTEXT };
    this.buffers = new Map();
    this.pending = new Map();
    this.voices = new Set();
    this.manifest = null;
    this.audioContext = null;
    this.master = null;
    this.epoch = 0;
    this.disposed = false;
    this.closePromise = null;
  }

  async init() {
    if (this.disposed) throw new Error('Audio pack has been disposed.');
    const response = await fetch(new URL('manifest.json', this.baseURL));
    if (!response.ok) throw new Error(`Audio manifest could not load (${response.status}).`);
    const manifest = await response.json();
    if (this.disposed) throw new Error('Audio pack has been disposed.');
    this.manifest = manifest;
    return this;
  }

  // Call synchronously from a click/tap handler before awaiting network work.
  async unlock() {
    if (this.disposed) throw new Error('Audio pack has been disposed.');
    if (!this.audioContext) {
      const AudioContextClass = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio is not supported by this browser.');
      this.audioContext = new AudioContextClass();
      this.master = this.audioContext.createGain();
      this.master.gain.value = 0.65;
      this.master.connect(this.audioContext.destination);
    }
    await this.audioContext.resume();
  }

  setContext(next) {
    this.context = { ...SILENT_CONTEXT, ...next };
    // Stop every active sound whose medium/contact route has just disappeared.
    for (const voice of this.voices) {
      if (!(voice.isPermitted?.(this.context) ?? canPlay(voice.asset,this.context))) voice.stop(0);
      else voice.updateRoute();
    }
  }

  setVolume(value) {
    if (!this.audioContext) return;
    const v = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
    this.master.gain.setTargetAtTime(v, this.audioContext.currentTime, 0.03);
  }

  getAsset(id) {
    const asset = this.manifest?.assets.find(x => x.id === id);
    if (!asset) throw new Error(`Unknown audio asset: ${id}`);
    return asset;
  }

  async load(id) {
    const asset = this.getAsset(id);
    if (this.disposed) throw new Error('Audio pack has been disposed.');
    if (!this.audioContext) throw new Error('Activate audio from a user gesture first.');
    const context = this.audioContext;
    if (this.buffers.has(id)) {
      const value = this.buffers.get(id); this.buffers.delete(id); this.buffers.set(id, value); return value;
    }
    if (this.pending.has(id)) return this.pending.get(id);
    const pending = (async () => {
      const response = await fetch(new URL(asset.file, this.baseURL));
      if (!response.ok) throw new Error(`Audio asset could not load (${response.status}).`);
      let buffer;
      const bytes = await response.arrayBuffer();
      if (this.disposed || this.audioContext !== context) return null;
      try { buffer = await context.decodeAudioData(bytes); }
      catch { throw new Error('This browser could not decode Ogg Vorbis. Use a browser with Ogg/Vorbis support.'); }
      if (this.disposed || this.audioContext !== context) return null;
      this.buffers.set(id, buffer);
      while (this.buffers.size > this.maxCached) this.buffers.delete(this.buffers.keys().next().value);
      return buffer;
    })();
    this.pending.set(id, pending);
    try { return await pending; } finally { this.pending.delete(id); }
  }

  async play(id, { gain = 0.7, loop = true, rate = 1, offset, duration, contactEvent = false, guard = null } = {}) {
    const asset = this.getAsset(id), listener = this.context.listener;
    // An explicitly successful one-shot contact can be heard as vibration through the suit/cabin.
    // Never allow this route for a detached observer or a continuous ambience loop.
    const transient = contactEvent===true && !loop && (listener==='suit'||listener==='cabin');
    const routeContext = c => transient&&c.listener===listener?{...c,hullContact:true}:c;
    const permitted = c => (!transient||c.listener===listener) && canPlay(asset,routeContext(c));
    if (!permitted(this.context) || (guard && !guard())) return null;
    if (!this.audioContext || this.audioContext.state !== 'running') throw new Error('Click Enable audio first.');
    const epoch = this.epoch;
    const context = this.audioContext;
    const buffer = await this.load(id);
    // The player's physical context may have changed during a download/decode.
    if (!buffer || this.disposed || epoch !== this.epoch || this.audioContext !== context || (!permitted(this.context)||(guard&&!guard()))) return null;
    while (this.voices.size >= this.maxVoices) this.voices.values().next().value.stop(0);
    const ctx = this.audioContext;
    const source = ctx.createBufferSource();
    source.buffer = buffer; source.loop = loop && asset.loop.enabled;
    const rateClamped = Math.max(0.65,Math.min(1.8,Number.isFinite(rate)?rate:1));
    if(source.playbackRate)source.playbackRate.setValueAtTime(rateClamped,ctx.currentTime);
    source.loopStart = 0; source.loopEnd = buffer.duration;
    const routeFilter = ctx.createBiquadFilter(); routeFilter.type = 'lowpass';
    const volume = ctx.createGain();
    const safeGain = Number.isFinite(gain) ? Math.max(0, Math.min(1, gain)) : 0;
    volume.gain.setValueAtTime(0, ctx.currentTime);
    const clipOffset=Number.isFinite(offset)?Math.max(0,Math.min(buffer.duration-.005,offset)):0;
    const clipLength=Number.isFinite(duration)?Math.max(.005,Math.min(buffer.duration-clipOffset,duration)):null;
    const playbackLength=clipLength===null?null:clipLength/rateClamped;
    volume.gain.linearRampToValueAtTime(safeGain, ctx.currentTime + Math.min(.02,(playbackLength??1)/4));
    if(!source.loop&&playbackLength!==null){volume.gain.setValueAtTime(safeGain,ctx.currentTime+Math.max(playbackLength*.6,playbackLength-.025));volume.gain.linearRampToValueAtTime(0,ctx.currentTime+playbackLength);}
    source.connect(routeFilter); routeFilter.connect(volume); volume.connect(this.master);
    let stopped = false, lastGain=safeGain, lastRate=rateClamped;
    const voice = {
      asset,
      isPermitted: permitted,
      setGain: value => {
        const g=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));
        if(stopped||Math.abs(lastGain-g)<.002)return;lastGain=g;
        volume.gain.setTargetAtTime(g,ctx.currentTime,.11);
      },
      setRate: value => {
        const r=Math.max(.65,Math.min(1.8,Number.isFinite(value)?value:1));
        if(stopped||Math.abs(lastRate-r)<.014||!source.playbackRate)return;lastRate=r;
        source.playbackRate.setTargetAtTime(r,ctx.currentTime,.12);
      },
      updateRoute: () => {
        const routes = permittedRoutes(asset, routeContext(this.context));
        const contactOnly = routes.length > 0 && routes.every(r => r === 'hull_contact' || r === 'suit_ground_contact');
        // A simple artistic contact filter, not a measured suit/hull transfer function.
        routeFilter.frequency.setTargetAtTime(contactOnly ? 1200 : 21000, ctx.currentTime, 0.02);
      },
      stop: (fade = 0.04) => {
        if (stopped) return; stopped = true;
        volume.gain.cancelScheduledValues(ctx.currentTime);
        volume.gain.setValueAtTime(volume.gain.value, ctx.currentTime);
        volume.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
        source.stop(ctx.currentTime + fade + 0.005);
        this.voices.delete(voice);
      },
    };
    voice.updateRoute();
    source.onended = () => { this.voices.delete(voice); source.disconnect(); routeFilter.disconnect(); volume.disconnect(); };
    this.voices.add(voice); if(!source.loop&&clipLength!==null)source.start(0,clipOffset,clipLength);else source.start(0,clipOffset); return voice;
  }

  stopAll() { this.epoch++; for (const voice of [...this.voices]) voice.stop(); }
  async dispose() {
    if (this.disposed) return this.closePromise;
    this.disposed = true;
    this.stopAll(); this.buffers.clear(); this.pending.clear();
    const context = this.audioContext;
    this.audioContext = null; this.master = null;
    this.closePromise = context ? context.close() : Promise.resolve();
    await this.closePromise;
  }
}
