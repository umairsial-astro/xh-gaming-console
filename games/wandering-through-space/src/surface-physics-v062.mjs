// Local terrain coordinates are metres. This unknown world and its environmental
// constants are fictional; simulation mechanics are educational approximations.
export const ENV=Object.freeze({id:'unknown-world-01',gravityMps2:3.92,temperatureK:238,pressurePa:780,solarDaySeconds:91200,radiusM:3_400_000,playClockRate:30,oxygenEVASeconds:6*3600,extentM:76,terrainSegments:64});
export const SITES=Object.freeze({ship:{x:-2,z:-12,r:4.12,name:'Surveyor'},rover:{x:-10,z:-3,r:1.6,name:'Rover'},kit:{x:4,z:-6,r:.7,name:'Supply crate'},hab:{x:13,z:-12,r:3.8,name:'Habitat deployment site'}});
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const f=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
export function rawTerrain(x,z){
 const flat=1-Math.exp(-(x*x+z*z)/1500);
 return flat*(.62*Math.sin(x*.17)*Math.cos(z*.19)+1.25*Math.sin(z*.071+x*.04)+.19*Math.sin(z*.53+x*.31)+.60*Math.sin(x*.095-z*.1))
}
const L=ENV.extentM,N=ENV.terrainSegments,DX=2*L/N;
export function terrainHeight(x,z){
 // Exact linear interpolation matching THREE.PlaneGeometry triangle topology.
 const gx=clamp((x+L)/DX,0,N-1e-9),gz=clamp((z+L)/DX,0,N-1e-9),ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
 const X=-L+ix*DX,Z=-L+iz*DX,a=rawTerrain(X,Z),b=rawTerrain(X+DX,Z),c=rawTerrain(X,Z+DX),d=rawTerrain(X+DX,Z+DX);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
export function ensureSurface(m){
 const p=m.player;
 m.phase='surface';m.simulationReady=true;
 if(!m.surface||m.surface.schema!==1){m.surface={schema:1,kitRecovered:false,habDeployed:false,oxygenReserveSeconds:8*3600,velocityY:0,grounded:true};p.positionM=[0,terrainHeight(0,0),0];p.yawRad=0;p.pitchRad=0;}
 const s=m.surface;s.oxygenReserveSeconds=clamp(f(s.oxygenReserveSeconds,8*3600),0,8*3600);s.kitRecovered=s.kitRecovered===true;s.habDeployed=s.habDeployed===true;s.velocityY=0;s.grounded=true;
 p.positionM[0]=clamp(f(p.positionM[0],0),-L+2,L-2);p.positionM[2]=clamp(f(p.positionM[2],0),-L+2,L-2);const ship=SITES.ship,dist=Math.hypot(p.positionM[0]-ship.x,p.positionM[2]-ship.z);if(dist<ship.r+.25){const dx=dist>.001?(p.positionM[0]-ship.x)/dist:0,dz=dist>.001?(p.positionM[2]-ship.z)/dist:1;p.positionM[0]=ship.x+dx*(ship.r+.35);p.positionM[2]=ship.z+dz*(ship.r+.35);}p.positionM[1]=terrainHeight(p.positionM[0],p.positionM[2]);p.pitchRad=clamp(f(p.pitchRad,0),-1.38,1.38);p.yawRad=f(p.yawRad,0);
 m.hab={...m.hab,deployed:s.habDeployed};
 if(!Array.isArray(m.inventory))m.inventory=[];
 return m;
}
export const distance=(p,site)=>Math.hypot(p[0]-site.x,p[2]-site.z);
export function currentTarget(m){
 const p=m.player.positionM,s=m.surface;
 if(!s.kitRecovered&&distance(p,SITES.kit)<2.6)return 'recover';
 if(s.kitRecovered&&!s.habDeployed&&distance(p,SITES.hab)<4.9)return 'deploy';
 if(s.habDeployed&&distance(p,SITES.hab)<5.0)return 'refill';
 if(distance(p,SITES.ship)<7.4)return 'inspect';
 if(distance(p,SITES.rover)<2.6)return 'rover';
 return null;
}
export function interact(m){
 const s=m.surface;switch(currentTarget(m)){
 case 'recover':s.kitRecovered=true;m.inventory.push({id:'hab-kit',name:'Habitat kit',conditionPercent:100});return 'Habitat kit recovered';
 case 'deploy':{
 s.habDeployed=true;m.hab.deployed=true;m.inventory=m.inventory.filter(x=>x.id!=='hab-kit');
 // Prevent the deployed solid model from trapping a player standing on its footprint.
 const p=m.player.positionM,o=SITES.hab,d=distance(p,o);
 if(d<o.r+.45){const dx=d>1e-6?(p[0]-o.x)/d:1,dz=d>1e-6?(p[2]-o.z)/d:0;p[0]=o.x+dx*(o.r+.55);p[2]=o.z+dz*(o.r+.55);p[1]=terrainHeight(p[0],p[2]);}
 return 'Habitat deployed';
}
 case 'refill':{const needed=(100-m.player.oxygenPercent)*ENV.oxygenEVASeconds/100,take=Math.min(needed,s.oxygenReserveSeconds);s.oxygenReserveSeconds-=take;m.player.oxygenPercent=clamp(m.player.oxygenPercent+take/ENV.oxygenEVASeconds*100,0,100);return take>.001?'Oxygen replenished':'No refill needed or reserve empty';}
 case 'inspect':return 'Surveyor hull integrity '+Math.round(m.vehicle.conditionPercent)+'%';
 case 'rover':return 'Rover secured; driving system not yet available';
 default:return '';
 }
}
function canMove(m,x,z){
 if(Math.abs(x)>L-2||Math.abs(z)>L-2)return false;
 for(const [id,o] of Object.entries(SITES)){
  if(id==='kit'&&m.surface.kitRecovered||id==='hab'&&!m.surface.habDeployed)continue;
  if(id==='ship'){if(Math.hypot(x-o.x,z-o.z)<o.r+.24)return false;}
  else if(Math.hypot(x-o.x,z-o.z)<o.r+.30)return false;
 }return true;
}
export function stepSurface(m,input,dt){
 if(!Number.isFinite(dt)||dt<=0||dt>.1||m.player.healthPercent<=0)return;
 const p=m.player,s=m.surface;const v=p.positionM;
 let F=clamp(f(input.forward,0),-1,1),R=clamp(f(input.right,0),-1,1),n=Math.hypot(F,R);
 if(n>1){F/=n;R/=n;}
 const speed=input.sprint?3.6:1.55;
 const dx=(R*Math.cos(p.yawRad)-F*Math.sin(p.yawRad))*speed*dt,dz=(-F*Math.cos(p.yawRad)-R*Math.sin(p.yawRad))*speed*dt;
 if(canMove(m,v[0]+dx,v[2]))v[0]+=dx;
 if(canMove(m,v[0],v[2]+dz))v[2]+=dz;
 let ground=terrainHeight(v[0],v[2]);
 if(s.grounded){v[1]=ground;if(input.jump){s.grounded=false;s.velocityY=2.8;}}
 if(!s.grounded){s.velocityY-=ENV.gravityMps2*dt;v[1]+=s.velocityY*dt;if(v[1]<=ground&&s.velocityY<0){v[1]=ground;s.velocityY=0;s.grounded=true;}}
 const gameDt=ENV.playClockRate*dt;
 m.elapsedSimulationSeconds+=gameDt;
 m.solIndex=1+Math.floor(m.elapsedSimulationSeconds/ENV.solarDaySeconds);
 const rate=(!n?1:input.sprint?1.8:1.25)*(1+(100-p.suitPercent)/60+(100-p.helmetPercent)/45);
 p.oxygenPercent=clamp(p.oxygenPercent-gameDt/ENV.oxygenEVASeconds*100*rate,0,100);
 if(p.oxygenPercent<=0)p.healthPercent=clamp(p.healthPercent-gameDt/180*100,0,100);
}
export function rotateLook(m,dx,dy,settings){const p=m.player,k=.0025*settings.sensitivity;
 p.yawRad=((p.yawRad-dx*k+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
 p.pitchRad=clamp(p.pitchRad+dy*k*(settings.invertY?1:-1),-1.38,1.38);
}
