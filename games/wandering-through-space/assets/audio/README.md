# ASTRA original non-musical sound pack

**16 separate loopable Ogg/Vorbis effects**, with suit/cabin/contact-aware routing and an audition page. All waveforms are original generated sound design. Scientific references constrain where sounds may be heard; they do not make these sounds measured mission data.

Open `preview.html` through the same HTTP(S) server as the game. It offers an explicit Enable audio button, context selection, loop and single-cycle controls, volume, and Stop all. A `file://` page cannot reliably fetch/decode the pack. The page is a review tool and does not modify the live game.

## Contents

- `loops/`: 16 compressed Ogg/Vorbis files, 48 kHz.
- `manifest.json`: paths, sizes, hashes, decoded memory, loop boundaries, route requirements, generation descriptions, edits and provenance.
- `audio-pack.mjs`: optional dependency-free Web Audio loader, lazy decoding, LRU cache, voice cap and fail-closed routing.
- `preview.html`: browser audition interface.
- `sources.json` and `CREDITS.md`: original source credits and primary scientific references.
- `validation.json` and `validate-routing.mjs`: measured signal checks and repeatable routing assertions.

### Asset catalogue

| ID | Repeat behavior | Listening path |
| --- | --- | --- |
| `suit-breath-calm` | Continuous breathing loop | Suit interior |
| `suit-breath-exertion` | Continuous breathing loop | Suit interior |
| `footsteps-fine-regolith` | Walking sequence bounded in low-energy gaps | Boot/ground → suit contact |
| `footsteps-coarse-regolith` | Walking sequence bounded in low-energy gaps | Boot/ground → suit contact |
| `footsteps-compacted-regolith` | Walking sequence bounded in low-energy gaps | Boot/ground → suit contact |
| `hatch-unlatch` | Full event plus quiet repeat interval | Pressurized cabin or explicit hull contact |
| `hatch-seal` | Full event plus quiet repeat interval | Pressurized cabin or explicit hull contact |
| `airlock-pump` | Continuous pump/gas-flow loop | Pressurized cabin with active gas path |
| `cabin-ventilation` | Continuous stereo ventilation loop | Pressurized cabin |
| `rover-cabin-drive` | Continuous drive vibration loop | Pressurized cabin or explicit hull contact |
| `mars-wind` | Continuous stereo atmospheric wind loop | Atmosphere/external microphone path |
| `dust-hull-contact` | Continuous contact-particle loop | Explicit hull contact |
| `equipment-coolant-pump` | Continuous machinery loop | Pressurized cabin or explicit hull contact |
| `equipment-relay` | Full event plus quiet repeat interval | Pressurized cabin or explicit hull contact |
| `cabin-seat-creak` | Full event plus quiet repeat interval | Pressurized cabin or explicit hull contact |
| `control-toggle` | Full event plus quiet repeat interval | Pressurized cabin or explicit hull contact |

All files are repeatable from sample zero through their decoded duration. An **event cycle** repeats a complete operation with 200 ms quiet head and 450 ms quiet tail; it is not a continuous machine bed. Use `loop:false` to play one complete cycle. Continuous files use an equal-power tail/head join and 15 ms edge smoothing. Walking sequences use measured low-energy edge windows and 20 ms fades; their perceptual walking cadence remains to be auditioned.

## Browser budget

The audio files total **1,266,102 bytes (1.21 MiB)**. Fully decoding every file as Float32 would require **30,523,492 bytes (29.11 MiB)** at 48 kHz; a different AudioContext sample rate can change decoded memory. The loader fetches and decodes only requested files, keeps at most four cached buffers by default, and permits at most eight active voices. Active and in-flight buffers can exceed the LRU cache's nominal memory, so do not preload every asset on mobile.

Suit, footstep, hatch and equipment cues are mono; wind and cabin ventilation are stereo. Gain is conservative, with source peaks targeted no higher than −9 dBFS before compression. The master starts at 0.65 and per-voice gain at 0.7. Multiple simultaneous voices can still sum above those individual levels; choose an appropriate game mix and concurrency limit.

Ogg/Vorbis decoding depends on the browser. The loader reports a clear decode failure; the pack intentionally contains the requested OGG format only. It adds no silent MP3 fallback, network dependency or autoplay behavior.

## Integration

```js
import { AstraAudioPack } from './assets/audio/audio-pack.mjs';

const audio = new AstraAudioPack({ maxCached: 4, maxVoices: 8 });
await audio.init(); // Metadata only; does not start audio.

enableButton.addEventListener('click', async () => {
  await audio.unlock(); // AudioContext activation stays inside the click handler.
  audio.setContext({
    medium: 'vacuum',
    listener: 'suit',
    groundContact: true,
  });
  await audio.play('suit-breath-calm');
  await audio.play('footsteps-fine-regolith');
});

// Lifting off the ground removes the footfall path immediately for new playback.
audio.setContext({ medium: 'vacuum', listener: 'suit', groundContact: false });

// Exterior detached observer: no airborne or contact sound is available.
audio.setContext({ medium: 'vacuum', listener: 'external' });

// Event can be played once inside a pressurized cabin.
audio.setContext({ medium: 'vacuum', listener: 'cabin', cabinPressurized: true });
await audio.play('hatch-unlatch', { loop: false });

audio.stopAll(); // Also cancels pending playback starts.
await audio.dispose(); // Idempotent; do not reuse a disposed instance.
```

The example shows separate state transitions; apply each transition when that event happens in the game. `setContext()` replaces the complete routing context with safe defaults for omitted fields. This avoids accidentally retaining a stale gas path or hull contact after a transition.

`play()` returns a voice handle or `null` when blocked/cancelled. `voice.stop()` and ordinary `stopAll()` fade over 40 ms and stop with a 5 ms margin. Call `stopAll()` when the scene pauses, becomes hidden or unloads. Context changes mute invalid active voices immediately, then stop their sources after a 5 ms margin; new plays are blocked immediately. A sudden context mute can click at a nonzero waveform sample, but does not leak a fading airborne sound into vacuum. Atmosphere presence alone does not authorize wind through a sealed helmet: explicitly set `externalMic:true` if the game provides that microphone feed.

## Verification and limitations

Run `node validate-routing.mjs` from this directory for the physical-path checks, and `node --test validate-lifecycle.mjs` for five regression cases covering Stop during downloads, context transitions, disposal during decode, active-route muting, and shared decoding. The included suite covers every asset in detached vacuum, unpressurized cabins, invalid contexts, and specific suit/ground/gas/microphone routes. Final compressed files all decode, preserve their expected frame counts and have zero clipped decoded samples.

The decoded loop-boundary test compares the wrap's sample step with each clip's internal 99th-percentile sample step. Fifteen clips meet that strict relative criterion. The rover loop's wrap step is **−56.16 dBFS**, slightly above its unusually smooth internal criterion of **−59.18 dBFS**; it is explicitly recorded for listening attention in `validation.json`. This metric alone neither proves an audible defect nor proves perceptual seamlessness.

**Auditory review is pending.** The audio tool returned “audio input unsupported” for the reviewing model. No claim is made that the effects have been heard, that every source identity is perceptually correct, or that every loop is free of audible repetition. Before production, audition at least three repetitions of every loop, the footstep cadence, hatch tails, all breathing cycles, the rover seam and absence of unwanted music/tonal artifacts. The included review page makes that check straightforward.

The main game has not been changed. This pack is designed for deliberate integration after auditioning. See `CREDITS.md` for source provenance, scientific references and the distinction between measured constraints and artistic audio.
