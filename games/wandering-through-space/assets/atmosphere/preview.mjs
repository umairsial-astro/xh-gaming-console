// Standalone review UI; it never changes game state or starts animation/audio.
const $ = id => document.getElementById(id);
const fmt = n => n >= 1048576 ? `${(n / 1048576).toFixed(2)} MiB` : `${(n / 1024).toFixed(1)} KiB`;
const clamp = x => Math.min(1, Math.max(0, x));
const canvas = $('sky'), ctx = canvas.getContext('2d');
let manifest, worlds, profile, currentImages, request = 0, page = 0;
const PAGE_SIZE = 12;

function report(error) { $('error').hidden = false; $('error').textContent = error.message || String(error); }
function image(path) {
  return new Promise((resolve, reject) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => resolve(im); im.onerror = () => reject(new Error(`Texture could not load: ${path}`));
    im.src = new URL(path, import.meta.url).href;
  });
}
function addText(parent, tag, text, className = '') {
  const el = document.createElement(tag); el.textContent = text; el.className = className; parent.append(el); return el;
}
function drawWrapped(im, alpha = 1, topHalf = true) {
  if (!im || alpha <= 0) return;
  const shift = ((Number($('yaw').value) / 360 + 1) % 1) * canvas.width;
  ctx.globalAlpha = alpha;
  for (const x of [-shift, canvas.width - shift]) {
    ctx.drawImage(im, 0, 0, im.width, topHalf ? im.height / 2 : im.height, x, 0, canvas.width, canvas.height);
  }
}
function draw() {
  if (!currentImages || !profile || !ctx) return;
  const altitude = Number($('sun').value), day = clamp((altitude + 6) / 18);
  const smoothDay = day * day * (3 - 2 * day);
  const twilight = (1 - smoothDay) * Math.exp(-(((altitude + 2) / 8) ** 2));
  $('sun-label').textContent = `${altitude}°`; $('yaw-label').textContent = `${$('yaw').value}°`;
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'lighter';
  drawWrapped(currentImages.day, smoothDay);
  drawWrapped(currentImages.twilight, twilight);
  const allowed = profile.star_rules[`${$('observer').value}_observer_allowed`];
  const starGain = $('stars').checked && allowed ? clamp((-altitude - 6) / 12) * .85 : 0;
  drawWrapped(currentImages.stars, starGain);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  const kind = altitude > 12 ? 'day' : altitude >= -12 ? 'twilight blend' : 'night';
  $('sky-status').textContent = `${kind} · ${currentImages.day.width} × ${currentImages.day.height} source · stars ${starGain > 0 ? 'visible, synthetic' : allowed ? 'exposure suppressed' : 'occluded by haze'}`;
}
async function chooseWorld() {
  const ticket = ++request;
  profile = worlds.find(w => w.id === $('world').value);
  if (!profile) return;
  $('loading').hidden = false; $('error').hidden = true;
  const tier = $('quality').value, observer = $('observer').value;
  const paths = profile.panoramas[observer];
  $('world-title').textContent = profile.label;
  $('world-note').textContent = profile.limitations;
  $('weather').textContent = profile.weather_wind_enabled ? 'Atmospheric' : 'No atmospheric weather';
  $('cloud-count').textContent = String(profile.cloud_layers.length);
  $('viewpoint').textContent = profile.walkable_ground ? observer === 'low' ? 'Surface context' : 'Above-haze concept' : 'Atmospheric only';
  $('sky-download').href = paths.day[tier];
  $('ramp').src = profile.lighting_ramp;
  const layerRoot = $('layers'); layerRoot.replaceChildren();
  if (!profile.cloud_layers.length) addText(layerRoot, 'div', 'This world has no ordinary atmospheric clouds. Local contact dust is ballistic.', 'empty');
  for (const layer of profile.cloud_layers) {
    const row = document.createElement('div'); row.className = 'layer';
    const im = document.createElement('img'); im.src = `layers/${layer.map}-${tier}.webp`; im.alt = `${layer.type} opacity map`; im.className = 'checker'; im.decoding = 'async'; row.append(im);
    const text = document.createElement('div'); addText(text, 'strong', layer.type.replaceAll('-', ' '));
    addText(text, 'p', `Relative layer order ${layer.relative_height.toFixed(2)} · authored opacity ${layer.opacity.toFixed(2)}. Formation and motion are illustrative.`); row.append(text); layerRoot.append(row);
  }
  try {
    const [day, twilight, stars] = await Promise.all([image(paths.day[tier]), image(paths.twilight[tier]), image(`panoramas/synthetic-stars-${tier}.webp`)]);
    if (ticket !== request) return;
    currentImages = { day, twilight, stars }; $('loading').hidden = true; draw();
  } catch (error) { if (ticket === request) { $('loading').hidden = true; report(error); } }
}
function filtered() {
  const kind = $('kind').value;
  return manifest.assets.filter(a => kind === 'all' || a.kind === kind || (kind === 'particle' && /particle|sprite|vfx/.test(a.kind)) || (kind === 'lut' && /lut|ramp/.test(a.kind)));
}
function showGallery() {
  const assets = filtered(), pages = Math.max(1, Math.ceil(assets.length / PAGE_SIZE));
  page = Math.min(page, pages - 1); const gallery = $('gallery'); gallery.replaceChildren();
  for (const asset of assets.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)) {
    const card = document.createElement('article'); card.className = 'asset-card';
    const thumb = document.createElement('a'); thumb.href = asset.path; thumb.className = 'thumb';
    const im = document.createElement('img');
    const smaller = asset.path.replace('-desktop.', '-mobile.');
    im.src = manifest.assets.some(a => a.path === smaller) ? smaller : asset.path;
    im.loading = 'lazy'; im.decoding = 'async'; im.alt = asset.path.split('/').pop(); thumb.append(im); card.append(thumb);
    const detail = document.createElement('div'); detail.className = 'asset-info';
    const link = addText(detail, 'a', asset.path.split('/').pop(), 'name'); link.href = asset.path;
    const meta = document.createElement('div'); meta.className = 'asset-meta'; addText(meta, 'span', `${asset.width} × ${asset.height}`); addText(meta, 'span', fmt(asset.bytes)); detail.append(meta);
    card.append(detail); gallery.append(card);
  }
  $('page-status').textContent = `${page + 1} / ${pages} · ${assets.length} assets`;
  $('prev').disabled = page === 0; $('next').disabled = page + 1 >= pages;
}
async function verifyImages() {
  $('check').disabled = true; const failures = []; let passed = 0;
  for (const asset of manifest.assets) {
    try {
      const im = await image(asset.path);
      if (im.naturalWidth !== asset.width || im.naturalHeight !== asset.height) throw new Error('dimension mismatch');
      im.src = ''; passed++;
    } catch (error) { failures.push(`${asset.path}: ${error.message}`); }
    $('check-results').textContent = `Decoded ${passed + failures.length} / ${manifest.assets.length} textures…`;
  }
  $('check-results').textContent = `${passed} / ${manifest.assets.length} textures decoded at their declared dimensions.\n${failures.length ? failures.join('\n') : 'PASS · File loading and dimensions verified in this browser.'}`;
  $('check').disabled = false;
}
async function init() {
  if (location.protocol === 'file:') throw new Error('Serve this folder over HTTP: run python3 -m http.server 8000 from the repository root, then open /games/wandering-through-space/assets/atmosphere/. Browser module and manifest loading require HTTP.');
  const responses = await Promise.all([fetch(new URL('manifest.json', import.meta.url)), fetch(new URL('presets.json', import.meta.url))]);
  if (responses.some(r => !r.ok)) throw new Error('Could not load the manifest or world presets. Check the server root and paths.');
  [manifest, { worlds }] = await Promise.all(responses.map(r => r.json()));
  $('world-count').textContent = worlds.length; $('asset-count').textContent = manifest.asset_count; $('pack-size').textContent = fmt(manifest.total_asset_bytes);
  for (const world of worlds) { const option = document.createElement('option'); option.value = world.id; option.textContent = world.label; $('world').append(option); }
  $('world').disabled = false; $('world').value = 'earth';
  for (const id of ['world', 'observer', 'quality']) $(id).addEventListener('change', chooseWorld);
  for (const id of ['sun', 'yaw', 'stars']) $(id).addEventListener('input', draw);
  $('kind').addEventListener('change', () => { page = 0; showGallery(); });
  $('prev').addEventListener('click', () => { page--; showGallery(); }); $('next').addEventListener('click', () => { page++; showGallery(); });
  $('check').addEventListener('click', verifyImages); $('check').disabled = false; showGallery(); await chooseWorld();
}
init().catch(error => { $('loading').hidden = true; report(error); });
