# Earth · measured Ruby Beach source patch
Actual 320 × 320 m terrain crop near Ruby Beach, Olympic National Park, Washington, United States. This is not an exact current ocean/water level or weather scene.

- **Elevation:** U.S. Geological Survey 3D Elevation Program (3DEP), WA Olympic Peninsula LiDAR 2017 B17, catalog raster 40916. [Original source GeoTIFF](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/WA_Olympic_Peninsula_Lidar_2017_B17/TIFF/USGS_1M_10_x39y529_WA_Olympic_Peninsula_Lidar_2017_B17.tif), [USGS One Meter Dataset public domain](https://data.usgs.gov/datacatalog/data/USGS%3A77ae0551-c61e-4979-aedd-d797abdcde0e), [3DEP service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). Source NAVD88. Entire crop 100% valid at requested 1 m.
- **Optical imagery:** USDA National Agriculture Imagery Program (NAIP) via USGS National Map, source tile m_4712421_ne_10_1_20170826, raster 207897, acquired 2017-08-26, 1 m GSD. [USGS NAIP public-domain collection](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-aerial-photography-national-agriculture-imagery-program-naip), [NAIP imagery service](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer).
- [NPS Ruby Beach](https://www.nps.gov/places/000/ruby-beach.htm) confirms actual geographic environment; does not establish current physical shoreline or imagery date.

Open US government data, public domain. Derived from exact locked source IDs, crop and reproject to WGS84 UTM10N, 1 m output posting; native 4 m browser mesh interpolated from source (no vertical exaggeration); original orthophoto geometrically paired and JPEG95 exported for browser. Blender editable source, source evidence URLs/checksums, geometry grid and raw crop retained. No invented bathymetry or 3D vegetation: trees, cars, waves and other above-ground appearance in aerial texture are historic photographed detail, not physical scene objects. No extrapolation beyond 320m. The gameplay dry-land guard is conservative hand interpretation; not measured tide/hydrographic boundary. Weather remains representative, non-live.

## Optional hardware High source refinement

The same bundled 1 m historical USGS 3DEP elevation binary (410 kB,
SHA-256 4d6678322a7951ea7315e025187777a697592ff0ddc9698f1cf3c4d69ee5a762;
registered UTM bounds and original archive IDs in manifest) is read only
after an authorized Hardware High Earth survey. Its pixel-centre values
are sampled to a 2 m display mesh over exactly the existing 320 × 320 m
ROI; every common 4 m lattice sample is cross-checked with the original
validated source. This increases 12,800 to 51,200 triangles, not finer source
acquisition or 3D forest objects, water/bathymetry, live imagery, or expanded
coverage. The original historical 1 m NAIP colour and conservative dry guard
are unchanged, with exact native collision for whichever mesh is selected.
Compatibility, hardware Low and Balanced retain the original 4 m GLB and
never request the optional elevation binary; a failed optional source retains
the actual lower-tier source and its correct label.
