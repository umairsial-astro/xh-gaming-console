// Options-only preview. No game state, no media request until this document is opened.
import {assetURL,lightingState,particlePolicy,chooseTier} from './atmosphere.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),base=new URL('./',import.meta.url);
export function worldPreviewPaths(world,tier,observer,includeStars=true){
 if(!['mobile','desktop'].includes(tier)||!['low','high'].includes(observer))throw Error('Invalid atmosphere context');
 const pair=world.panoramas[observer],day=pair.day[tier],twilight=pair.twilight[tier];
 const paths=new Set([day,twilight,world.lighting_ramp]);
 const stars=includeStars && !(observer==='low'&&world.surface_stars_occluded)?'panoramas/synthetic-stars-'+tier+'.webp':null;
 if(stars)paths.add(stars);
 if(world.ordinary_atmosphere)paths.add('luts/scattering-phase.png');
 if(observer==='low')for(const layer of world.cloud_layers)paths.add('layers/'+layer.map+'-'+tier+'.webp');
 // Particle reference masks are not weather emitters: airless previews explicitly show
 // only local material-contact dust; no wind. Giant profiles do not claim terrain.
 if(particlePolicy(world,'atmospheric_dust').enabled){paths.add('particles/dust-soft-density.webp');paths.add('particles/dust-puff-art-'+tier+'.webp');}
 if(particlePolicy(world,'ballistic_contact_dust',{contactEvent:true}).enabled)paths.add('particles/ballistic-grain-density.webp');
 if(particlePolicy(world,'storm_wisps').enabled)paths.add('particles/storm-wisp-density.webp');
 if(particlePolicy(world,'ice_grains').enabled)paths.add('particles/ice-grain-density.webp');
 return {paths:[...paths],day,twilight,stars};
}
export async function loadWorldPreview(world,tier,observer,manifest,{fetcher=globalThis.fetch,decoder=globalThis.createImageBitmap,signal,includeStars=true}={}){
 const selection=worldPreviewPaths(world,tier,observer,includeStars),textures=new Map();
 const rows=selection.paths.map(path=>{const asset=manifest.assets.find(a=>a.path===path);if(!asset)throw Error('No source record: '+path);return asset;});
 try{
  const all=await Promise.allSettled(rows.map(async a=>{
   if(signal?.aborted)throw Error('Cancelled');
   const r=await fetcher(assetURL(base,a.path),{signal});if(!r.ok)throw Error('Could not load '+a.path+' ('+r.status+')');
   const bitmap=await decoder(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
   if(signal?.aborted||bitmap.width!==a.width||bitmap.height!==a.height){bitmap.close?.();throw Error(signal?.aborted?'Cancelled':'Source image dimensions mismatch: '+a.path);}
   textures.set(a.path,bitmap);
  }));
  const rejected=all.find(r=>r.status==='rejected');if(rejected)throw rejected.reason;
  return {world,tier,observer,selection,textures,rows,bytes:rows.reduce((n,a)=>n+a.bytes,0),dispose(){for(const im of textures.values())im.close?.();textures.clear();}};
 }catch(e){for(const im of textures.values())im.close?.();textures.clear();throw e;}
}
const fmt=n=>(n/1024).toFixed(1)+' KiB';
export async function startPreview(doc=document){
 const $=id=>doc.getElementById(id),canvas=$('sky'),ctx=canvas.getContext('2d');let metadata,worlds,current=null,controller=null,generation=0;
 const error=e=>{$('error').hidden=false;$('error').textContent=e.message||String(e);$('status').textContent='Preview not loaded';};
 const json=async p=>{let r=await fetch(assetURL(base,p));if(!r.ok)throw Error('Could not load '+p);return r.json();};
 const wrapped=(im,alpha)=>{if(!im||alpha<=0)return;let shift=((Number($('yaw').value)/360+1)%1)*canvas.width;ctx.globalAlpha=alpha;for(let x of [-shift,canvas.width-shift])ctx.drawImage(im,0,0,im.width,im.height/2,x,0,canvas.width,canvas.height);};
 function draw(){
  $('sun-value').textContent=$('sun').value+'°';$('yaw-value').textContent=$('yaw').value+'°';if(!current)return;
  const L=lightingState(current.world,{sunElevation:Number($('sun').value),observer:current.observer,starExposure:$('stars').checked?1:0});
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#010103';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='lighter';
  wrapped(current.textures.get(current.selection.day),L.dayWeight);wrapped(current.textures.get(current.selection.twilight),L.twilightWeight);
  wrapped(current.textures.get(current.selection.stars),L.starGain*.85);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
 }
 function cards(){
  const root=$('textures');root.replaceChildren();
  if(!current)return;
  for(const a of current.rows){if(a.path===current.selection.day||a.path===current.selection.twilight)continue;let im=current.textures.get(a.path),card=doc.createElement('article'),c=doc.createElement('canvas');card.className='card';
   c.width=240;c.height=100;c.setAttribute('role','img');c.setAttribute('aria-label',a.id.replaceAll('-',' '));
   let g=c.getContext('2d'),scale=Math.min(c.width/im.width,c.height/im.height);g.drawImage(im,(c.width-im.width*scale)/2,(c.height-im.height*scale)/2,im.width*scale,im.height*scale);
   const title=doc.createElement('strong');title.textContent=a.path.split('/').at(-1);let p=doc.createElement('span');p.textContent=a.kind+' · '+a.width+'×'+a.height+' · '+fmt(a.bytes)+' · authored';card.append(c,title,p);root.append(card);
  }
 }
 async function select(){
  const id=++generation;controller?.abort();controller=new AbortController();current?.dispose();current=null;$('textures').replaceChildren();$('error').hidden=true;ctx.fillStyle='#010103';ctx.fillRect(0,0,canvas.width,canvas.height);
  const w=worlds.find(a=>a.id===$('world').value);if(!w)return;
  $('world-title').textContent=w.label;$('status').textContent='Loading selected world only…';$('note').textContent=w.limitations;
  $('rules').textContent=(w.walkable_ground?'Rocky/solid reference context (not playable terrain here)':'Atmospheric/cloud-top concept only; no walkable ground')+' · '+(w.ordinary_atmosphere?'Atmosphere reference':'Airless visible-sky reference, no ordinary wind or atmosphere')+' · Star maps synthetic, never navigation.';
  try{const got=await loadWorldPreview(w,$('tier').value,$('observer').value,metadata,{signal:controller.signal});if(id!==generation){got.dispose();return;}current=got;$('status').textContent=got.rows.length+' selected maps · '+fmt(got.bytes);draw();cards();}catch(e){if(id===generation)error(e);}
 }
 try{[metadata,{worlds}]=await Promise.all([json('manifest.json'),json('presets.json')]);for(let w of worlds){const o=doc.createElement('option');o.value=w.id;o.textContent=w.label;$('world').append(o);}
  $('world').disabled=false;$('world').value='mars';$('tier').value=chooseTier({deviceMemory:globalThis.navigator?.deviceMemory||4,reducedData:globalThis.navigator?.connection?.saveData===true,maxTextureSize:globalThis.innerWidth<780?1024:2048});
  for(let id of ['world','tier','observer'])$(id).addEventListener('change',select);for(let id of ['stars','sun','yaw'])$(id).addEventListener('input',draw);
  globalThis.addEventListener?.('pagehide',()=>{controller?.abort();current?.dispose();},{once:true});await select();
 }catch(e){error(e);}
}
if(typeof document!=='undefined'){if(new URLSearchParams(location.search).get('embedded')==='1')document.documentElement.dataset.embedded='true';startPreview(document);}
