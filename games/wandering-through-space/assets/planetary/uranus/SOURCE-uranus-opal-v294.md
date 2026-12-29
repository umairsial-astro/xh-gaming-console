# Uranus: HST OPAL 2014 Rotation B historical atmosphere (source-only candidate)

This separately selected future source observation is **not** a replacement for the current full globe. Existing Uranus artwork is of uncertain epoch, source projection and provenance; its runtime, rings, scale, flight/map and saves remain unchanged. Actual historical optical observations cover varied atmospheric bands and north pole; latitude south of −35° planetographic is conservatively withheld. The source data does not model winds, live weather, physical atmosphere/entry, landable terrain, or current global illumination. No imaginary southern pixels.

## Attribution and license

This work used data acquired from NASA/ESA HST, OPAL program (PI Amy Simon, GO13937), archived by STScI, operated by AURA under NASA contract NAS 5-26555. [DOI 10.17909/T9G593](https://doi.org/10.17909/T9G593). Source [OPAL archive & CC BY 4.0 statement](https://archive.stsci.edu/hlsp/opal), [MAST data use policy](https://archive.stsci.edu/publishing/data-use), [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/), [Uranus Cycle22 source](https://archive.stsci.edu/hlsp/opal/opal-uranus-cycle-22). Attribution is required for subsequent redistribution; derivative modification and source credit retained. No endorsement. OPAL approach reference Simon et al. (2015), Wong et al. (2020), linked through the archive. This is our modified, conservative 3-filter visualization, not the archive's contrast-enhanced color preview.

## Scientific reference and source correction

The original HST WFC3/UVIS 2014 Cycle22 Rotation B spans 2014-11-09 05:27–18:55 UT per the exact archive README. Chosen second rotation; README describes cosmic ray contamination in rotation A. The three actual scientific FITS files (F658N red, F547M green, F467M blue) are each 1,045,440 bytes; archive scale coefficients and limb-dimming correction are specified in the exact 2021-updated README. Native mapped grid 721×361, planetographic latitude +90 north to −90 south, east longitude from 0 to 360 left to right, duplicate longitude endpoint exactly identical. Archive nominal 0.5° grid oversamples actual optical data; no claim of mapped resolution beyond observed source. Source navigation ellipsoid equatorial radius25,559km, polar24,973km. The output converts planetographic source latitude to a planetocentric grid with independent exact source coordinate transform; the CPU proof uses the actual oblate ray radius, not a naïvely scaled spherical map.

Orientation independently confirmed against official matching color-preview TIFF, for comparison only. Native raw orientation has 98.55% common mask agreement and RGB-channel correlations 0.979/0.993/0.991; mirror east/west drops green/blue to 0.769/0.748; vertically flipped mask agreement 68.52%. No article/preview pixels used for the derivative. Source 217,430/260,281 all-three-band positive cell centers (83.54% angular-grid fraction, not surface area). South limb brightness becomes unstable and partial below roughly −35°; conservative output masks all below −35° planetographic, despite some finite source samples in unreliable edge/partial coverage. Retained 178,560/259,200 high and 44,640/64,800 low angular cell centers (68.89%). Slate [38,43,53] explicitly means excluded/no robust common source data, not physical night or atmosphere. Northern cap source remains retained, not invented. No inferred backside, no composite from other epochs.

Output uses source calibration luminance (I/F factors), assigned visible R/G/B bands, common sRGB transfer without color balance/contrast or interpolation; all retained values have no >1 clipping. Approximate visible reflectance display, not exact natural color or absolute radiometric exposure. Exact sampled source-derived values, explicit mask and lossless WebP decode revalidated. High 720×360 33,856 bytes; low 360×180 14,930 bytes. No raw science files or preview are bundled. The complete SHA, URLs, calibration, coordinate and coverage metadata are in PROVENANCE-uranus-opal-v294.json.

## Reproduction and native proof

Download three source files exactly as listed in manifest into an isolated input directory. Also download `sourceCalibrationReadme.url` as `readme.txt` and `sourcePreviewOnlyForOrientation.url` as `color-preview.tif`. Then:

```sh
python asset-tools/rebuild-uranus-opal-v294.py source assets/planetary/uranus
node --test tests/uranus-opal-source-v294.test.mjs
```

The script verifies all five exact source SHA256, dimensions, duplicated endpoint, common coverage, independent orientation, output colors, mask and exact lossless decoded RGB. Actual native CPU guide renderer independently tests six azimuth/latitudes per tier on normalized oblate source sphere: UV error <0.0008, observed center within 1 RGB level, exact slate masked south. This fixture only exercises historical source view. No runtime glue/route/mission changes, no physical handset or GPU performance claim.
