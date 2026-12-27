# Saturn assets and reference data

## Included assets

- `saturn.glb`: normalized oblate Saturn with an **opaque cloud deck**, reflective transparent rings and a separate illustrative north-polar jet. Equatorial radius is 1; polar radius is 54364/60268. Export is glTF Y-up. Neither axial tilt nor an arbitrary viewing tilt is baked. Runtime applies the physical axial tilt once.
- `saturn.blend`: editable source, packed textures, independent optional moon models, preview camera and inspection lights. Lighting is for asset review, not a physical radiometric exposure.
- `saturn-clouds-2k.jpg`: supplied `8k_saturn..jpg`, actually 4096 × 2048 at source, reduced to 2048 × 1024. Source longitude convention, epoch and calibrated radiometry are unverified.
- `saturn-rings-radial-2k.png`: newly reconstructed radial opacity/appearance texture. Published radial limits guide the shape. Fine stripes and radial interpolation are illustrative, not measured occultation samples.
- `moons/` and `moons.json`: 20 named supplied moon meshes, individually normalized, with available supplied color maps reduced to 2K. No source orbital pivots, phases or animations survive. These are optional assets, not the total inventory of known Saturnian satellites.

## Scientific references

NASA/NSSDCA, **Saturn Fact Sheet** (updated 18 March 2025):
https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html

Used for the reference oblate shape, rotation, tilt, composition, temperatures at 1 and 0.1 bar and broad latitude-dependent wind envelopes. `gravityMps2` is explicitly the sheet's mean gravitational acceleration at 1 bar; the different effective equatorial acceleration is a separate field. Temperature and pressure describe atmospheric reference levels, never a ground surface.

NASA, **Saturn Facts**:
https://science.nasa.gov/saturn/facts/

Used for physical context and appearance: Saturn lacks a solid accessible landing surface; its visible bands are clouds. The overview quotes equatorial winds reaching 500 m/s, while the detailed fact sheet lists the narrower broad reference envelopes. The visual scenario uses the latter and is never labeled live weather.

NASA Planetary Data System, Ring-Moon Systems Node, **Vital Statistics for Saturn's Rings and Inner Satellites**:
https://pds-rings.seti.org/saturn/saturn_tables.html

Used for main ring boundaries, Encke and Keeler gaps and representative optical-depth ranges. The radial profile uses normal-incidence alpha = 1 − exp(−tau); this is an approximation, not a full angle-dependent scattering model. The Cassini Division remains sparsely populated rather than an entirely empty black region. Very faint outer G/E/Phoebe rings are documented but omitted from the compact main mesh because flat bright discs would misrepresent them. F-ring clumps, eccentricity, spokes and density-wave evolution are not solved.

NASA/NSSDCA, **Saturnian Satellite Fact Sheet**:
https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturniansatfact.html

Used for reference moon semiaxes. Major uploaded spherical meshes are adjusted to these axis ratios. Other uploaded irregular forms remain illustrative; they are not certified spacecraft shape models. Model north/prime meridian, map projection registration and orbital phase remain unverified. Titan's supplied map is a surface interpretation, not its normal visible-light haze-covered appearance.

NASA/Cassini, **Saturn's Hexagon in Motion**:
https://science.nasa.gov/mission/cassini/science/saturn/hexagon-in-motion/

Reference for a north-polar sixfold atmospheric wave. The small, separate translucent wave mesh is a qualitative reconstruction near 78° N, not a georeferenced map or current storm polygon. Weather toggling may hide this layer; it must **never hide the main opaque cloud deck**.

## Upload provenance and limits

The user supplied `saturn-20-major-moons-8k.zip`. Its GLB metadata says only “Saturn system”; no author or license declaration was included. Supplied texture authorship is not inferred from NASA reference links. A Titan texture filename includes “mapperpro”, but that alone does not establish authorship or a license. Original user files are not modified.

The source GLB did not bind the separate Saturn cloud texture to its sphere. It contained exaggerated/emissive colored ring point layers, a dense inflated atmosphere, a 26.73° axial-tilt hierarchy, an additional viewing tilt, and unregistered orbital animations. This export replaces the point rings, removes those transforms and animations, and uses only diffuse/reflected materials. Optional moon assets retain their supplied shapes and available maps, with explicit uncertainty metadata.

The weather module supplies pressure-level temperatures, composition, east/north wind vectors and a smooth bounded visual wind field. It is not a GCM, ephemeris, live satellite feed, measured velocity raster or terrain model. No Saturn landing terrain is supplied because none is physically appropriate.

## Rebuild

Requires Blender 4.3 or later, no third-party Python packages. Run from any directory:

```sh
blender --background --threads 2 --python /path/to/build_saturn.py -- --source /path/to/saturn-20-major-moons-8k.zip --output /path/to/saturn --render
```

An already extracted archive directory also works. The script safely extracts the archive, normalizes meshes, reduces textures, exports all GLBs, packs the editable blend, writes moon/size metadata, and optionally renders a preview. It does not fetch remote files or rely on this workspace's paths.
