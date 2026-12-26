// Regression tests for async playback races. Uses a small Web Audio test double;
// this validates lifecycle behavior, not browser codec support or audible quality.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AstraAudioPack } from './audio-pack.mjs';

class Param {
  constructor() { this.value = 0; }
  setValueAtTime(v) { this.value = v; }
  linearRampToValueAtTime(v) { this.value = v; }
  setTargetAtTime(v) { this.value = v; }
  cancelScheduledValues() {}
}
class FakeNode {
  constructor() { this.gain = new Param(); this.frequency = new Param(); }
  connect(next) { return next; }
  disconnect() {}
}
class FakeContext {
  constructor() { this.state = 'running'; this.currentTime = 0; this.sources = []; this.closed = 0; this.decodeCalls = 0; this.destination = new FakeNode(); }
  createGain() { return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createBufferSource() {
    const source = new FakeNode();
    source.started = false; source.stopped = false;
    source.start = () => { source.started = true; };
    source.stop = when => { source.stopped = true; source.stopTime = when; };
    this.sources.push(source); return source;
  }
  async decodeAudioData() { this.decodeCalls++; return this.decodeGate ? await this.decodeGate.promise : { duration: 2 }; }
  async close() { this.closed++; this.state = 'closed'; }
}
function deferred() { let resolve; const promise = new Promise(r => { resolve = r; }); return { promise, resolve }; }
function ready(routes = ['suit_internal']) {
  const pack = new AstraAudioPack({ baseURL: 'https://example.test/assets/audio/', maxCached: 2 });
  pack.manifest = { assets: [{ id: 'test', file: 'loops/test.ogg', routes, loop: { enabled: true } }] };
  const context = new FakeContext(); pack.audioContext = context; pack.master = context.createGain();
  pack.setContext({ listener: 'suit' }); return { pack, context };
}
const response = () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(16) });
const originalFetch = globalThis.fetch;

test('Stop cancels playback while the file is downloading', async () => {
  const gate = deferred(); globalThis.fetch = () => gate.promise;
  try {
    const { pack, context } = ready(); const pending = pack.play('test');
    pack.stopAll(); gate.resolve(response());
    assert.equal(await pending, null); assert.equal(context.sources.length, 0); assert.equal(pack.voices.size, 0);
    await pack.dispose();
  } finally { globalThis.fetch = originalFetch; }
});

test('Changing to a detached vacuum observer cancels pending sound', async () => {
  const gate = deferred(); globalThis.fetch = () => gate.promise;
  try {
    const { pack, context } = ready(['atmospheric_air']);
    pack.setContext({ medium: 'atmosphere', listener: 'external' });
    const pending = pack.play('test'); pack.setContext({ medium: 'vacuum', listener: 'external' });
    gate.resolve(response());
    assert.equal(await pending, null); assert.equal(context.sources.length, 0);
    await pack.dispose();
  } finally { globalThis.fetch = originalFetch; }
});

test('Disposal during decode closes once and cannot repopulate buffers', async () => {
  globalThis.fetch = async () => response();
  try {
    const { pack, context } = ready(); context.decodeGate = deferred();
    const pending = pack.play('test'); await new Promise(setImmediate);
    assert.equal(context.decodeCalls, 1);
    await Promise.all([pack.dispose(), pack.dispose()]);
    context.decodeGate.resolve({ duration: 2 });
    assert.equal(await pending, null); assert.equal(pack.buffers.size, 0); assert.equal(pack.pending.size, 0);
    assert.equal(context.sources.length, 0); assert.equal(context.closed, 1);
  } finally { globalThis.fetch = originalFetch; }
});

test('Active atmospheric sound stops when its propagation route disappears', async () => {
  globalThis.fetch = async () => response();
  try {
    const { pack, context } = ready(['atmospheric_air']);
    pack.setContext({ medium: 'atmosphere', listener: 'external' });
    const voice = await pack.play('test'); assert.ok(voice); assert.equal(context.sources[0].started, true);
    pack.setContext({ medium: 'vacuum', listener: 'external' });
    assert.equal(context.sources[0].stopped, true); assert.equal(pack.voices.size, 0);
    await pack.dispose();
  } finally { globalThis.fetch = originalFetch; }
});

test('Concurrent plays share one decode and a denied route does no I/O', async () => {
  let requests = 0; const gate = deferred(); globalThis.fetch = () => { requests++; return gate.promise; };
  try {
    const { pack, context } = ready();
    const first = pack.play('test'), second = pack.play('test'); gate.resolve(response());
    assert.ok(await first); assert.ok(await second); assert.equal(requests, 1); assert.equal(context.decodeCalls, 1);
    pack.setContext({ medium: 'vacuum', listener: 'external' });
    assert.equal(await pack.play('test'), null); assert.equal(requests, 1);
    await pack.dispose();
  } finally { globalThis.fetch = originalFetch; }
});
