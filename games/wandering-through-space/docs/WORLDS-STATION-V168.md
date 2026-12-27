# Worlds and station integration · 0.10.55.0

## Player flow

Walk through Astra to the Navigation 01 desk and interact with its physical computer, or use the seated pilot's existing MAIN display. Select a destination, game cruise speed, simulated warp and an optional arrival altitude in kilometres. Engage the course. Closing the terminal leaves that course running. The exterior body directions, angular sizes and phases use the same heliocentric station position as the computer telemetry. Arriving activates station keeping at the selected altitude; explicit manual thrust releases it.

After arrival at Mercury, Venus, Earth, Mars, Moon or Pluto, the navigation computer offers **Deploy surface survey**. This opens a local terrain region with normal first-person walking, mouse/touch looking, gravity and actual terrain collision. Return to the white beacon and interact to return to Astra. Venus uses a shielded robotic survey viewpoint. Deployment is a game scene transition, not a continuous atmospheric entry or lander descent.

The Options expedition catalogue also has all ten body models. Jupiter, Saturn, Uranus and Neptune remain orbital/cloud-deck observations; no solid ground is invented.

## Included environments

| Body | Globe / local view |
| --- | --- |
| Mercury | Gray cratered globe, rugged local terrain and separate enhanced topography exhibit; no atmospheric wind, clouds or rain |
| Venus | Opaque pale clouds over a separately identified radar map; reconstructed tessera terrain, high surface pressure/temperature and slow near-ground winds |
| Earth | Supplied optical globe and clouds; 320 m coastal biome with soil, rock, beach, creek, water, trees and vegetation |
| Mars | Supplied globe, landscape, terrain patch and Olympus Mons; thin-atmosphere dust/weather; existing MOLA data retained |
| Jupiter | Flattened opaque cloud deck, zonal motion and faint rings |
| Saturn | Flattened cloud deck, radial ring texture/gaps and 20 separately packaged source moons |
| Uranus | Flattened pale cloud deck, reprojected texture and narrow/dust ring families |
| Neptune | Flattened source cloud deck and rings; source-atlas globe plus ray-reprojected equirectangular sky map |
| Moon | Supplied globe; measured 512 m Apollo 11 DEM crop; airless thermal cycle |
| Pluto | Partial-coverage globe, reconstructed nitrogen-ice plain and cellular-region exhibit; missing source coverage stays identified |

Each body has its own profile, weather sampler, source records and editable Blender assets. See the [source catalogue](../assets/planetary/SOURCES.md) and [machine-readable manifest](../assets/planetary/manifest-v168.json).

## Scientific limits

Weather is a repeatable representative simulation using referenced planetary ranges, not a live forecast or measured wind field at an arbitrary point. The local survey starts in a clearly identified representative daytime phase; thermal sampling, illumination and stars share that phase. Earth's local coastal scenario uses its own mild weather, cloud attenuation, water ripples and restrained vegetation response.

Local terrain is reconstructed unless identified as measured. The Moon crop has measured height data; Mars MOLA is separately retained, while the newly supplied landscape patches are not falsely georegistered. These assets do not constitute fully streamed measured terrain at every point on every planet. Pluto's missing-image mask is not dark geological terrain.

The space view uses the existing approximate Keplerian positions and HYG star catalogue in the ecliptic reference frame. Planets have observer-dependent angular size, sunlit phase and referenced ring bounds. Rotation phase is illustrative. Fixed J2000 stars omit proper motion, light-time and aberration. Decorative random clouds are not presented as an astrometric catalogue.

## Station

The supplied exterior has white/silver metallic materials, charcoal detailing and the actual user-provided X HORIZON mark as a black mesh inlay. The stepped pressure housing encloses the native crew architecture and bridge lift. The garage has a circular service pad, white strip lights, silver frames and overhead service ribs. Native doors and walking controls remain connected. See [station sources/rebuild](../assets/station-v168/README.md).

## Regression checks

```sh
node --test tests/station-integration-v168.test.mjs tests/navigation-v160.test.mjs tests/navigation-clearance-v163.test.mjs tests/flight-plan-v166.test.mjs
node --test tests/station-hull-v168.test.mjs tests/planet-surfaces-v168.test.mjs
```

Navigation checks cover global-coordinate restoration, residual inertia/hold ownership, explicit manual release, surface/pilot exclusion, catchup without duplicate motion, requested arrival altitude and actual exterior angular-size changes. Asset tests parse ten globe GLBs and six terrain GLBs, resolve referenced files, verify finite spawn/physics and prevent water from becoming a floor. The hull suite samples the exported enclosure around actual room geometry. The space-view validator is included under `assets/space-view/`.

These checks establish local file and simulation behavior. They do not by themselves establish a browser shader compile, visual quality, a particular device frame rate or absence of all possible bugs. The manual review page is for deployed WebGL inspection.
