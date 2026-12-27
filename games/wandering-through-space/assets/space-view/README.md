# Space view v168

## Integration

```js
import {createSpaceView} from '../../src/space-view-v168.mjs';
const sky = createSpaceView({scene, camera, mobile, software});
// After the final camera transform and projection update each frame:
sky.update({
  observerKm: mission.astraNavigation.position,
  unixMs: missionEpochMs + elapsedSeconds * 1000,
  orientation: eclipticToStationQuaternion,
  starVisibility: 0.82
});
// Use the uploaded planet asset's equirectangular map, when ready:
await sky.setPlanetAssets({earth: {map: earthSurfaceUrl, cloudMap: earthCloudUrl,
  cloudOpacity: 0.6, source: earthSourceDescription}});
// When releasing the owning view:
sky.dispose();
```

`orientation` maps the game's heliocentric ecliptic X,Z,-Y vectors **into** the current scene. It is identity in an inertial scene, or the inverse station attitude in a station-local scene. The API never moves the camera or changes controls, FOV, navigation position, player ownership, or simulation time. Local metre-scale movement inside the station does not alter solar-system coordinates appreciably.

Hide the legacy `bg.world`, `Fictional field stars`, `Illustrative thin atmospheric rim`, and `Illustrative local stellar light` in `carrier-art-v124-dock.mjs`. The current carrier setup places that legacy world at `[20,-130,-240]`, which is a decorative backdrop unrelated to navigation. The new observer must be the same position array advanced by the navigation controller. Hook after `frameCarrierView`/the final `cameraFrame` projection update, and dispose when the view is released.

### Rendering and performance

- Sun, all eight planets, Moon and Pluto use the existing approximate ephemeris. The Sun is at the common light origin; each body's dayside faces that origin.
- Apparent radius is `asin(radius / range)`, with no arbitrary enlargement. Far-away planets can be sub-pixel objects. Navigation instruments, rather than enlarged false globes, should identify distant destinations.
- The WebGL renderer ray-intersects an oblate ellipsoid through the real camera projection. Its fragments use far depth so a nearby planet cannot clip through station walls. Per-body screen bounds limit fragment work. Closer bodies composite after more distant bodies. Ring annuli and their planetary shadow are evaluated in the same body frame.
- The software renderer receives textured 24×16 spheres, vertex solar illumination and basic ring geometry because the current CPU rasterizer does not execute custom shaders. It preserves directions and angular sizes; it omits volumetric/cloud shading and the analytic ring shadow. Very low-altitude CPU views should hand off to the body's surface scene to avoid metre-scale depth overlap.
- Existing HYG v4.1 catalogue loading, magnitude filtering and attribution are reused (2,865 stars on desktop; 1,141 in the existing mobile cut). Stars do not twinkle in vacuum. No random replacement catalogue is generated on failure.
- Full resource disposal, stale texture-load protection, texture sharing and a non-throwing map-load error field are included.

## Scientific sources and limits

1. NASA/JPL Solar System Dynamics, **Approximate Positions of the Planets**: https://ssd.jpl.nasa.gov/planets/approx_pos.html — Keplerian approximations, stated fit intervals and errors, and J2000 equatorial/ecliptic rotation. This module corrects the catalogue-to-navigation obliquity transform; it does not claim Horizons precision.
2. NASA, **Where are the stars?**: https://science.nasa.gov/blogs/earth-matters/2011/09/28/where-are-the-stars/ — star visibility depends on exposure relative to bright nearby objects. The default star brightness is a display exposure choice.
3. NASA GSFC, **Cosmicopia — Can You See Stars in Space?**: https://science.gsfc.nasa.gov/attic/cosmicopia.gsfc.nasa.gov/qa_star.html — no atmospheric twinkling in space; contrast explains absent stars in many spacecraft photographs.
4. Existing HYG database source, David Nash / Astronexus, CC BY-SA 4.0: https://github.com/astronexus/HYG-Database/tree/3bf37f4b2d5460e1278286320d1d62fab9b493c1/hyg

The stellar positions are fixed J2000 directions. Proper motion, parallax from interstellar travel, aberration and light-time corrections are not modelled. Planetary spin phase and pole azimuth follow the existing game model and are illustrative; the obliquity and approximate rotation periods are retained. Ring annuli are representative silhouettes, not measured opacity maps. Weather imagery is static or simulated, never a live forecast. The default Venus orbital map shows its opaque clouds, rather than a visible rocky surface through those clouds.

## Uploaded point cloud inspection

`need_some_space.glb` contains one unlit **50,000-point** coloured point cloud, with no textures or animations. It is not a station hull and does not contain an identifiable RA/Dec catalogue in its metadata. Consequently it is not used to replace the measured star field.

Embedded attribution: **Need some space?**, Loïc Norgeot, https://sketchfab.com/3d-models/need-some-space-d6521362b37b48e3a82bce4911409303 , CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . The supplied original remains unchanged.

## Validation

`node assets/space-view/validate-space-view.mjs` checks physical phase, angular size, the J2000-to-ecliptic star transform, behind-camera bounds, all 11 bodies, unchanged camera matrices, CPU fallback geometry and disposal. Syntax and Node tests passed. Browser shader compilation still requires the parent integration test: the local Chromium launcher exists but its underlying executable is missing in this environment.
