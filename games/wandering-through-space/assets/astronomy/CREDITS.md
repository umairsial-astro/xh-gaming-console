# Celestial reference atlas (v105)

This is a reference and visual selection aid, not the ship's navigation, live sky, real spacecraft guidance, or a complete galaxy. The underlying calculations are in astro-catalog-v105.mjs. No external runtime network requests; only a selected image is loaded. No image is presented as the actual view from the fictional crash site.

## Numeric data
- NASA/JPL Solar System Dynamics, Approximate Positions of the Planets, Table 1 (J2000.0 mean ecliptic and equinox; 1800–2050 AD), https://ssd.jpl.nasa.gov/planets/approx_pos.html . Numerical element/rate data and nominal positional errors; this model is approximate and not Horizons. Eight planets; Earth marker is the Earth–Moon barycenter. Orbital curves are reference ellipses at selected epoch, not an integrated trajectory or flight path. The date-only field treats calendar-noon day as TDB JD; no UTC/TDB precision claim. Real AU distances expressed in physical model separately from compressed visual scale and exaggerated symbol size.
- NASA/JPL, Planetary Physical Parameters, https://ssd.jpl.nasa.gov/planets/phys_par.html . Mean planet radius with published uncertainty, mass, equatorial gravity, sidereal orbit periods. For giant planets, equatorial gravity is a reference property, not a landable surface.
- NASA/JPL, Planetary Satellite Physical Parameters, https://ssd.jpl.nasa.gov/sats/phys_par/ . Moon mean radius 1737.4 km and reported uncertainty 0.1 km. No independent lunar position in this release; refers to Earth system barycenter plus physical Moon card.
- Astronomical unit exact definition: IAU 2012 B2, https://www.iau.org/static/resolutions/IAU2012_English.pdf . PC defined from AU and angular measure; light-year from exact c times Julian year. Sun rounded radius reference NASA https://science.nasa.gov/sun/facts/ .

Nearby star catalog is a small selection from NASA Exoplanet Archive's public object overview records, accessed 26 Dec 2026. Use the directly reported Galactic longitude/latitude and measured distance with asymmetric errors; RA/Dec recorded for the static equatorial-sky layer. Overview coordinate observation epoch is **not specified in aggregate view**. No promotion to exact J2000/ICRS epoch-specific positions and no proper-motion correction. Individual source archives report heterogeneous source catalogs; these are reported summary values rather than a homogeneous Gaia release. Numerical consistency check against each listed parallax; no exhaustive galaxy census. Nearby binary A/B marker uses Alpha Cen A coordinate with pair distance. No exoplanet orbital locations, surfaces, weather, or fictional habitability claims.

- Proxima Cen and α Cen A/B: https://exoplanetarchive.ipac.caltech.edu/overview/Proxima
- Barnard's star: https://exoplanetarchive.ipac.caltech.edu/overview/Barnards%20star
- Epsilon Eridani: https://exoplanetarchive.ipac.caltech.edu/overview/eps%20Eri
- GJ 887: https://exoplanetarchive.ipac.caltech.edu/overview/GJ%20887
- Ross 128: https://exoplanetarchive.ipac.caltech.edu/overview/Ross%20128%20b
- GJ 15 A: https://exoplanetarchive.ipac.caltech.edu/overview/GJ%2015
- GJ 1061: https://exoplanetarchive.ipac.caltech.edu/overview/GJ%201061
- Teegarden's star: https://exoplanetarchive.ipac.caltech.edu/overview/teegarden
- Parameter definitions: https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html .
- GJ 411 and GJ 273 intentionally omitted: the Archive aggregate distance and parallax values on their overview pages were inconsistent (not a substitute for an independently verified coherent astrometric solution). Do not quietly invent corrected positional data.

## New image assets
ESA/Hubble licenses published media under CC BY 4.0 https://esahubble.org/public/copyright/ and https://creativecommons.org/licenses/by/4.0/ ; exact original credit visible immediately below selected preview; resize only to WebP q83, no endorsement, logos or synthetic terrain. Source data image dates retained. Original source URLs:

| File | Source image and original URL | Credited creators | Notes |
|---|---|---|---|
| jupiter.webp | [heic1522a](https://esahubble.org/images/heic1522a/), [JPEG](https://cdn.esahubble.org/archives/images/screen/heic1522a.jpg) | NASA, ESA, A. Simon (GSFC), M. Wong (UC Berkeley), and G. Orton (JPL-Caltech) | Hubble OPAL Jan 19 2015 atmospheric mosaic; 1024×454. Poleward coverage ends at ±79.9° (primary paper https://esahubble.org/static/archives/releases/science_papers/heic1522a.pdf ). Not a current weather map, complete globe or solid surface. |
| saturn.webp | [heic1917a](https://esahubble.org/images/heic1917a/), [JPEG](https://cdn.esahubble.org/archives/images/screen/heic1917a.jpg) | NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) | June 20 2019 disk with rings; 1024×650. Not a globe texture. |
| uranus.webp | [heic2113d](https://esahubble.org/images/heic2113d/), [JPEG](https://cdn.esahubble.org/archives/images/large/heic2113d.jpg) | NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team | October 25 2021 disk; 650×650. Not a globe texture. |
| neptune.webp | [heic2113e](https://esahubble.org/images/heic2113e/), [JPEG](https://cdn.esahubble.org/archives/images/large/heic2113e.jpg) | NASA, ESA, A. Simon (Goddard Space Flight Center), and M.H. Wong (University of California, Berkeley) and the OPAL team | September 7 2021 disk; 650×650. Not a globe texture. |
| venus.webp | [PIA00478](https://science.nasa.gov/photojournal/venus-global-view-centered-at-180-degrees/), [JPEG](https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia00/pia00478/PIA00478.jpg?fit=clip&h=800&w=800) | NASA/JPL | Magellan radar-based global-view simulation with gaps filled; 720×720. Visualized surface not optical view or equirectangular data. NASA educational/informational media policy https://www.nasa.gov/nasa-brand-center/images-and-media/; no endorsement. |

## Existing images reused
- Earth Blue Marble December 2004 (existing assets/cinematics/earth.mjs); NASA Earth Observatory MODIS composite. https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/ .
- Mars and Moon existing Astra assets in assets/planets; see that folder's sources.json and README. Mars height-based synthetic color ramp from measured MOLA relief, Moon processed LROC WAC imagery from NASA/GSFC/ASU.

Planet/star symbols, mathematical grids and projection UI authored for this game; symbols are deliberately enlarged and symbolic, not fabricated textures. Mercury imagery not bundled because MESSENGER-specific reuse conditions unresolved for potential non-educational publication. No fake sky stars or actual travel/operational trajectory. 

- Sagittarius A* historical EHT reference: EHT Collaboration, ESO asset eso2208-eht-mwa, https://www.eso.org/public/images/eso2208-eht-mwa/ ; unchanged screensize JPEG https://cdn.eso.org/images/screen/eso2208-eht-mwa.jpg (62,877 bytes, 1280 × 1280, SHA256 43bef2802a78a06ca7dc41089dff623d59da63640a9898c8807f483f9ea84879). CC BY 4.0 via ESO https://www.eso.org/public/copyright/ ; full visible image credit EHT Collaboration. Observations April 2017 at 1.3mm, release 12 May 2022, reconstructed average radio emission, not naked-eye or live. Ring diameter and mass source EHT 2022 Papers I and IV (linked in exhibit). Magnified fixed reference only, no modifications, no agency endorsement; existing fictional cinematic separate.

- Crab pulsar historical detector profile: Fermi LAT Collaboration, Smith et al. (2023), Third Fermi LAT Catalog of Gamma-ray Pulsars, 3PC_ProfileData_20250718.tgz, PSR J0534+2200 GAMMA_LC, GT100_WtCnt and Unc_GT100_WtCnt; original FITS file retained unchanged and exact first 400 of two identical cycles packed LE float32. NASA FSSC public scientific data policy https://fermi.gsfc.nasa.gov/ssc/data/policy/. Catalog/source https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/ and https://fermi.gsfc.nasa.gov/ssc/data/access/lat/3rd_PSR_catalog/3PC_HTML/J0534%2B2200.html. Historical phase-folded weighted detector counts >100 MeV; no present-day phase, absolute power, optical or 3D reconstruction. Source archive SHA256 d06276b7bca78ad06356d2e914208bda07492d8f9b8e561870e6b639af45e713; original member 86,400 bytes SHA256 51411810d7a389496caa9cbcfd42a30d30704e571d86933f5dcb215bee381eb7; exact 3,200-byte derived profile SHA256 9efcbb1b8980c1c5115a97f26c25fc6cd2c1129d6779d8f24c4504abe6e2d5d7.
