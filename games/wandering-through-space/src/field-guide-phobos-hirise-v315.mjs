import * as T from '../vendor/three/three.module.min.js';

// A real historical camera image, displayed on a fixed plate. It is neither
// registered to the game's 3D DLR relief nor projected onto its unseen side.
const source='https://science.nasa.gov/photojournal/phobos-from-5800-kilometers-color/';
export const PHOBOS_HIRISE_GUIDE=Object.freeze({
 id:'phobos-hirise-2008',bodyId:'phobos',name:'Phobos · HiRISE historical observation',fixedPlate:true,
 asset:'phobos/hirise-pia10369.jpg',width:1536,height:1518,
 observed:'23 March 2008',dateISO:'2008-03-23',credit:'NASA/JPL-Caltech/University of Arizona',
 source:'NASA/JPL-Caltech/University of Arizona · PIA10369',url:source,
 category:'Astronomy · fixed historical optical/near-infrared observation',
 fact:'Mars Reconnaissance Orbiter HiRISE · ~5,800 km range · Stickney crater ~9 km wide',
 text:'Compare a true 2008 spacecraft observation of Phobos with the separate DLR irregular shape exhibit. The published composite combines blue-green, red and near-infrared channels. Stickney dominates the lower-right region, and grooves and smaller craters show fine relief not resolved by the game’s sparse historical shape. Published color contrasts are observational processing, not naked-eye color or a global albedo map.',
 parts:['Complete published 3515 × 3474 source frame downsampled to 1536 × 1518; no crop, recoloring or retouching','Original published full-resolution image posting ~5.8 m per pixel; smallest identifiable features ~15 m, not the browser derivative resolution','One fixed observation of the illuminated face, not the unseen hemisphere','Separate from the DLR relief, orbital camera, course and fictional game state'],
 links:[['NASA Photojournal PIA10369 · observation and original downloads',source],['HiRISE image usage and credit','https://www.uahirise.org/media/usage.php'],['JPL image use policy','https://www.jpl.nasa.gov/jpl-image-use-policy/']],
 note:'Historical observation PSP_007769_9015, released 9 April 2008. Browser image is high-quality JPEG resampling of the exact published frame; assigned spectral colors and original composition retained. This is not a live view, calibrated reflectance, global registration, local terrain or a landing map.',
 fixedCreditDetail:'23 Mar 2008 · HiRISE blue-green/red/near-IR composite · fixed observation, not live',
 fixedAriaLabel:'Fixed historical HiRISE Phobos photograph. Use pinch, mouse wheel, plus or minus to zoom; reset to fit. No rotation.'
});
export const phobosHiriseImageUrl=()=>new URL('../assets/planetary/'+PHOBOS_HIRISE_GUIDE.asset,import.meta.url).href;
export async function loadPhobosHirisePlate(spec,{textureLoader=url=>new T.TextureLoader().loadAsync(url)}={}){
 if(spec?.id!==PHOBOS_HIRISE_GUIDE.id)throw Error('Unknown Phobos HiRISE observation');
 let tex,geometry,material;
 try{
  tex=await textureLoader(phobosHiriseImageUrl());const {width,height}=tex?.image||{};
  if(width!==PHOBOS_HIRISE_GUIDE.width||height!==PHOBOS_HIRISE_GUIDE.height)throw Error('Unexpected historical source dimensions');
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
  geometry=new T.PlaneGeometry(2,2*height/width);material=new T.MeshBasicMaterial({map:tex,color:0xffffff,side:T.FrontSide,toneMapped:false});
  const root=new T.Group(),plate=new T.Mesh(geometry,material);plate.name='Phobos PIA10369 fixed published image';root.name=PHOBOS_HIRISE_GUIDE.name;root.add(plate);
  root.userData.fixedHistoricalPlate=true;root.userData.observation=Object.freeze({body:'phobos',observed:PHOBOS_HIRISE_GUIDE.observed,credit:PHOBOS_HIRISE_GUIDE.credit,source,width,height,referenceOnly:true,live:false,measuredTerrain:false,globalMap:false});return root;
 }catch(e){geometry?.dispose();material?.dispose();tex?.dispose();throw Error('Historical HiRISE source unavailable; no substitute shown. '+e.message);}
}
