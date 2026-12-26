# Scientific basis and interpretation

These assets support a scientifically informed space game. They are original visual and sound-design materials, **not mission imagery, measured sky radiance, real planetary recordings, weather forecasts, or a calibrated atmospheric simulation**. No external imagery or audio recordings are imported. NASA, ESA and research references provide factual constraints; they are not the creators or licensors of the original assets.

The companion `sources.json` records source identifiers, links, supported facts and limitations. Asset manifests should point to those identifiers and disclose their individual assumptions. This document defines the interpretation of the pack, including restrictions an integrating game must preserve.

## What the assets represent

| Layer | Scientific basis | Artistic or approximate component |
| --- | --- | --- |
| Atmospheric scattering | Visible-light scattering depends on the atmosphere, aerosols, solar direction and viewing path. | RGB palettes, horizon falloff, exposure, haze strength and any simple lookup ramps are authored approximations. |
| Clouds | Appropriate condensates and broad cloud behavior differ by world. | Shape, coverage, cloud placement, drift, density and animation timing do not reproduce an observed weather map. |
| Dust and storms | Airborne transport requires an atmosphere; disturbed dust on airless worlds follows ballistic trajectories. | Particle size on screen, particle count, gust timing and event intensity are chosen for readability and performance. |
| Day/night lighting | Direct illumination changes with Sun direction and occlusion; atmospheric twilight requires scattering material. | Ambient fill, night brightness, transition curves and tone mapping are game parameters. |
| Star panoramas | Stars can be obscured by atmosphere/clouds or lost against a bright exposure. | Synthetic star positions and brightness are non-astrometric; they cannot support navigation or reproduce a real dated sky. |
| Sound effects | Sound requires an air, gas, liquid or solid transmission path. | Timbre, filtering, level, machinery design and loop timing are original sound design, not measured acoustic transfers. |

“High” and “low” sky assets describe rendering viewpoints or quality tiers as declared by their manifests. Neither label, on its own, specifies a measured altitude, pressure, viewing location or instrument resolution. A texture's resolution is also not a statement about scientific accuracy.

## World profiles

### Earth

Earth's visible sky is commonly blue because atmospheric molecules scatter short visible wavelengths strongly. Longer viewing paths near the horizon and the low Sun alter the appearance. Clouds may contain water droplets, ice, or both. Layered low cloud and wispy high cloud are appropriate, but their positions and velocities are authored weather. Fade stars according to exposure, cloud cover and background luminance. The [NASA sky explanation](https://spaceplace.nasa.gov/blue-sky/en/) and [cloud guide](https://www.nasa.gov/learning-resources/for-kids-and-students/what-are-clouds-grades-5-8/) support these qualitative constraints; neither supplies the pack's RGB values.

### Mars

Dust commonly gives the daytime sky rusty colors. Near sunset, the region **around the Sun** can become blue; this is not an instruction to turn the entire twilight sky into an Earth-like blue dome. Mars has optically thin water-ice clouds and also carbon-dioxide ice clouds. Thin, layered cirrus-like assets are appropriate; dense terrestrial liquid-water cumulus is not a default Mars preset. Dust-storm particles require an atmospheric mode. See NASA's [Mars sunset explanation](https://science.nasa.gov/solar-system/planets/mars/what-does-a-sunrise-sunset-look-like-on-mars/) and [Martian cloud observations](https://science.nasa.gov/blog/cloudy-sols-are-here-again/).

### Venus

Venus has a dense carbon-dioxide atmosphere and thick clouds containing sulfuric acid. A below-cloud surface preset should use diffuse, obscured lighting and prevent a clear star field from showing through an opaque cloud deck. This visibility rule is an inference from the prescribed opacity, not a measured star-visibility table. An above-cloud viewpoint is a separate environment. Warm or pale visual treatments remain artistic; they are not a color-calibrated reconstruction of a lander's camera. See [NASA Venus Facts](https://science.nasa.gov/venus/venus-facts/).

### Titan

Titan has a dense nitrogen-dominated atmosphere with methane. Photochemistry produces organic haze, and methane can condense into clouds and rain. A surface environment should therefore distinguish its diffuse haze and methane-weather layers from Earth's water clouds. Dense haze should attenuate stars; a clear view above that haze needs its own preset. Exact haze colors, coverage and storm patterns are illustrative. Do not treat a bulk composition description as a measured vertical profile. See [NASA Titan Facts](https://science.nasa.gov/saturn/moons/titan/facts/).

### Jupiter

Jupiter is an atmospheric/cloud-top setting, **not a walkable surface world**. NASA describes likely upper ammonia clouds, a deeper ammonium-hydrosulfide layer, and still deeper water clouds. Preserve this uncertainty rather than presenting three exact, fixed sheets as measured everywhere. Banding, vortices and layered cloud decks can guide the design; their geometry and colors do not reproduce a current global observation. Stars must be occluded where the view passes through an opaque cloud layer. See [NASA Jupiter Facts](https://science.nasa.gov/jupiter/jupiter-facts/).

### Saturn

Saturn supports atmospheric/cloud-top viewpoints only: it has no true landing surface. Its hydrogen-helium atmosphere has bands, jets and storms. Pale cloud layers are appropriate, but their colors, altitudes and shapes remain authored rather than measured. Ring visibility requires separate viewing geometry. See [NASA Saturn Facts](https://science.nasa.gov/saturn/facts/).

### Uranus

Uranus has no true landing surface. Its hydrogen-helium atmosphere contains methane, which absorbs red light and contributes to its blue-green appearance. Use atmospheric/cloud-top viewpoints with haze and cloud variation; methane alone does not specify exact RGB values or justify extreme saturation. See [NASA Uranus Facts](https://science.nasa.gov/uranus/facts/).

### Neptune

Neptune also requires an atmospheric/cloud-top viewpoint. Methane clouds and evolving dark storms are observed, but the historic Great Dark Spot is not a permanent feature. Its color is closer to Uranus than many enhanced Voyager images suggest; avoid treating saturated blue as measured human vision. See [NASA Neptune Facts](https://science.nasa.gov/neptune/neptune-facts/).

### Moon

The Moon's very tenuous exosphere does not support ordinary weather clouds, wind or an Earth-like blue scattering dome. Dust disturbed by a boot or impact can be rendered locally with ballistic motion, without a persistent wind-driven dust fog. Use direct Sun/terrain occlusion for lighting; any ambient fill or Earthshine is an explicit approximation. Black sky does not guarantee visible stars beside brightly lit terrain. See [NASA's lunar atmosphere explanation](https://science.nasa.gov/moon/lunar-atmosphere/) and its [stellar-exposure discussion](https://science.nasa.gov/blogs/earth-matters/2011/09/28/where-are-the-stars/).

### Mercury

Mercury also has a tenuous exosphere rather than an ordinary weather-bearing atmosphere. Disable atmospheric cloud layers, wind, dust storms and atmospheric twilight gradients. Local impact dust, direct illumination and changing exposure can still be represented. An optional star panorama is exposure dependent and must retain its non-astrometric label. This pack does not attempt to simulate weak exospheric emission or detailed space-plasma effects. See [NASA Mercury Facts](https://science.nasa.gov/mercury/facts/).

## Acoustic environments and coupling

An external listener separated from an event by vacuum must hear no airborne footsteps, hatch clank, rover engine, wind or dust. Internal suit breathing and body-transmitted contact can remain audible to the wearer. A pressurized cabin permits airborne equipment sounds, while structure-transmitted vibration requires mechanical coupling. Airlock pumping or vent hiss must follow the listener's actual gas/contact path; an empty chamber is not a source of ordinary atmospheric ambience. These are implications of [NASA's explanation of sound in space](https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_sp_ev.html).

Mars does transmit sound. Perseverance measurements show strong attenuation and propagation different from Earth's. A quieter, muffled cue is an artistic interpretation; a fixed filter cannot represent every frequency, distance, pressure and temperature. The reference is Maurice et al., [*In situ recording of Mars soundscape*](https://www.nature.com/articles/s41586-022-04679-0). Audio manifests must identify the listener perspective and permitted transmission medium. Loops remain non-musical effects and must not be presented as NASA recordings.

## Provenance and reuse

Scientific references do not determine the license of newly authored code, textures, alpha masks or audio. Their own license/attribution entries govern reuse, and should identify original creation accurately. If external imagery is added later, verify its individual credit: [NASA's media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) includes third-party exceptions, while [ESA's terms](https://www.esa.int/terms-and-conditions/terms-and-conditions-for-images-and-videos) distinguish specifically open-licensed media from general editorial permissions. Retain any required attribution, license and modification notice in provenance files. Neither institution's endorsement is implied.
