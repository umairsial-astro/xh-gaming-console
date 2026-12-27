import * as T from '../vendor/three/three.module.min.js';
const visibleURL='https://science.nasa.gov/photojournal/map-of-enceladus-december-2011/',infraredURL='https://science.nasa.gov/photojournal/enceladus-in-the-infrared-map-view/';
export const ENCELADUS_CASSINI_GUIDE=Object.freeze({
 id:'enceladus-cassini',name:'Enceladus · Cassini surface maps',category:'Astronomy · historical icy moon observations',historicalMap:true,
 fact:'Saturn’s icy moon · mean radius ≈252.1 km · historical Cassini mapped observations',
 text:'Rotate the actual historical Cassini Imaging Science Subsystem grayscale surface mosaic, PIA14937, to examine old craters, icy ridges and the south-polar tiger-stripe fractures. Its illumination and source seams remain in the image. A separate infrared scientific view, PIA24027, combines three VIMS infrared bands/ratios with ISS morphology; red highlights fresh crystalline ice, not naked-eye redness or temperature. Neither view shows current solar illumination, weather or a live plume. No measured walking terrain or subsurface ocean view is included.',
 parts:['Visible ISS mosaic released 11 Apr 2013, including December 2011 flybys; 110 m published equatorial map posting','Infrared VIMS/ISS composite released 29 Sep 2020; 200 m published equatorial posting; assigned scientific colors','Spherical reference geometry, normalized scale, no height reconstruction','Actual locations preserved in the published east/west longitude convention; source coverage/resolution varies','NASA Cassini observed water-ice/vapor jets at south-polar fractures; the scene does not simulate current plume activity'],
 source:'NASA/JPL-Caltech/Space Science Institute · Cassini PIA14937',url:visibleURL,
 links:[['Cassini infrared PIA24027',infraredURL],['Annotated visible source map','https://science.nasa.gov/resource/map-of-enceladus-december-2011-annotated/'],['NASA Cassini Enceladus science','https://science.nasa.gov/mission/cassini/science/enceladus/'],['JPL Image Use Policy','https://www.jpl.nasa.gov/jpl-image-use-policy/'],['Source provenance and exact hashes',new URL('../assets/planetary/enceladus/PROVENANCE-enceladus-cassini-v185.json',import.meta.url).href]],
 note:'Historical mapped observations only. The display sphere does not represent measured relief or precise body shape. Source imagery is downsampled and compressed; no texture was painted into unsurveyed areas. Source composite interpolation and varying image resolution remain. Educational reuse under JPL Image Use Policy with original credits; third-party commercial use may need approval. No agency endorsement. Default game appearance, routes and saves remain unchanged.'
});
export const ENCELADUS_SOURCE_VIEWS=Object.freeze({
 visible:Object.freeze({url:visibleURL,credit:'NASA/JPL-Caltech/Space Science Institute',label:'Cassini PIA14937 · historical visible grayscale (2013 release)'}),
 infrared:Object.freeze({url:infraredURL,credit:'NASA/JPL-Caltech/University of Arizona/LPG/CNRS/University of Nantes/Space Science Institute',label:'Cassini PIA24027 · historical assigned infrared color (2020 release); not naked-eye color or temperature'})
});
const assets=Object.freeze(Object.fromEntries(['visible','infrared'].map(v=>[v,Object.freeze({low:new URL('../assets/planetary/enceladus/cassini-'+v+'-low.webp',import.meta.url).href,high:new URL('../assets/planetary/enceladus/cassini-'+v+'-high.webp',import.meta.url).href})])));
export function enceladusMapUV(eastLongitude,latitude){if(!Number.isFinite(eastLongitude)||!Number.isFinite(latitude)||Math.abs(latitude)>90)return null;return [((eastLongitude+180)%360+360)%360/360,(latitude+90)/180];}
export async function loadEnceladusCassiniGuideGlobe({software=false,quality='balanced',infrared=false,textureLoader=url=>new T.TextureLoader().loadAsync(url)}={}){
 const variant=infrared?'infrared':'visible',lod=software||quality==='low'?'low':'high',width=lod==='low'?1024:2048;let map=null,g=null,mat=null;
 try{
  map=await textureLoader(assets[variant][lod]);if(map?.image?.width!==width||map.image.height!==width/2)throw Error('Cassini source dimensions do not match');
  map.colorSpace=T.SRGBColorSpace;map.wrapS=T.RepeatWrapping;map.wrapT=T.ClampToEdgeWrapping;map.minFilter=T.LinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=false;map.userData.orbitalBilinear=true;map.needsUpdate=true;
  const n=lod==='low'?64:112;g=new T.SphereGeometry(1,n,n/2);mat=new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,side:T.FrontSide});
  const shell=new T.Mesh(g,mat);shell.name='Enceladus historical mapped imagery on unlit sphere';const root=new T.Group();root.add(shell);root.name=ENCELADUS_CASSINI_GUIDE.name;root.userData.enceladusHistoricalGlobe=true;root.userData.enceladusSource={variant,lod,url:ENCELADUS_SOURCE_VIEWS[variant].url,credit:ENCELADUS_SOURCE_VIEWS[variant].credit,referenceOnly:true,live:false,measuredTerrain:false,assignedInfrared:infrared};return root;
 }catch(e){map?.dispose();g?.dispose();mat?.dispose();throw Error('Historical Enceladus source unavailable; no substitute shown. '+e.message);}
}
export function disposeEnceladusCassiniGuideGlobe(root){if(!root?.userData?.enceladusHistoricalGlobe)return false;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});root.clear();return true;}
