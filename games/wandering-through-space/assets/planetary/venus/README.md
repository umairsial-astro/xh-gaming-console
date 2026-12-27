# Venus assets and science record

## In-game interpretation

The orbital default is a pale, opaque Venus cloud globe. `Venus_Surface` holds the supplied radar-style false-color map; `Venus_Clouds` is a separate shell at the representative altitude of 65 km. Hide the cloud node only for an explicitly labeled radar/surface inspection view. The orange radar view must not be presented as an ordinary visible-light view from orbit.

The supplied mesh and its UVs are retained and normalized to radius 1. The glTF frame is Y-up; axial tilt is applied by the runtime. The cloud radius is `1 + 65/6051.8`. Independent 2048×1024 JPEG maps support simple globe rendering. `globeTextureUrl` intentionally points to the cloud image; `surfaceTextureUrl` points to the supplied radar-style map.

`tessera-terrain.glb` is an original 240×240 metre study of folded, cross-cut basalt ridges and partly buried angular blocks. It is not a surveyed landing site, a georeferenced elevation tile or a reconstruction of a named mountain. Its relatively low relief is suitable for local visual detail without pretending to reproduce global-scale tesserae. Nothing in this pack represents rain, water, vegetation or ordinary human habitability on the surface.

## Scientific values and distinctions

NASA's [Venus Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html) provides mean radius 6051.8 km, surface gravity 8.87 m/s², 737 K reference surface temperature, 92 bar surface pressure, near-surface winds of 0.3–1.0 m/s, and a near-surface atmosphere of 96.5% CO2 and 3.5% N2. The reference sheet gives essentially no day/night surface temperature swing. `sampleWeather()` preserves these surface conditions, with smooth bounded wind variation for visualization. Its heading is illustrative, not a measured wind map.

[NASA Venus facts](https://science.nasa.gov/venus/venus-facts/) reports cloud-top winds reaching about 100 m/s. [ESA Venus Express cloud observations](https://www.esa.int/Science_Exploration/Space_Science/Venus_Express/New_details_on_venusian_clouds_revealed) describe sulfuric-acid aerosol clouds at roughly 45–70 km, with different mottled, streaked and polar-haze structures by latitude. The added low-contrast visible cloud texture is an original visualization informed by those observations, not a spacecraft mosaic or a current global cloud map. Strong UV contrast is not painted as visible-light geography.

The [Royal Belgian Institute for Space Aeronomy](https://www.aeronomy.be/en/encyclopedia/acid-rain-venus-evaporates) explains that falling sulfuric-acid droplets evaporate before reaching the surface. Accordingly, surface precipitation is zero. Lightning is not invented as a permanent visual effect.

## Map inventory and access limitation

[USGS Magellan Global Topography 4641 m](https://astrogeology.usgs.gov/search/map/venus_magellan_global_topography_4641m) describes a public-domain version-2 GTDR elevation raster: 8192×4096, 4641.0589 m per pixel, signed 16-bit metre elevations, reference radius 6,051,000 m, planetocentric latitude and east-positive longitudes from −180° to +180°, with −32768 as NoData. The [official GeoTIFF](https://planetarymaps.usgs.gov/mosaic/Venus_Magellan_Topography_Global_4641m_v02.tif) returned HTTP 403 in this environment, so its pixels were **not integrated**. Metadata and the exact source URL are retained in the module for a later authorized data import.

The [USGS C3-MDIR synthetic-color mosaic](https://astrogeology.usgs.gov/search/map/venus_magellan_global_c3_mdir_synthetic_color_mosaic_4641m) is listed as a radar interpretation reference. Neither that product nor NASA is claimed as the author of the uploaded texture without verified provenance.

## Source credit and modifications

- **Venus**, by **Akshat**: https://sketchfab.com/3d-models/venus-d497ce25553447f3b7b679110c85cfa1
- Author profile: https://sketchfab.com/shooter24994
- License embedded in the uploaded GLB: [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).
- Supplied file: `venus.glb`. The original GLB metadata is preserved in `source-extras.json`.
- Modifications: original 8K image reduced to 2K; supplied sphere normalized; material converted to standard PBR; a separate pale opaque cloud shell and an original tessera-style terrain patch added. Those additions are newly authored scientific visualizations, not observed map data.

## Rebuild

Run `python prepare_textures.py UPLOADED_VENUS_GLB OUTPUT_DIRECTORY`, then `blender --background --threads 2 --python build_venus_assets.py -- UPLOADED_VENUS_GLB OUTPUT_DIRECTORY`. `venus-editable.blend` contains packed textures and the editable globe/terrain objects. The small globe and the metre-scale terrain are separate asset groups for export.

Weather is a **representative simulation**, not a live forecast or a general circulation model. No author or precision claim is inferred from visual resemblance.
