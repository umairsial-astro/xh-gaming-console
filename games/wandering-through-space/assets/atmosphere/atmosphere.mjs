/** ASTRA atmosphere assets: standalone, engine-independent browser helpers.
 * No runtime network services or third-party modules. Display RGB is artistic.
 */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

export function chooseTier({ maxTextureSize = 2048, deviceMemory = 4, reducedData = false } = {}) {
  return reducedData || deviceMemory < 4 || maxTextureSize < 2048 ? 'mobile' : 'desktop';
}

/** No universal sky brightness, real radiance or calibrated photometry is implied. */
export function lightingState(world, { sunElevation = 30, observer = 'low', exposure = 1, starExposure = 1, cloudOcclusion = 0, allowDayStars = false } = {}) {
  if (!Number.isFinite(sunElevation) || !Number.isFinite(exposure) || !Number.isFinite(starExposure)) throw new TypeError('Finite solar angle and exposures are required');
  if (!['low', 'high'].includes(observer)) throw new RangeError('observer must be low or high');
  const day = smooth(-6, 12, sunElevation);
  const twilight = (1 - smooth(0, 15, Math.abs(sunElevation))) * (1 - .45 * day);
  const opaque = observer === 'low' && world.surface_stars_occluded;
  const night = 1 - smooth(-12, -2, sunElevation);
  const stars = opaque ? 0 : clamp(starExposure) * (allowDayStars ? 1 : night) * (1 - clamp(cloudOcclusion));
  const direct = Math.max(0, Math.sin(clamp(sunElevation, -90, 90) * Math.PI / 180));
  return Object.freeze({
    dayWeight: day, twilightWeight: twilight,
    exposure: clamp(exposure, 0, 4), starGain: stars, starsOccluded: opaque,
    ambientGain: world.ordinary_atmosphere ? .65 * day : 0,
    directGain: direct * (opaque ? .2 : 1),
    crispSunAllowed: !opaque,
    ordinaryScattering: !!world.horizon_scattering_enabled,
    cloudLayers: observer === 'high' ? [] : world.cloud_layers,
    surfaceAllowed: !!world.walkable_ground,
  });
}

/** An explicit emitter policy prevents wind-driven dust on airless bodies. */
export function particlePolicy(world, kind, { contactEvent = false } = {}) {
  const enabled = Boolean(world.particles[kind]) && (kind !== 'ballistic_contact_dust' || contactEvent);
  return Object.freeze({ enabled, windCoupled: enabled && kind !== 'ballistic_contact_dust' && !!world.ordinary_atmosphere,
    ballistic: enabled && kind === 'ballistic_contact_dust', maxLifetimeSeconds: kind === 'ballistic_contact_dust' ? 4 : 10 });
}

export function panoramaUV([x, y, z]) {
  const length = Math.hypot(x, y, z);
  if (!Number.isFinite(length) || length === 0) throw new TypeError('Nonzero finite direction required');
  return [Math.atan2(x, z) / (2 * Math.PI) + .5, .5 - Math.asin(clamp(y / length, -1, 1)) / Math.PI];
}

export function assetURL(base, path) {
  if (typeof path !== 'string' || path.startsWith('/') || path.split('/').includes('..') || /^[a-z]+:/i.test(path)) throw new TypeError('Pack-relative asset path required');
  const directory = new URL(base, globalThis.location?.href || 'http://localhost/');
  if (!directory.pathname.endsWith('/')) directory.pathname += '/';
  return new URL(path, directory);
}

async function json(base, path, signal) {
  const response = await fetch(assetURL(base, path), { signal });
  if (!response.ok) throw new Error(`Cannot load ${path}: HTTP ${response.status}`);
  return response.json();
}

/** Select exactly two sky maps for one observer context, optional stars, and limited clouds.
 * Call dispose() when replacing a pack; close ImageBitmaps after upload if your renderer
 * owns the GPU copies. Upload color textures as sRGB and data LUTs as linear bytes.
 */
export async function loadAtmosphere(base, worldId, { tier = 'mobile', observer = 'low', includeStars = true, signal } = {}) {
  if (!['mobile', 'desktop'].includes(tier)) throw new RangeError('Unknown asset tier');
  if (!['low', 'high'].includes(observer)) throw new RangeError('Unknown observer context');
  const [manifest, presets] = await Promise.all([json(base, 'manifest.json', signal), json(base, 'presets.json', signal)]);
  const world = presets.worlds.find(x => x.id === worldId);
  if (!world) throw new RangeError(`Unknown world ${worldId}`);
  const paths = [world.panoramas[observer].day[tier], world.panoramas[observer].twilight[tier], world.lighting_ramp, 'luts/scattering-phase.png'];
  if (includeStars && !(observer === 'low' && world.surface_stars_occluded)) paths.push(`panoramas/synthetic-stars-${tier}.webp`);
  const cloudLayers = observer === 'low' ? world.cloud_layers.slice(0, manifest.tiers[tier].max_cloud_layers) : [];
  for (const layer of cloudLayers) paths.push(`layers/${layer.map}-${tier}.webp`);
  const selected = [...new Set(paths)].map(path => {
    const entry = manifest.assets.find(x => x.path === path);
    if (!entry) throw new Error(`Manifest has no record for ${path}`);
    return entry;
  });
  const textures = new Map();
  try {
    const settled = await Promise.allSettled(selected.map(async asset => {
      const response = await fetch(assetURL(base, asset.path), { signal });
      if (!response.ok) throw new Error(`Cannot load ${asset.path}: HTTP ${response.status}`);
      const blob = await response.blob();
      const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
      textures.set(asset.path, bitmap);
    }));
    const failure = settled.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
  } catch (error) {
    for (const bitmap of textures.values()) bitmap.close();
    throw error;
  }
  return { world, manifest, tier, observer, cloudLayers, textures,
    downloadBytes: selected.reduce((sum, item) => sum + item.bytes, 0),
    gpuRGBA8Bytes: selected.reduce((sum, item) => sum + item.gpu_rgba8_bytes, 0),
    dispose() { for (const bitmap of textures.values()) bitmap.close(); textures.clear(); } };
}
