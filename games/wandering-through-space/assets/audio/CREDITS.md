# ASTRA audio — origin, credits and scientific boundaries

Created for **X HORIZON / ASTRA** on **26 December 2026**.

## Original audio

Every Ogg file in this directory was made from a distinct, newly generated Sound take commissioned for this task. The generation brief explicitly requested isolated non-musical sound effects, without speech, melody or background music. No external samples, stock effects, music, NASA recordings or ESA recordings were incorporated.

Sound created the source performance. Local processing converted the original WAV to the published Ogg/Vorbis asset, applied a 25 Hz high-pass and conservative gain, and constructed a repeat interval. Every asset's exact generation description and edits are recorded in `manifest.json`. The source WAVs and matching continuation files were preserved privately outside the repository; those continuation files are not runtime assets.

No new public license, Creative Commons dedication or rights waiver is assigned by this pack. Repository ownership and applicable generation terms continue to apply. Scientific citations are bibliographic references, not audio sources, endorsements or additional licenses.

## What is measured and what is authored

**Measured physical constraints** come from the references below: ordinary sound needs a material medium; air in a capsule carries sound; mechanical structures can carry vibration; the thin Martian atmosphere has acoustic behavior that depends on frequency and atmospheric conditions.

**All delivered sound waveforms are authored interpretations.** Breath cadence, footfall character, dust impacts, pump and motor timbre, volume, stereo width, filtering and loop edits are creative decisions. None is a real suit recording, a mission recording, a measured rover signature or a calibrated transfer function. The three regolith textures are material contrasts for gameplay, not experimentally determined acoustic signatures of specific lunar sites.

The Mars wind is an artistic low-pressure-world cue. A fixed game filter or gain cannot reproduce the measured, pressure-, temperature-, frequency- and distance-dependent Martian acoustic field. This pack therefore supplies no numeric speed-of-sound, pressure-dependent attenuation or “scientifically exact” filter preset.

## Sources

1. **NASA Goddard, Cosmicopia — Sound in Space; Tuning Fork in Space.** Explains why sound cannot cross empty vacuum, why a pressurized capsule can carry sound, and how an object can convey its own vibrations. <https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_sp_ev.html>
2. **NASA — What Sounds Captured by NASA's Perseverance Rover Reveal About Mars.** Summarizes the quiet Martian environment and its measured acoustic differences. Used only as scientific context; no recording from the page is included. <https://www.nasa.gov/solar-system/what-sounds-captured-by-nasas-perseverance-rover-reveal-about-mars/>
3. **Maurice et al. (2022), In situ recording of Mars soundscape, Nature.** Primary source for frequency-dependent propagation and strong attenuation measured on Mars. DOI: [10.1038/s41586-022-04679-0](https://www.nature.com/articles/s41586-022-04679-0).

The machine-readable `sources.json` records what each citation supports and its limitations.

## Physical routing

The optional loader starts with a detached exterior observer in vacuum: every asset is muted. Breathing requires the suit listener. Footsteps require ground-to-suit contact. Cabin airborne cues require a pressurized cabin. Hull vibration requires explicit contact. Atmospheric wind requires an atmosphere plus an exterior listener or an explicitly enabled microphone feeding an internal listener. The airlock gas-flow loop requires a pressurized cabin **and** an active gas path; switch it off as the modeled chamber loses that path. The runtime uses booleans supplied by the game, not a pressure simulation.

A gas hiss cannot be heard by a detached exterior observer in vacuum. A motor or hatch does not gain an exterior sound field merely because its structure vibrates. The contact filter is an artistic timbre change, not a physical validation of a transmission path.

When a permitted route disappears, the loader mutes the existing voice immediately and stops its source after a 5 ms margin. New playback is blocked immediately. Ordinary manual stops use a 40 ms fade to reduce clicks. A sudden physical-context mute can click at a nonzero waveform sample; maintaining the vacuum-silence rule takes priority over a fade tail.

## Review status

Every final Ogg was decoded and checked for duration, exact frame count, peak, RMS, clipping and the wrap boundary. The reviewing model could not accept audio input, so no listening claim is made. Source identity, absence of unwanted tonal content, natural motion timing and perceptual loop quality must be auditioned with `preview.html`. The original generation brief is not a substitute for that listening review.
