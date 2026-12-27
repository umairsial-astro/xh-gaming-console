// Software-only render submission guard. Actual source closed Hatch_2 front
// slab blocks every segment from the conservative crew camera cell to the
// exact original remote pilot-seat bounds. No scene visibility is mutated.
const seatFingerprints=Object.freeze({
 ChairBase_002:'c42b9c18',ChairMain_002:'e50f7c7c',CharDisplays_002:'abc621de',ChairMain2_002:'8eadf7ec',ChairExtras_002:'4a4bd4d2',
 CockpitMainBody_001:'fb665360',CockpitPanels_001:'1f33e533',CockpitSecondaryPanels_001:'4786f242',CockpitMoreExtras_001:'567a5784',
 Old_White_Metal_006:'775ded99',rubber_006:'6a6e0657',ScreenSELFMADEDomeTablets_001:'565be70c',Translucent_Plastic_004:'057a11e6',
 Metal_04_002:'d543ff4e',Material_021:'bf678f81',Material_018:'d1779f25',Piano_Black_With_Scratches_Plastic_PL_001:'8af777e0',
 Material_020:'b06b897f',Old_White_Metal_005:'3e6d910c',BLACK:'9a92dbd1',Material_024:'41fb0c6d',COckpitGauges:'0ebdfc42',
 Architectural_Glass:'4aef909e',Gauges_2:'93e2f3ff',ScreenSELFMADE_003:'6e3fb0bb'
});
const records=new WeakMap();
function fingerprint(g){
 const p=g?.attributes?.position,i=g?.index;if(!p?.array||!i?.array)return '';
 let h=2166136261;for(const a of [p.array,i.array]){for(const b of new Uint8Array(a.buffer,a.byteOffset,a.byteLength))h=Math.imul(h^b,16777619)>>>0;}
 return h.toString(16).padStart(8,'0');
}
function geometryRecord(o,hash){
 const g=o?.geometry,p=g?.attributes?.position,i=g?.index;
 if(!o?.isMesh||!p||!i||p.itemSize!==3||g.drawRange.start!==0||g.drawRange.count<i.count||fingerprint(g)!==hash||o.isSkinnedMesh||o.morphTargetInfluences?.length)return null;
 const matrix=o.matrixWorld.elements.slice();if(matrix.some(v=>!Number.isFinite(v)))return null;
 return {o,g,p,i,pv:p.version,iv:i.version,matrix};
}
function unchanged(r){
 const {o,g,p,i,pv,iv,matrix}=r;return o.geometry===g&&g.attributes.position===p&&g.index===i&&pv===p.version&&iv===i.version&&g.drawRange.start===0&&g.drawRange.count>=i.count&&matrix.every((v,j)=>v===o.matrixWorld.elements[j]);
}
function boxInSeatBounds(r){
 const {p,matrix:m}=r;
 // These exact source meshes use translation only. Verify each complete source
 // vertex lies inside a generously rounded enclosing world-space box.
 if(m[0]!==1||m[5]!==1||m[10]!==1||m[15]!==1||[1,2,3,4,6,7,8,9,11].some(j=>m[j]!==0))return false;
 for(let i=0;i<p.count;i++){const x=p.getX(i)+m[12],y=p.getY(i)+m[13],z=p.getZ(i)+m[14];if(!(x>=11.65&&x<=13.70&&y>=-.03&&y<=1.65&&z>=-2.62&&z<=-.80))return false;}return true;
}
function actualOpaqueSlab(o){
 const m=o?.material;return !!o?.visible&&!Array.isArray(m)&&m?.visible===true&&m.name==='Aluminium'&&m.userData?.astraMaterial==='Aluminium'&&m.side===2&&m.opacity===1&&m.transparent===false&&m.depthWrite===true&&m.depthTest===true&&m.alphaTest===0&&!m.map&&!m.alphaMap&&!m.clippingPlanes?.length&&!m.polygonOffset&&!o.userData?.marsContinuityLayer;
}
function slabMatrix(o){const e=o.matrixWorld.elements;return [1,0,0,0,0,1,0,0,0,0,1,0,-7.400000095367432,1.2000000476837158,0,1].every((v,j)=>v===e[j]);}
function build(deck,control,hatch){
 const door=hatch.children.find(o=>o.name==='Hatch_2 / Aluminium');
 if(!actualOpaqueSlab(door)||!slabMatrix(door))return null;
 const slab=geometryRecord(door,'fb4db7b5');if(!slab||slab.p.count!==24||slab.i.count!==36)return null;
 const seats=control.children.filter(o=>o.name.startsWith('control / seat_'));
 if(seats.length!==Object.keys(seatFingerprints).length)return null;
 const parts=[];for(const o of seats){const id=o.name.slice('control / seat_'.length);const r=geometryRecord(o,seatFingerprints[id]);if(!r||!boxInSeatBounds(r)||parts.some(q=>q.o.name===o.name))return null;parts.push(r);}
 return {control,hatch,slab,parts,omit:new Set(parts.map(r=>r.o))};
}
function sceneIdentity(scene){return scene.matrixWorld?.elements.every((v,i)=>v===(i%5===0?1:0));}
export function closedCrewSeatSubmission(scene,camera){
 const view=scene?.userData?.astraCrewFurnitureVisibility,deck=view?.deck,s=deck?.userData?.astra,p=camera?.position;
 if(scene?.userData?.interiorActive!==true||scene.userData.marsHandoffClip||view?.mode!=='carrier'||view.firstPerson!==true||camera?.isPerspectiveCamera!==true||camera?.parent!==scene||!sceneIdentity(scene)||!p||p.x< -13||p.x> -7.90||Math.abs(p.z)>.25||p.y<.25||p.y>1.80||!Number.isFinite(p.x+p.y+p.z)||!(camera.near>0&&camera.near<.1)||deck?.parent!==scene||!deck.visible||!s?.software||s.disposed||s.doorProgress?.Hatch_2!==0)return null;
 const control=s.loaded.get('control'),hatch=s.loaded.get('Hatch_2');if(!control?.visible||!hatch?.visible||control.parent!==deck||hatch.parent!==deck)return null;
 let r=records.get(deck);if(!r||r.control!==control||r.hatch!==hatch){r=build(deck,control,hatch);if(!r)return null;records.set(deck,r);}
 if(r.slab.o.parent!==hatch||!actualOpaqueSlab(r.slab.o)||!slabMatrix(r.slab.o)||!unchanged(r.slab)||r.parts.some(q=>q.o.parent!==control||!unchanged(q)))return null;
 // Worst ray intersection at x=-7.40 for this camera cell and complete
 // seat box: t <= (13-7.4)/(13+11.65) < .228; |z| <= .25+.228*(2.62-.25)<.791 < .90, y is in [.18,1.8].
 // Near slab distance >= .4m versus <.1m camera near, full opaque face.
 // The renderer alone omits the proven-hidden draw submissions.
 return r.omit;
}
