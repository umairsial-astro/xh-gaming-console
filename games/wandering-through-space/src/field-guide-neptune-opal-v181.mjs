import * as T from '../vendor/three/three.module.min.js';
export const NEPTUNE_OPAL_GUIDE=Object.freeze({
 id:'neptune-opal-2018c',name:'Neptune · OPAL atmospheric map',category:'Astronomy · historical mapped visible filters',historicalMap:true,
 fact:'5–6 November 2018 · source-covered −90° to +30° planetographic latitude · no solid landing surface',
 text:'Explore the actual Hubble OPAL rotation C visible-filter atmospheric maps. Source F657N, F547M and F467M I/F reflectance channels are shown through a common sRGB transfer, an approximate three-band visible-color display rather than calibrated full-spectrum color. The optional archive-contrast mode uses the official enhanced RGB preview to make faint structures easier to inspect, not naked-eye color. Dark slate northward of +30° is deliberately withheld for incomplete color coverage and seam artifacts, not an atmospheric feature or night. No current weather, artificial north or global unseen cloud pattern has been inferred.',
 parts:['NASA/ESA HST WFC3/UVIS OPAL rotation C, observed 5–6 Nov 2018','Source 721×361 latitude/longitude posts; 0.5° sample spacing oversamples data','Conservative retained −90° to +30° planetographic latitude (~75% spherical area)','Reference oblate ellipsoid: equatorial 24,764 km, polar 24,341 km','No ring brightness, live cloud dynamics or landing modeled in this observation'],
 source:'NASA/ESA HST OPAL (PI: Simon, GO13937) · STScI / AURA',url:'https://archive.stsci.edu/hlsp/opal/opal-neptune-cycle-25',
 links:[['DOI 10.17909/T9G593','https://doi.org/10.17909/T9G593'],['OPAL source and CC BY 4.0','https://archive.stsci.edu/hlsp/opal'],['Exact source map provenance',new URL('../assets/planetary/neptune/PROVENANCE-opal-neptune-2018c.json',import.meta.url).href]],
 note:'Historical source-only reference globe, normalized scale. Three measured visible-band channels remain distinct. Unlit image reference: no claim of current phase, solar lighting or photometric accuracy. Longitude is registered within source grid but not synchronized to game epoch. Dark slate = no retained source data. Ordinary reconstructed game globe is unchanged.'
});
export const OPAL_NEPTUNE_MAP_URL=new URL('../assets/planetary/neptune/opal-neptune-2018c-observed.png',import.meta.url).href;
export const OPAL_NEPTUNE_CONTRAST_URL=new URL('../assets/planetary/neptune/opal-neptune-2018c-contrast.png',import.meta.url).href;
export const OPAL_NEPTUNE_COVERAGE_URL=new URL('../assets/planetary/neptune/opal-neptune-2018c-coverage.png',import.meta.url).href;
export const OPAL_NEPTUNE_PROVENANCE_URL=new URL('../assets/planetary/neptune/PROVENANCE-opal-neptune-2018c.json',import.meta.url).href;
export const OPAL_POLAR_RATIO=24341/24764;
export async function loadNeptuneOpalGuideGlobe({software=false,quality='balanced',contrast=false,textureLoader=url=>new T.TextureLoader().loadAsync(url)}={}){
 let map=null;
 try{map=await textureLoader(contrast?OPAL_NEPTUNE_CONTRAST_URL:OPAL_NEPTUNE_MAP_URL);if(map?.image?.width!==720||map.image.height!==360)throw Error('OPAL source dimensions do not match');
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.userData.orbitalBilinear=true;map.needsUpdate=true;
  // The output texture is already resampled from source planetographic to
  // standard sphere parametric latitude. No GPU/CPU UV remapping mismatch.
  const n=software||quality==='low'?64:112,g=new T.SphereGeometry(1,n,n/2);g.scale(1,OPAL_POLAR_RATIO,1);
  const shell=new T.Mesh(g,new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,side:T.FrontSide}));shell.name='Neptune historical OPAL source ellipsoid (coverage mask)';
  const root=new T.Group();root.add(shell);root.name=NEPTUNE_OPAL_GUIDE.name;root.userData.opalHistoricalGlobe=true;root.userData.neptuneOpalSource={date:'2018-11-05/06',source:NEPTUNE_OPAL_GUIDE.url,observedLatitude:[-90,30],referenceOnly:true,view:contrast?'archive-contrast':'source-reflectance',retainedMaskRGB:[31,37,43],noLiveClouds:true};return root;
 }catch(e){map?.dispose();throw Error('Historical Neptune OPAL source unavailable; no substitute shown. '+e.message);}
}
export function disposeNeptuneOpalGuideGlobe(root){if(!root?.userData?.opalHistoricalGlobe)return false;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});root.clear();return true;}
