import * as T from '../vendor/three/three.module.min.js';
const mat=(color,roughness=.68,metalness=.12)=>new T.MeshStandardMaterial({color,roughness,metalness});
function box(g,m,x,y,z,w,h,d){let mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);g.add(mesh);return mesh;}
function bar(g,m,x,y,z,w,h,d,angle=0){const o=box(g,m,x,y,z,w,h,d);o.rotation.z=angle;return o;}
// Original, deliberately fictional cockpit presentation; not an actual NASA SEV interior or operating interface.
export function makeRoverDash(){
 const root=new T.Group();root.name='Fictional rover driving station';
 const dark=mat(0x191919,.65,.28),rim=mat(0x939393,.54,.28),panel=mat(0x303030,.65,.15),amber=new T.MeshBasicMaterial({color:0xffb963}),teal=new T.MeshBasicMaterial({color:0x65bdbe});
 const console=new T.Group();console.name='Instrument console';root.add(console);
 box(console,dark,0,-.405,-.98,1.46,.23,.26);box(console,rim,0,-.289,-.87,1.39,.027,.045);box(console,panel,0,-.392,-.832,.72,.21,.035);
 const screenMat=new T.MeshBasicMaterial({color:0x191919}),screen=new T.Mesh(new T.PlaneGeometry(.64,.175),screenMat);screen.position.set(0,-.384,-.81);console.add(screen);
 if(typeof document!=='undefined'){const c=document.createElement('canvas');c.width=768;c.height=252;const ctx=c.getContext?.('2d');if(ctx){const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;screenMat.map=tex;screenMat.color.set(0xffffff);root.userData.display={ctx,tex,last:''};}}
 for(const s of [-1,1]){box(console,rim,s*.51,-.385,-.817,.21,.15,.025);for(let j=0;j<3;j++)box(console,j===0?amber:teal,s*.51+(j-1)*.052,-.394,-.795,.032,.038,.012);box(console,dark,s*.51,-.325,-.797,.16,.026,.015);}
 const frame=new T.Group();root.add(frame);const frameM=mat(0x303030,.78,.08);
 bar(frame,frameM,-.68,.03,-1.02,.066,.86,.09,-.18);bar(frame,frameM,.68,.03,-1.02,.066,.86,.09,.18);bar(frame,frameM,0,.48,-1.02,1.47,.058,.08);
 root.userData.console=console;root.userData.frame=frame;root.visible=false;return root;
}
export function fitRoverDash(root,aspect){
 const v=Math.max(.40,Math.min(2.7,aspect)),width=Math.min(1.65,Math.max(.55,v*.89));root.scale.x=width;root.position.y=v<.8?-.025:-.035;
 // Keep the drive display above the touch controls at both phone orientations.
 // Reset explicitly on resize so a phone-to-desktop transition is reversible.
 const console=root.userData.console;
 if(v<.8){console.scale.set(.72,.65,1);console.position.y=.16;}
 else if(v>1.9){console.scale.set(.8,.75,1);console.position.y=.13;}
 else{console.scale.set(1,1,1);console.position.y=0;}
}
export function updateRoverDash(root,state){
 const d=root.userData.display;if(!d)return;const speed=Math.round(Math.abs(state.speedMps)*3.6),charge=Math.round(state.chargePercent),reserve=Math.ceil(state.cabinReserveSeconds/60),gear=state.speedMps<-.03?'R':state.speedMps>.03?'D':'P',key=[speed,charge,reserve,gear].join('/');
 if(key===d.last)return;d.last=key;const c=d.ctx;c.fillStyle='#101010';c.fillRect(0,0,768,252);c.strokeStyle='#626262';c.lineWidth=2;c.strokeRect(7,7,754,238);c.fillStyle='#dedede';c.font='bold 24px system-ui';c.fillText('ROVER / LOCAL TRAVERSE',20,31);c.fillStyle='#f0f9f5';c.font='bold 94px system-ui';c.fillText(String(speed).padStart(2,'0'),20,127);c.font='bold 26px system-ui';c.fillText('KM/H',156,122);c.font='bold 56px system-ui';c.fillStyle='#ffc774';c.fillText(gear,253,122);
 c.strokeStyle='#6b6b6b';c.beginPath();c.moveTo(338,45);c.lineTo(338,221);c.stroke();c.font='bold 23px system-ui';c.fillStyle='#dedede';c.fillText('BATTERY',365,66);c.fillText('CABIN O₂',365,152);c.font='bold 30px system-ui';c.fillStyle=charge<20?'#ff8e68':'#f3f8f5';c.fillText(charge+'%',652,72);c.fillStyle=reserve<20?'#ff8e68':'#f3f8f5';c.fillText(reserve+'m',630,158);c.fillStyle='#363636';c.fillRect(365,82,362,16);c.fillRect(365,170,362,16);c.fillStyle='#66dfc8';c.fillRect(365,82,362*charge/100,16);c.fillStyle='#81c7e3';c.fillRect(365,170,362*Math.min(1,state.cabinReserveSeconds/(6*3600)),16);c.font='bold 20px system-ui';c.fillStyle='#bdbdbd';c.fillText('FICTIONAL FIELD UNIT',20,220);d.tex.needsUpdate=true;
}
