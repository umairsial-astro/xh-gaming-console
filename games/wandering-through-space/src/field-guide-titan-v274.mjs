import * as T from '../vendor/three/three.module.min.js';
import {TITAN_HAZE_VISUAL} from './titan-visible-haze-v264.mjs';

// The source image itself, not a texture mapped to a moon. The registered
// orbital display only uses the two historical colour samples, not this plate.
export const TITAN_CASSINI_GUIDE=Object.freeze({
 id:'titan-cassini',bodyId:'titan',name:'Titan · Cassini historical observation',fixedPlate:true,
 asset:'titan/cassini-pia14602.png',width:1024,height:1024,
 observed:'30 January 2012',dateISO:'2012-01-30',credit:'NASA/JPL-Caltech/Space Science Institute',
 source:'NASA/JPL-Caltech/Space Science Institute · PIA14602',url:TITAN_HAZE_VISUAL.source,
 category:'Astronomy · fixed historical visible-light observation',
 fact:'Cassini wide-angle camera · approximately 11 km/pixel · north up',
 text:'Cassini recorded Titan’s atmosphere from about 191,000 km away on 30 January 2012. The published natural-color composite combines three visible-light filters (red, green and blue). A north polar hood and faint bluish haze near the south pole appear in this historical view. The game exterior uses two sampled colour ratios from this image for illustrative visible haze; that model is not this photograph, a global surface image or a measurement of current weather.',
 parts:['Complete original 1024 × 1024 RGB frame, losslessly encoded for the browser','Anti-Saturn side of Titan; north at the top','Historical polar hood and faint southern haze','Fixed 2D observation; no reconstructed backside or measured terrain'],
 links:[['NASA Photojournal PIA14602 · observation and downloads',TITAN_HAZE_VISUAL.source],['Independent Cassini natural-color reference · PIA06230','https://science.nasa.gov/photojournal/cassinis-view-of-titan-natural-color-composite/'],['NASA media usage guidelines','https://www.nasa.gov/nasa-brand-center/images-and-media/']],
 note:'The original image pixels are retained without color correction, rotation or crop. Released 2 April 2012. The visible disk is atmospheric haze, not a map of the solid surface. Neither the historical image nor the separate game haze estimates live atmospheric conditions or real flight dynamics.',
 fixedCreditDetail:'30 Jan 2012 · natural-color RGB composite · north up · fixed historical observation, not live',
 fixedAriaLabel:'Fixed historical Cassini Titan photograph. Use pinch, mouse wheel, plus or minus to zoom. Reset view to fit. No rotation.'
});
export const titanCassiniImageUrl=()=>new URL('../assets/planetary/'+TITAN_CASSINI_GUIDE.asset,import.meta.url).href;
export async function loadTitanCassiniPlate(spec,{textureLoader=url=>new T.TextureLoader().loadAsync(url)}={}){
 if(spec?.id!==TITAN_CASSINI_GUIDE.id)throw Error('Unknown Cassini Titan observation');
 let tex,geometry,material;
 try{
  tex=await textureLoader(titanCassiniImageUrl());const {width,height}=tex?.image||{};
  if(width!==TITAN_CASSINI_GUIDE.width||height!==TITAN_CASSINI_GUIDE.height)throw Error('Unexpected historical source dimensions');
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
  geometry=new T.PlaneGeometry(2,2*height/width);material=new T.MeshBasicMaterial({map:tex,color:0xffffff,side:T.FrontSide,toneMapped:false});
  const root=new T.Group(),plate=new T.Mesh(geometry,material);plate.name='Titan PIA14602 fixed original image';root.name=TITAN_CASSINI_GUIDE.name;root.add(plate);
  root.userData.fixedHistoricalPlate=true;root.userData.observation=Object.freeze({body:'titan',observed:TITAN_CASSINI_GUIDE.observed,credit:TITAN_CASSINI_GUIDE.credit,source:TITAN_CASSINI_GUIDE.url,width,height,referenceOnly:true,live:false,measuredTerrain:false});return root;
 }catch(e){geometry?.dispose();material?.dispose();tex?.dispose();throw Error('Historical Cassini source unavailable; no substitute shown. '+e.message);}
}
