# Astra orbital views · 0.10.53.4

[Textures by Solar System Scope](https://www.solarsystemscope.com/textures/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These 2048 × 1024 maps are artistic reconstructions based on imagery and data. The game applies lighting, flattening and simulated atmospheric layers. The JPEG files are unchanged. Mirror locations follow.

- [2k_mercury.jpg](https://github.com/godot-fun/gai/blob/97fd10e11ee05c4746f03f72b45e2d9a6d6dfdb3/agent/views/visuals/solar_system/textures/2k_mercury.jpg)
- [2k_venus_surface.jpg](https://github.com/ProsESportu/hackathon2026/blob/26c7db5591b9efa2e94869e611781fba31ec2128/2k_venus_surface.jpg)
- [2k_saturn.jpg](https://github.com/ProsESportu/hackathon2026/blob/26c7db5591b9efa2e94869e611781fba31ec2128/2k_saturn.jpg)
- [2k_uranus.jpg](https://github.com/natstott/GodotPlanets-Old/blob/887893f70c2a3fa6f97e166b231d4c0f37ada19a/2k_uranus.jpg)
- [2k_neptune.jpg](https://github.com/natstott/GodotPlanets-Old/blob/887893f70c2a3fa6f97e166b231d4c0f37ada19a/2k_neptune.jpg)
- [2k_venus_atmosphere.jpg](https://github.com/ProsESportu/hackathon2026/blob/26c7db5591b9efa2e94869e611781fba31ec2128/2k_venus_atmosphere.jpg)

Earth, Jupiter and Mars retain the Blue Marble, OPAL and Mars optical assets. See CREDITS.md for atlas imagery. The Mercury exclusion there concerns direct MESSENGER imagery in the atlas. Venus has an opaque cloud layer above a separate relief map. Giant planets show atmospheric bands. No solid landing terrain is implied.

Wind speeds are illustrative model parameters. Cloud drift uses the mean radius and time in seconds. Jet shear, dust opacity and the separate Martian dust density mask are visual approximations. No live meteorological feed. Positions use the existing JPL approximation and the five survey regions sample representative distances.

## Solar map and weather layers · 0.10.53.5

The [Solar System Scope Sun map](https://www.solarsystemscope.com/textures/) by INOVE uses the [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/). We resized [2k_sun.jpg](https://github.com/Whitebee7/solarsystem/blob/235e72c02e825e0c8d0792ec0aa6be43e1a14f68/textures/2k_sun.jpg) from 2048 × 1024 to 1536 × 768 and encoded sun-v164.webp at quality 83. This illustration does not show present solar activity. The publisher reports enhanced colors and artistic fills in its maps.

Weather overlays use [Astra atmospheric art](../atmosphere/SCIENTIFIC_BASIS.md). Hide weather reveals the base map, including the reconstructed Venus surface. Giant planet base maps show atmospheric features. The [Viking optical map](../mars-globe/manifest.json) comes from NASA/JPL-Caltech with USGS processing. See [reference imagery credits](CREDITS.md) for sources and limitations.

## Survey regions

- [NASA asteroid classifications](https://science.nasa.gov/solar-system/asteroids/facts/) and [Lucy mission overview](https://www.nasa.gov/wp-content/uploads/2020/11/lucy_fact_sheet_final_1.pdf) describe the main belt and the two Trojan groups. Named objects in the descriptions give examples of actual members. Individual rendered particles are anonymous.
- [NASA Kuiper Belt facts](https://science.nasa.gov/solar-system/kuiper-belt/facts/) distinguish cold and hot classical orbits. [NASA Oort Cloud facts](https://science.nasa.gov/solar-system/oort-cloud/facts/) give estimated inner and outer edge ranges. The survey anchors are gameplay choices, not boundaries.

### Europa — historical NASA Galileo / Voyager USGS grayscale mosaic

Historical single-band optical imagery from Galileo SSI and Voyager 1/2, geometrically corrected and radiometrically/photometrically processed by USGS Astrogeology, distributed by NASA Solar System Treks. Published Simple Cylindrical map native 500 m sample spacing, underlying input resolutions 0.2–20 km. Original mapping sphere radius 1562.09 km; the game retains the existing JPL mean-radius visual geometry 1560.8 km and actual dated center independently. Browser lossless imagery: 2048×1024 High (~4.79 km equatorial pixel) or 1024×512 compatibility/mobile Low (~9.58 km), preserving observed source values. Source boundaries, differences in resolution/exposure, and missing areas retained. Dark slate means unavailable source; the documented south polar observation gap below −83° is explicitly withheld, not fabricated as dark terrain. 95.39% fully covered high-tier raster cells, 5,187 partial and 91,504 wholly masked; the exact original coverage alpha is preserved separately, partial pixels composited against dark slate in literal source-opacity ratio; no global elevation, artificial natural color, current weather, or live appearance claim. Longitude east increases across NASA WMTS map, Pwyll feature checked against USGS Gazetteer. Existing game rotation and illumination remain illustrative.

Only the existing actual dated Galilean game Europa body loads this optional map at visible useful angular radius; fallback explicitly untextured/reconstructed when absent. No flight or surface survey change.

- Original USGS record: https://astrogeology.usgs.gov/search/map/europa_voyager_galileo_ssi_global_mosaic_500m
- NASA Trek source WMTS: https://trek.nasa.gov/tiles/Europa/EQ/Europa_Voyager_GalileoSSI_global_mosaic_500m/1.0.0/WMTSCapabilities.xml
- NASA Trek source metadata: https://trek.nasa.gov/europa/TrekWS/rest/cat/metadata/fgdc/html?label=Europa_Voyager_GalileoSSI_global_mosaic_500m
- Credit NASA Galileo/Voyager and USGS Astrogeology, distributed through NASA Solar System Treks; USGS copyright guidance https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits. Source claims no endorsement.
- Full source tile checksums, mask and derivative registration: `../planetary/europa/PROVENANCE-europa-v216.json`.

## Io — historical USGS Galileo/Voyager merged optical mosaic (v261)

Source: [USGS Io Galileo SSI / Voyager Color Merged Global Mosaic 1 km](https://astrogeology.usgs.gov/search/map/io_galileo_ssi_voyager_color_merged_global_mosaic_1km), NASA Galileo SSI / Voyager imagery, published USGS assigned near-IR/green/violet colour ratios merged with finer monochrome, served by NASA Solar System Treks. Original source grid is 1 km nominal with underlying 1–10 km monochrome and 1.3–21 km color sampling. Browser source tiers 2048×1024 and 1024×512; conservative explicit dark-slate mask outside ±85° source latitude. Not natural colour, exact ground terrain, live volcanic activity or contemporaneous weather. The historical geographic map uses the nominal IAU_IO rotation evaluated at the same frozen dated JPL centre epoch using [NAIF PCK00011](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) and [LSK0012](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls); phase is representative, no observed apparent orientation. No route, radius, collision or landing change. Source coverage, original tile hashes and asset checksums are in assets/planetary/io/PROVENANCE-io-v220.json.

## Callisto — historical USGS Galileo/Voyager grayscale mosaic (v262)

[USGS Callisto Galileo/Voyager Global Mosaic 1 km](https://astrogeology.usgs.gov/search/map/callisto_galileo_voyager_global_mosaic_1km), NASA Galileo SSI and Voyager 1/2 imagery, USGS Astrogeology processing, public domain and no use constraints per source record. Actual NASA Trek IAU2000::50400 32 published tiles, north-up east-positive, source average input 1 km and 0.4–60 km range including lower resolution observed gap-fill. Browser tiers 2048×1024 and 1024×512. Source grayscale, not natural color; partial/absent service alpha explicitly dark slate, including real polar gaps. No fabricated color, geological detail, local elevation or live weather/activity. Nominal IAU_CALLISTO body axes evaluated at same frozen dated JPL centre epoch using [NAIF PCK00011](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc) and [LSK0012](https://naif.jpl.nasa.gov/pub/naif/generic_kernels/lsk/naif0012.tls); not observed apparent orientation. Representative illumination, source angular radius and game collision unchanged. Original tile hashes, mask and geographic/source checks in assets/planetary/callisto/PROVENANCE-callisto-v262.json.

## Titan — representative visible Cassini haze colour (v264)

Titan’s surface is obscured at visible wavelengths. Source: historical [Cassini PIA14602, Hazy Orange Orb](https://science.nasa.gov/photojournal/hazy-orange-orb/) (2012-01-30, red/green/blue filters) and independent [PIA06230](https://science.nasa.gov/photojournal/cassinis-view-of-titan-natural-color-composite/) (2005-04-16, red/green/violet, 56° historical phase). NASA/JPL(-Caltech)/Space Science Institute. The original processed-image 7×7 median patches supply representative orange disk/near-limb RGB chromaticity; no optical surface map, inferred infrared-as-visible terrain, calibrated reflectance, physical haze profile, enlarged atmosphere shell or live conditions. Existing game mean radius, phase intensity, routes, collision and ownership unchanged. Both historical source URLs/checksums/patch coordinates and reproduction method are recorded in assets/planetary/titan/PROVENANCE-titan-visible-v264.json. No runtime historical image fetch.

## Triton — Voyager 2 historical processed color map (v265)

[NASA PIA18668](https://science.nasa.gov/photojournal/map-of-triton/), NASA/JPL-Caltech/Lunar & Planetary Institute, Paul Schenk, historical August 1989 Voyager 2 imagery, released 2014; [USGS registered product metadata](https://astrogeology.usgs.gov/search/map/triton_voyager_2_global_color_mosaic_600m), equirectangular planetocentric east-positive, north-up, 600m native posting and map projection radius 1350km. Original official JPEG dimensions 14138×7069 and exact SHA verified. BOX downsample and longitude rewrap to 0–360; conservative north-connected missing source and one output pixel margin explicitly charcoal. ~66.8% source-mask sphere-area estimate, not direct resolved observation coverage; faint historical gridlines and processed color remain; no fabricated missing region, live weather, inferred terrain or current observed face. Existing illustrative spin, dated center, game mean radius1352.6km and owner/route unchanged. Visible request only, low1024×512/high2048×1024, original source and exact reproduction details in assets/planetary/triton/pia18668/manifest.json.
