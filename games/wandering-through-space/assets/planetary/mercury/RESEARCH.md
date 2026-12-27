# Mercury / source and rendering notes

Checked 27 December 2026. The numbers in the profile use the [NASA Mercury Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html): mean radius 2,439.7 km, mean surface gravity 3.70 m/s², sidereal rotation 1,407.6 hours and solar day 4,222.6 hours. Its pressure upper bound, approximately 5 × 10⁻¹⁵ bar, converts to 5 × 10⁻¹⁰ Pa. Runtime pressure is zero for effectively-vacuum gameplay; the bound is stored separately.

Mercury has a surface-bounded exosphere. It has no weather-bearing atmosphere, so this module enables **no wind, rain, clouds, atmospheric haze or dust storms**. Solar-wind particles are not a weather wind. NASA describes grey, cratered rock, impact basins, plains and cliffs; some permanently shadowed polar craters can preserve water ice. Ice must not be distributed over ordinary sunlit ground. See [NASA Mercury facts](https://science.nasa.gov/mercury/facts/).

The representative regolith temperature output spans roughly 93–703 K as a simple function of sunlight. These are broad illustrative extremes, not a local temperature measurement or a thermal-inertia calculation. Air temperature is undefined. The model does not solve Mercury's eccentric-orbit thermal cycle or its unusual apparent solar motion. Any permanently shaded cold-trap value is explicitly a scene assumption.

Bright hollows and lobate scarps distinguish Mercury from a generic Moon texture. [NASA's hollows account](https://science.nasa.gov/solar-system/planets/mercury/mercurys-strange-hollows/) describes irregular bright depressions and hypotheses involving volatile loss. Their exact formation mechanism remains unresolved; the game does not label one hypothesis as proven.

## Maps and supplied assets

The [USGS global DEM at 665 m/pixel](https://astrogeology.usgs.gov/search/map/mercury_messenger_global_dem_665m), [MDIS colour mosaic](https://astrogeology.usgs.gov/search/map/mercury_messenger_mdis_global_color_mosaic_665m) and [USGS SIM 3404 topographic sheet](https://pubs.usgs.gov/sim/3404/sim3404_sheet2_.pdf) are the documented scientific reference catalogue. The topographic publication distinguishes laser-altimeter and stereo-derived elevation products and their coverage limits.

The uploaded relief does not include a projection, latitude/longitude registration, calibration or physical units. Its visible relief is preserved by binning its original vertex heights and UVs into a 121 × 81 grid. The 160 m scene width is a **game placement scale**, not an assertion of true size. It is not a newly acquired USGS DEM.

The source relief texture is an elevation colour map: its blue/green depressions are **not water**. The ordinary surface terrain uses neutral grey rock. The original colours are available only through `topography-exhibit.glb`, explicitly a data-style exhibit. No map legend or elevation calibration is invented.

The supplied globe texture is visibly colour-enhanced. It is retained as an optional enhanced map, with its original attribution, but is not described as naked-eye colour. The default globe retains the repository's neutral Solar System Scope reconstruction. Neither appearance is declared a calibrated natural-colour measurement. The topology model is authored/exported with Blender, using rough nonmetallic surface materials, no atmosphere shell and no clouds.

## Rebuild

Run `blender -b --threads 2 --python build_mercury_assets.py -- UPLOAD_DIRECTORY OUTPUT_DIRECTORY` within the repository layout. The uploaded archive supplies enhanced colour and normal maps; the existing credited `assets/astronomy/2k_mercury.jpg` supplies the default map. Editable packed `.blend` files accompany both GLBs.
