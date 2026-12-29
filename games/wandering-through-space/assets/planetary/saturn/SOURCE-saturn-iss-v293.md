# Saturn: observed 2011 Cassini ISS atmospheric reference (source-only candidate)

This optional future reference texture is not loaded by the game. Existing Saturn cloud deck, ring, scale, aerodynamic reference labels, camera and game states remain exactly unchanged. The supplied full globe's cloud artwork has unverified longitude, epoch, radiometry and authorship. This scientific historical source cannot silently replace it, because it contains large actual missing-data bands. It is suitable for a separately selected, labeled source observation. No live weather, landable terrain, actual current appearance, physical orbit or spacecraft operation is asserted. An oblate game reference with historical source latitude/longitude is tested only in the source-only native render fixture.

## Primary source and permissions

- Li, Liming; West, Robert; Jiang, Xun; Knowles, Benjamin (2023), Cassini ISS Global Maps of Jupiter and Saturn, NASA PDS, DOI `10.17189/rkkb-6y30`. [Certified archive](https://atmos.nmsu.edu/data_and_services/atmospheres_data/Cassini/sat_global_map.html), [registered DOI rights](https://api.datacite.org/dois/10.17189/rkkb-6y30). Rights explicitly CC0-1.0 Universal, and U.S. Government work. Cassini NASA/ESA/ASI mission; derived scientific map authors above. No NASA endorsement.
- [Exact original scientific FITS](https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/data_derived/Cassini_ISS_RGB_Saturn_global_color_map_original.fits), [PDS XML](https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/data_derived/Cassini_ISS_RGB_Saturn_global_color_map_original.xml), [matching annotated browse for orientation verification only](https://atmos.nmsu.edu/PDS/data/PDS4/co_iss_global-maps/browse/Browse_Cassini_ISS_RGB_Saturn_global_color_map_original.png).
- Wang, X. et al. (2025), *Multi-wavelength global maps of Jupiter and Saturn using Cassini imaging system data*, Scientific Data, DOI `10.1038/s41597-025-04392-3`. [Description/methods](https://pmc.ncbi.nlm.nih.gov/articles/PMC11723921/). This separate article is CC BY-NC-ND; no article image or figure is used to generate either texture. Source scientific FITS data has its own CC0 DOI rights.

## Source and orientation validation

Actual 2011-08-11 03:05:09.695–11:40:11.412 UTC. 15 observations across RED647/GRN568/BL1 463nm, five images per channel, 161 km/pixel stated observation resolution. Nominal 0.1° map postings are not spatial accuracy. Historical original RGB mosaic, not enhanced-contrast variant. Fits array has 3601×1801×3 single precision values, explicit duplicated longitude endpoint. Real finite non-zero RGB 5,340,283 of 6,485,401 (82.343% rectangular angular grid, not surface-area percentage). All valid RGB values are integers [190..255,172..238,137..197]. Actual literal RGB-zero gaps, in addition to metadata invalid code -999.9. No new data, RGB adjustment, contrast, interpolation or gap fill.

**Important source metadata discrepancy:** FITS `LAT_C='-90:0.1:90'` and display direction metadata imply opposite array order; raw data and same official PDS browse prove row 0 is north. Independent nearest-array mapping vs the annotated browse's actual map rectangle [y175:613, x205:1079], interior valid mask agreement 99.086%; valid RGB MAE 0.774 (raw unflipped), 1.405 mirrored east/west, 4.278 vertically flipped. Author description confirms ring shadow is south. All-longitude observed gap intervals: northern pole +79..+90°, southern pole −90..−82.1°, equator −0.6..+0.2°, southern shadow −17.1..−5.4°. Outputs north-up, east longitude 0→360 left→right (=source west360→0), planetocentric latitude. The source uses 60268×60268×54364 km reference axes; the separate normalized test globe uses the correct ellipsoidal ray radius as a function of planetocentric latitude, not scaled spherical UVs. A source product correction should not be mistaken for measured absolute accuracy.

## Reproduction and native proof

Download the exact FITS and browse above to an isolated folder. Run:

```sh
python asset-tools/rebuild-saturn-iss-v293.py original.fits original.png assets/planetary/saturn
node --test tests/saturn-iss-source-v293.test.mjs
```

Script validates exact input SHA, declared dimensions, data orientation using official browse, actual sample validity and byte-exact lossless WebP decode. Source pixels at output grid centers are exact observed data, no interpolation. Slate [38,43,53] explicitly marks source withheld. High1800×900 0.2° output 933,736 bytes; low900×450 0.4° 277,362 bytes. Output RGB hashes/coordinates and exact source metadata in PROVENANCE-saturn-iss-v293.json. Native source-only existing CPU guide renderer verifies six directions×two tiers: true independent source UV and oblate radius, native observed center within 2 RGB levels, exactly slate for southern shadow and both poles. No physical hardware or GPU performance claim. Existing ring map and default orbital texture are intentionally unaffected; no runtime glue or route test because source-only candidate does not alter runtime. Raw FITS and annotated browse are not vendored.
