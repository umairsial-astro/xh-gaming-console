# Scientific and source notes

Prepared: **26 December 2026**. This pack contains source-based historical exhibit assets and placement metadata. It does not change terrain, day/night behavior, or any game repository.

## Authentic source scope

Two authenticated geometry families are eligible for this pack: **InSight** and **Viking**. Viking 1 and Viking 2 have separate mission identities and landing-site records but share the official Viking model. Their representations are not independent mission-specific scans.

The original InSight credit is **NASA/Brian E. Kumanchik**. Although its [catalog page](https://science.nasa.gov/3d-resources/insight-cruise-lander/) is titled “InSight Cruise Lander,” the selected original is a landed configuration with solar arrays and arm extended, before the seismometer and heat probe were deployed. It represents that source configuration, not the flight article’s final dust condition or a complete later instrument layout.

The original Viking credit is **NASA/Michael D. Carbajal**. The [official Viking model page](https://science.nasa.gov/3d-resources/viking-lander/) describes the shared lander design. The pack does not establish the historical antenna/sampler articulation, heading, leg compression, or surface condition of either individual spacecraft.

No authentic reusable NASA-original **Pathfinder lander or Sojourner mesh** was located in the official catalog/repository search for this pack. Both are explicitly omitted from geometry and previews; their scientific metadata remains available. This search result is not a claim that no suitable source could ever exist. No substitute model has been fabricated.

## Metres and geometric accuracy

Authentic provenance is different from engineering dimensional accuracy. The inputs are official visualization models, not certified manufacturing CAD or in-situ photogrammetric surveys. Uniform scale calibration preserves their source proportions; simplification preserves an approximation of that source geometry.

Published hardware dimensions are stored in `sources.json`. Export dimensions, applied transforms, triangle counts, and collision bounds belong in the build metadata. Keep these categories separate when checking the assets.

| Hardware reference | Published measurement | Source |
| --- | --- | --- |
| InSight deployed solar span | 6.00 m | [JPL landing facts](https://www.jpl.nasa.gov/news/press_kits/insight/landing/facts/) |
| InSight deck width | 1.56 m | Same JPL source |
| InSight ground-to-deck height | 0.83–1.08 m; not total instrument height | Same JPL source |
| Viking widest lander diameter / height | 3.02 m / 2.13 m | [NASA Historical Data Book](https://www.nasa.gov/wp-content/uploads/static/history/SP-4012/vol3/table3.121.htm) |
| Viking footpad diameter | 0.305 m | [Encounter press kit](https://science.nasa.gov/wp-content/uploads/2023/09/viking-encounter-press-kit.pdf), PDF p. 97 |
| Sojourner length / width / height | 0.65 / 0.48 / 0.30 m; reference only, no asset | [JPL Robotics](https://www-robotics.jpl.nasa.gov/what-we-do/flight-projects/pathfinder/) |

Collision proxies are game approximations, not physical shell geometry or scientific contact models. Preview lighting and neutral presentation surfaces illustrate the exported assets; they do not reproduce measured Martian illumination or geology.

## Coordinates and placement

`landing_sites.json` uses north-positive planetocentric latitude and east-positive longitude in the range `[0, 360)`. It preserves original reporting precision separately from convenient defaults:

| Record | Default latitude | Default east longitude | Selected reference |
| --- | ---: | ---: | --- |
| InSight | 4.502384° | 135.623447° | IAU/IAG 2000, MOLA-tied cartographic localization |
| Viking 1 | 22.269° | 312.049° | PDS ODE tabulation |
| Viking 2 | 47.668° | 134.280° | PDS ODE tabulation |
| Pathfinder, metadata only | 19.095° | 326.747° | PDS ODE tabulation |
| Sojourner, metadata only | No independent coordinate | Refers to Pathfinder mission touchdown | Final rover position unspecified |

The [InSight localization paper](https://agupubs.onlinelibrary.wiley.com/doi/full/10.1029/2020EA001248) supplies native values of 4.50238417° N, 135.62344690° E and elevation −2613.426 m relative to a local Mars geoid. The paper discusses an approximately 220 m difference from an inertial radio-tracking solution. That difference is not a guaranteed error radius. The default’s six decimal places do not assert metre-level absolute accuracy.

For Viking and Pathfinder, the [PDS ODE landing-site table](https://ode.rsl.wustl.edu/mars/pagehelp/Content/Missions_Instruments/Landing_Sites.htm) cites Folkner et al. (1997). [ODE documentation](https://ode.rsl.wustl.edu/mars/pagehelp/Content/Web_Interface/Data_Products_Search_Tab/Search_Page.htm) establishes its areocentric/east-positive convention. The landing-site table does not identify the exact datum realization or numerical absolute uncertainty. Those fields remain unspecified, rather than being silently labeled IAU2000.

All integration placement modes are **terrain snap**. The sourced InSight elevation is reference information, not a universal scene Y/Z value. Other elevations and all historical yaw/pitch/roll values remain `null`. A preview orientation is not evidence for the spacecraft’s historic heading. Terrain sampling and the final asset transform are the integrator’s responsibility; this pack provides no terrain replacement.

Pathfinder’s site is its resting location after the landing sequence, not the first airbag impact. Sojourner traveled away from its parent lander; no fabricated final position or local rover offset is supplied.

## Datum pitfalls and alternatives

The [USGS coordinate-system explanation](https://planetarynames.wr.usgs.gov/Page/MARS/system) distinguishes older planetographic/west-positive Mars maps from planetocentric/east-positive mapping. For example, the [Viking image archive](https://planetarydata.jpl.nasa.gov/w10n/viking_lander/vl_0002/document/volinfo.htm) reports planetographic latitudes 22.480° N and 47.967° N. These are not the default planetocentric latitudes. Changing west longitude to east longitude does not convert latitude or correct a map datum.

Other official summaries differ: the [NASA Viking mission page](https://science.nasa.gov/mission/viking/) gives 22.27° N, 312.05° E and 47.64° N, 134.29° E. They are retained as alternatives in the source registry, not averaged with the defaults.

[Konopliv et al. (2026), Table 7](https://iopscience.iop.org/article/10.3847/PSJ/ae9ba7), gives MOLA-tied HiRISE estimates of 22.2692° N, 312.0495° E for Viking 1; 19.0979° N, 326.7471° E for Pathfinder; and 4.4988° N, 135.6180° E for InSight. It reports a 100–300 m cartographic frame-tie uncertainty and separately lists radio-tracking solutions. These are documented alternatives, not the selected defaults. Match an exhibit to the actual terrain product’s frame before claiming precise alignment.

## Credits and reuse

The [NASA 3D hub](https://science.nasa.gov/3d-resources/) makes the source models available for use under its linked [media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Preserve model contributor credits and any original notices. Clearly identify this pack’s conversions, scaling, optimization, collision proxies, and preview renders as adaptations. No NASA/JPL/Caltech endorsement or review is asserted, and no blanket relicensing of all source material is claimed. Model-specific and third-party notices take precedence over a generic assumption of public-domain status.

The complete provenance register, source URLs, and date checked are in `sources.json`. Links to NASA’s public GitHub mirror are read-only provenance; no push is part of this deliverable.
