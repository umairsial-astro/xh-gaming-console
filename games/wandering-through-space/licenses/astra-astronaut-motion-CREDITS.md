# Antropik astronaut and Astra motion library

Original model: astronaut by Antropik, https://sketchfab.com/3d-models/astronaut-482bf87662fd4b378bcb3a2931d59ca3
Author: https://sketchfab.com/Antropik
License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
Owner-provided original astronaut.usdz SHA-256 is recorded in credits.json and verified against local input.

Astra's owner-provided motion package includes newly authored game motion on the original 71-joint rig with its original mesh partitions, wardrobe, materials and source weights. This conversion extracts all 21 actual animation curves from the supplied animation-only GLB, keeps 30 Hz samples and authentic 4 root translation tracks, packs rotations as normalized signed 16-bit quaternion samples, and uses game-side interpolation, posture transitions, movement-phase sync and restrained visual foot correction. No captured motion or real astronaut biomechanics/mission accuracy is claimed. Existing game controller governs travel, jumping and collisions. Keep source credits and these changes with distributions.
