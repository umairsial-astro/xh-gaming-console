# Jupiter asset and atmospheric reference

## Delivered model

`jupiter.glb` derives from the user's `realistic-jupiter.zip`. Its original
8,002-vertex sphere and UV layout are retained. The equatorial radius is one;
the polar radius is 0.9351256. The export is Y-up and has no baked axial tilt.
`Jupiter_Cloud_Deck` is the visible atmospheric body, **not solid ground**.
Keep this mesh visible when toggling optional weather overlays.

The supplied 4096 × 2048 colour image is resized to 2048 × 1024. It contains
bands, small storm ovals and the Great Red Spot. Its observation epoch,
longitude calibration, author and license were not supplied. Do not attribute
it to NASA solely because the science references below are NASA sources.
The auxiliary supplied bump image is preserved at 2K but does not displace
the cloud ellipsoid into rocky terrain.

The three ring annuli use the reference radial ranges and very low alpha
values recorded in the profile. They should be difficult to see. This is a
simple optical-depth approximation, without a dust-scattering phase function
or volumetric halo. It does not reproduce Saturn-like bright rings.

`jupiter.blend` contains the editable meshes, materials and packed textures.
Rebuild with Blender 4.3 or later:

```bash
blender --background --threads 2 --python build_jupiter_assets.py -- realistic-jupiter.zip output_directory
```

## Scientific reference and implementation boundaries

NASA's fact sheet gives the reference radii as 71,492 km equatorial and
66,854 km polar, with a 69,911 km volumetric mean. Rotation is 9.925 hours
and axial obliquity 3.13°. The profile's gravity of 25.92 m/s² is the **mean
gravitational acceleration at one bar**; the effective equatorial acceleration
is separately recorded as 23.12 m/s². The atmospheric reference values are
165 K at one bar and 112 K at 0.1 bar. Broad zonal-wind envelopes are
150 m/s below 30° latitude and 40 m/s above it.
[NASA Jupiter fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html)

The visible bands are clouds within a hydrogen/helium atmosphere. The Great
Red Spot, small vortices and polar cyclones are atmospheric features. There
is no accessible rocky surface or regolith. The atmospheric composition and
cloud-layer names in the profile are reference descriptions, not resolved
chemistry or fluid dynamics.
[NASA Jupiter facts](https://science.nasa.gov/jupiter/jupiter-facts/)

`sampleWeather()` supplies a smooth, deterministic **representative simulation**
between 0.1 and one bar. Latitude-dependent jets and one display vortex stay
inside the stated envelope. Temperature interpolation, vortex placement and
temporal waves are illustrative. The Great Red Spot's longitude is only a
location in the uploaded texture; it is not a current System III coordinate.
Precipitation is not modeled at depth. No ground rain, mountains or surface
collider is provided. Winds at depth are a different field from cloud-level
winds; Juno's gravity analysis is a reference, not a velocity grid bundled here.
[NASA/JPL deep wind structure](https://www.nasa.gov/missions/juno/nasas-juno-finds-jupiters-winds-penetrate-in-cylindrical-layers/)

Ring radial ranges and normal optical depths are recorded individually in
the module, including the halo metadata. The main ring lies between
123,000 and 128,940 km, with a reference optical depth of 5 × 10⁻⁶.
[NASA ring fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupringfact.html)

## Map reference

The Hubble OPAL cylindrical map `heic1522a` was observed on 19 January 2015,
02:00–12:30 UT. It is 3600 × 1598 pixels and credits NASA, ESA, A. Simon,
M. Wong and G. Orton. The existing game already contains its separately
credited derivative. This source supports the map-reference entry and is
**not** evidence that the uploaded image is the same product.
[ESA/Hubble OPAL map](https://esahubble.org/images/heic1522a/)

## Credits

- Uploaded FBX and two images: user-supplied archive; external author and
  license unspecified.
- Browser normalization, dielectric material, optimization and ring annuli:
  X HORIZON project derivative work.
- Scientific references: NASA/GSFC, NASA/JPL and NASA/ESA Hubble as linked above.

This directory contains no music or audio.
