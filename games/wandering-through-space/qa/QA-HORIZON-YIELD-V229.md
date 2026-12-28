# Gale source horizon responsiveness — isolated v229, based on exact .55.67

## Scope
This is a browser-game visual-only source-processing update. No change to game flight, ownership, collision, saved state, source coordinates, map bounds, source credits, HUD, or production. The only candidate runtime import change selects v229 instead of the existing v228 source module. The original v228 module remains the reference baseline. Both variants fetch the same existing CTX historical optical and MDIM21 low images, and retain exactly the same measured-source geometry. No new network assets or paid services.

## Native instrumentation and results
Environment: same cloud Node/Three compatibility test environment; real source WebP decode via the repository's sharp shim, no physical phone/GPU/browser FPS claim. A zero-delay timer is scheduled immediately after MDIM decode and a 4ms interval samples event-loop gaps; the old synchronous build keeps the timer from firing until after mesh readiness. Total includes actual local decode and is subject to OS scheduling/JIT/GC. Timing assertions verify actual timer order, not fragile hardware thresholds.

Initial cold v228 source-only run, 5 source loads using same measured base:
- first: CTX decode 307.2ms, MDIM decode 24.7ms, post-decode composite/build 230.1ms, queued timer delayed 231.2ms, total 562.6ms.
- repeats: post-decode 166.8 / 158.7 / 180.5 / 182.3ms; queued timer 166.9 / 158.8 / 180.5 / 182.3ms. This establishes a real source-build hitch in native Node, not a direct browser measurement.

Standalone paired test with --expose-gc:
| actual tint mode | v228 post-decode ms | v229 post-decode ms | v228 first timer ms | v229 first timer ms | v229 maximum observed task gap ms |
|---|---:|---:|---:|---:|---:|
| harmonized (first pair) | 169.6 | 232.3 | 169.8 | 4.4 | 41.1 |
| untinted (order reversed) | 116.6 | 113.0 | 116.7 | 4.7 | 41.4 |
| harmonized repeat | 198.3 | 163.7 | 198.9 | 5.2 | 34.3 |

Integrated three-test run in parallel:
| actual tint mode | old post-decode ms | new post-decode ms | old first timer ms | new first timer ms | new max observed task gap ms |
|---|---:|---:|---:|---:|---:|
| harmonized | 192.1 | 243.9 | 193.6 | 5.1 | 29.4 |
| untinted | 50.7 | 71.9 | 54.3 | 2.7 | 15.2 |
| harmonized repeat | 133.1 | 187.0 | 133.2 | 2.9 | 13.4 |

Interpretation: the candidate changes responsiveness, not guaranteed total load speed. Cooperative yielding lets tasks run before the horizon is ready; total ready time can legitimately increase. A 5ms work budget is checked after each geometry-column/optical-row; scheduling, JIT, garbage collection, single-row work, actual image readback, texture upload and Three geometry normal computation can exceed it. Browser Canvas readback remains synchronous, but is followed by an explicit host-task yield; native test uses actual decoded RGBA rather than a browser Canvas. GPU upload/real device FPS unverified. Native timings are not mobile hardware claims.

## Source integrity
Exact v228/v229 SHA256 for all 6,553,600 RGBA bytes:
- harmonized: aa7488f2307f886ebf1e19fffecbc2852553bfba9bd5db284b87af9244e8cf2b
- untinted: 2449e68925894167866c60e7e6be71b3a2c1d847e9be59ed8d962b1fa558574c

Position, normal, UV, secondary UV, tint mix and indices hashes identical; 20,508 missing/434,203 partial CTX pixels have same actual MDIM fallback; source attribution and measured MOLA/CTX geometry unchanged. Both source images and 6.55MB derived texture unchanged. Per-axis precomputation adds ~43.5kB temporary typed-array scratch, no new retained image or paid hosting. End-of-load ArrayBuffer deltas in standalone run between ~13.82 and 14.27 MB (GC-sensitive, not a peak memory measurement); no asserted peak memory savings.

## Exact qualification
- `node --expose-gc --test tests/astra-gale-horizon-yield-v229.test.mjs`: full source byte/geometry parity, event-loop timer ordering, disposal/cancellation and retry.
- `node --test tests/astra-gale-horizon-v229.test.mjs tests/astra-gale-horizon-lifecycle-v229.test.mjs tests/astra-gale-horizon-yield-v229.test.mjs`: actual exterior-only lifecycle, native ground/ship metres↔km scaling, preserved source rays/owner, exact 252 perimeter seam, 4032 source horizon triangles, added far depth pixels 5465/15722/25252 with **zero** existing near RGB/depth changes. No extra requests inside, normal orbit or paused state. Cancellation on raw CTX readback boundary and mid-row slice disposes two original textures, no stale mesh, and exact retry.
- Only isolated files and tests; no publication.

Final standalone rerun after adding explicit readback-boundary cancellation (2.659s, PASS):
- harmonized old/new post-decode 123.0/149.5ms; first timer 123.1/4.3ms; new max observed task gap27.5ms.
- untinted old/new post-decode 71.3/77.1ms; first timer71.4/2.4ms; new max observed gap18.9ms.
- harmonized repeat old/new post-decode122.1/127.3ms; first timer122.6/4.2ms; new max observed gap27.1ms.
- Source readback cancellation observed host-task phases `before-composite, readback-ctx`, no row work. Middle-row cancellation observed `before-composite, readback-ctx, before-rows, rows`. Exactly two raw source texture disposals in each, no horizon attached, no retained pending request. Exact retry hash.
