// Read-only presentation of the already verified source optical crop.
// Never projects player/return markers into the distinct source plate or requests
// additional imagery. North-up source pixel rows, not the local tangent grid.
const records=new WeakMap(),N=129,SITE='pluto-wright-west';
export function clearWrightOptical(w){const r=records.get(w);if(!r)return;records.delete(w);r.details.removeEventListener?.('toggle',r.load);r.details.remove();}
const el=(doc,tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
export function paintWrightOptical(canvas,texture){
 const img=texture?.image,ctx=canvas?.getContext?.('2d');
 if(!ctx||!img||img.width!==N||img.height!==N||canvas.width!==N||canvas.height!==N||texture.flipY!==false||texture.userData?.sourceTopUV!==true)return false;
 try{
  // The production loader returns an HTML image. A native RGBA DataTexture
  // fixture uses already decoded exact source pixels, never a new fetch.
  ctx.imageSmoothingEnabled=false;
  if(ArrayBuffer.isView(img.data)&&img.data.length===N*N*4){const pixels=ctx.createImageData(N,N);pixels.data.set(img.data);ctx.putImageData(pixels,0,0);}
  else ctx.drawImage(img,0,0);
  return true;
 }catch{return false;}
}
export function mountWrightOptical(w,doc=globalThis.document){
 const v=w?.planetSurface;if(!v?.active||v.id!=='pluto'||v.field?.siteId!==SITE||v.field.measuredSourceValidated!==true||v.field.geographicSourceValidated!==true){if(w)clearWrightOptical(w);return false;}
 const old=records.get(w);if(old?.v===v)return true;if(old)clearWrightOptical(w);
 const a=doc?.getElementById?.('waypoint-label');if(!a?.insertAdjacentElement||!doc?.createElement)return false;
 const details=el(doc,'details'),summary=el(doc,'summary','Wright Mons historical source optical plate'),intro=el(doc,'p','North ↑ · east →. New Horizons LORRI/MVIC historical grayscale (2015 flyby; USGS July 2017 release). 129 × 129 original projected pixels, 300 m nominal map posting. Source display stretch retains observed dark/shadow pixels.'),canvas=el(doc,'canvas'),limits=el(doc,'p','Separate north-up simple-cylindrical source plate: 38.7 × 38.7 km in projected coordinates. Outer pixel bounds 20.048460°S–21.914442°S, 169.411636°E–171.277618°E (planetocentric, east-positive). Tangent terrain map above has different geometry/scale; no player or return-beacon marker here. Reported local/regional relief resolution ~0.945–1.44 km; vertical precision ~90–230 m. Coordinate decimals are source metadata, not accuracy. Not current lighting, live weather, metre-scale detail or landing clearance.'),credit=el(doc,'p','Credit: New Horizons Team · NASA/JHUAPL/SwRI/LPI · USGS Astrogeology.'),status=el(doc,'p','Expand to display the verified optical crop already loaded with this survey.'),opt=el(doc,'a','Official USGS optical mosaic ↗'),dem=el(doc,'a','Official USGS elevation data ↗');
 details.id='pluto-wright-optical-reference';details.style.cssText='box-sizing:border-box;max-width:100%;background:#191919;color:#dedede;border:1px solid #4a4a4a;border-radius:7px;margin:9px 0;padding:6px 9px;overflow-wrap:anywhere';
 summary.style.cssText='min-height:44px;box-sizing:border-box;display:list-item;cursor:pointer;padding:9px 0';
 for(const e of [intro,limits,credit,status])e.style.cssText='font-size:12px;line-height:1.45;overflow-wrap:anywhere';
 canvas.width=canvas.height=N;canvas.hidden=true;canvas.style.cssText='width:100%;max-width:387px;height:auto;image-rendering:pixelated;display:none;margin:0 auto';canvas.setAttribute('aria-label','North-up historical New Horizons grayscale source image; no player or return marker');
 status.setAttribute('role','status');
 for(const e of [opt,dem]){e.style.cssText='display:block;min-height:44px;padding:8px 0;box-sizing:border-box;overflow-wrap:anywhere';e.target='_blank';e.rel='noopener noreferrer';}
 opt.href='https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_mosaic_300m';dem.href='https://astrogeology.usgs.gov/search/map/pluto_new_horizons_lorri_mvic_global_dem_300m';
 let drawn=false;
 const load=()=>{if(!details.open||drawn||records.get(w)?.v!==v||w.planetSurface!==v||!v.active||w.atlasBridge?.active)return;
  const texture=v.root?.children?.find(m=>m.name==='PLUTO_WRIGHT_WEST_USGS_REGISTERED')?.material?.map;
  drawn=paintWrightOptical(canvas,texture);canvas.hidden=!drawn;canvas.style.display=drawn?'block':'none';if(drawn){status.textContent='Verified historical projected source plate · original 129 × 129 pixels.';}else status.textContent='Historical optical preview unavailable in this display. Existing terrain and map are unchanged; no substitute image.';
 };
 details.append(summary,intro,status,canvas,limits,credit,opt,dem);a.insertAdjacentElement('afterend',details);records.set(w,{v,details,load});details.addEventListener('toggle',load);return true;
}
