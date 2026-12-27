import * as T from '../vendor/three/three.module.min.js';
const license='Creative Commons Attribution 4.0 · https://esawebb.org/copyright/';
const observations={
 uranus:{id:'uranus-webb',bodyId:'uranus',name:'Uranus · Webb observation',asset:'uranus/webb-weic2332a.jpg',width:566,height:409,observed:'4 September 2023',dateISO:'2023-09-04',credit:'NASA, ESA, CSA, STScI',processed:'Alyssa Pagan, Macarena Garcia Marin (STScI)',url:'https://esawebb.org/images/weic2332a/',nasa:'https://science.nasa.gov/asset/webb/uranus-close-up-nircam-image/',fact:'Ice giant · mean radius 25,362 km · no solid landing surface',detail:'The observed north polar cap, narrow rings including faint diffuse Zeta, and nine moons are visible in this composite from longer and shorter exposures. The four infrared filters are displayed in assigned visible colors: 1.4 µm blue, 2.1 µm cyan, 3.0 µm yellow, 4.6 µm orange.',physical:'Hydrogen/helium/methane atmosphere, highly tilted rotation axis (~98°). True visible light appears pale cyan; this infrared exposure is not that view.'},
 neptune:{id:'neptune-webb',bodyId:'neptune',name:'Neptune · Webb observation',asset:'neptune/webb-weic2214a.webp',width:1680,height:1120,observed:'12 July 2022',dateISO:'2022-07-12',credit:'NASA, ESA, CSA, and STScI',processed:'Joseph DePasquale (STScI), Naomi Rowe-Gurney (NASA-GSFC)',url:'https://esawebb.org/images/weic2214a/',nasa:'https://science.nasa.gov/asset/webb/neptune-close-up-nircam/',fact:'Ice giant · mean radius 24,622 km · no solid landing surface',detail:'The rings, bright high-altitude methane-ice clouds and a band of high-latitude clouds near the southern vortex were actually observed. Infrared bands are assigned visible colors: 1.4 µm blue, 2.1 µm green, 3.0 µm orange, 4.6 µm red.',physical:'Hydrogen/helium/methane atmosphere, strong atmospheric jets. Methane suppresses near-infrared light; the bright clouds and ring appearance are not visible-light color.'}
};
export const WEBB_ICE_GIANTS=Object.freeze(Object.fromEntries(Object.entries(observations).map(([id,s])=>[id,Object.freeze({...s,license,category:'Astronomy · fixed historical infrared observation',fixedPlate:true,text:s.detail+' '+s.physical,parts:['Actual fixed Webb NIRCam image, '+s.observed,'Assigned near-infrared colors · not naked-eye color','No global mapped backside, current weather or solid landing surface'],source:s.credit,links:[['NASA original image and filter data',s.nasa],['ESA/Webb reuse terms (CC BY 4.0)','https://esawebb.org/copyright/']],note:'Fixed historical telescope exposure, normalized display only; there is no unseen hemisphere or live storm location. Image processing: '+s.processed+'. '+license})])));
export const WEBB_GUIDE_OBJECTS=Object.freeze(Object.values(WEBB_ICE_GIANTS));
export const webbIceGiantReference=id=>WEBB_ICE_GIANTS[id]||null;
export const webbGuideReference=id=>WEBB_GUIDE_OBJECTS.find(s=>s.id===id)||null;
export function webbImageUrl(spec){return new URL('../assets/planetary/'+spec.asset,import.meta.url).href;}
/** Display the source photograph itself on a front-facing plane. No invented cloud
 * reconstruction, reprojected disk or artificial backside. Source dimensions exact. */
export async function loadWebbIceGiantPlate(spec,{textureLoader=url=>new T.TextureLoader().loadAsync(url)}={}){
 if(!webbGuideReference(spec?.id))throw Error('Unknown Webb observation');
 let tex;
 try{tex=await textureLoader(webbImageUrl(spec));const width=tex?.image?.width,height=tex?.image?.height;if(width!==spec.width||height!==spec.height)throw Error('Unexpected historical source dimensions');
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.userData.orbitalBilinear=true;tex.needsUpdate=true;
  const g=new T.Group(),widthScene=2,heightScene=2*height/width;
  const plate=new T.Mesh(new T.PlaneGeometry(widthScene,heightScene),new T.MeshBasicMaterial({map:tex,color:0xffffff,side:T.FrontSide,toneMapped:false}));plate.name=spec.id+' fixed original image';
  g.add(plate);g.name=spec.name;g.userData.fixedHistoricalPlate=true;g.userData.observation={body:spec.bodyId,observed:spec.observed,credit:spec.credit,source:spec.url,width,height,referenceOnly:true};return g;
 }catch(error){tex?.dispose();throw Error('Historical Webb source unavailable; no substitute shown. '+error.message);}
}
export function disposeWebbIceGiantPlate(model){if(!model?.userData?.fixedHistoricalPlate)return false;model.removeFromParent();model.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});model.clear();return true;}
/** Centered fixed-view projection; only zoom changes. Keep source aspect and no
 * accidental off-axis rotation; fitting both mobile and desktop. */
export function frameWebbIceGiantPlate(model,camera,aspect,zoom=1){
 if(!model?.userData?.fixedHistoricalPlate)return false;
 const h=model.userData.observation.height/model.userData.observation.width,t=Math.tan(T.MathUtils.degToRad(camera.fov/2)),a=Math.max(.25,aspect||1),d=Math.max(1/(t*a),h/t)*1.1*Math.max(.42,Math.min(2.2,zoom));
 camera.aspect=a;camera.up.set(0,1,0);camera.position.set(0,0,d);camera.lookAt(0,0,0);camera.near=.01;camera.far=Math.max(30,d*6);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return true;
}
