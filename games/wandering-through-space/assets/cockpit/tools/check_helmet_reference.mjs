/** Measure five nominal seated source-helmet poses against the authored roof profile.
 * Reads the existing repository model in memory; never copies its mesh into the pack.
 * Run: node tools/check_helmet_reference.mjs --output /tmp/helmet-reference.json
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const argv=process.argv.slice(2),opt=k=>{const i=argv.indexOf(k);return i<0?null:argv[i+1];};
let repo=opt('--repo');
if(!repo){for(const start of [process.cwd(),path.dirname(fileURLToPath(import.meta.url))]){let p=start;for(;;){if(fs.existsSync(path.join(p,'games/wandering-through-space/src/antropik-motion-v113.mjs'))){repo=p;break;}const q=path.dirname(p);if(q===p)break;p=q;}if(repo)break;}}
if(!repo)throw Error('Pass --repo pointing to xh-gaming-console');
const gamePath=path.join(repo,'games/wandering-through-space'),game=pathToFileURL(gamePath+'/').href;
const roofPath=opt('--roof')||path.join(gamePath,'assets/cockpit/reports/safe-roof-profile.json');
const roof=JSON.parse(fs.readFileSync(roofPath,'utf8')).fixed_knots_deck_xy_m;
function roofY(x){for(let i=0;i<roof.length-1;i++)if(x>=roof[i][0]&&x<=roof[i+1][0]){const t=(x-roof[i][0])/(roof[i+1][0]-roof[i][0]);return roof[i][1]*(1-t)+roof[i+1][1]*t;}throw Error('Helmet vertex beyond roof interpolation span');}
const {loadUserAstronaut,poseAstraClip}=await import(game+'src/antropik-motion-v113.mjs');
const T=await import(game+'vendor/three/three.module.min.js');
const actor=await loadUserAstronaut({software:true});actor.position.set(.65,0,-3.55);actor.rotation.y=Math.PI;
const poses=[];
for(const [name,yaw,pitch]of[['neutral',0,0],['left',.7,0],['right',-.7,0],['look_up',0,.35],['look_down',0,-.35]]){
 poseAstraClip(actor,'seated',0,{headYaw:yaw,headPitch:pitch});actor.updateMatrixWorld(true);
 const metrics=[];let samples=0,minGap=Infinity,tightest=null;
 for(const p of actor.userData.userRig.parts){
  if(!['helmet_astronaut_0','_'].includes(p.mesh.name))continue;
  const a=p.mesh.geometry.attributes.position,min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<a.count;i++){
   const v=new T.Vector3(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(p.mesh.matrixWorld),ar=v.toArray();
   for(let j=0;j<3;j++){min[j]=Math.min(min[j],ar[j]);max[j]=Math.max(max[j],ar[j]);}
   const gap=roofY(v.x)-.023-v.y;if(gap<minGap){minGap=gap;tightest=ar;}samples++;
  }
  metrics.push({part:p.mesh.name,min,max,vertices:a.count});
 }
 poses.push({pose:name,head_yaw_rad:yaw,head_pitch_rad:pitch,parts:metrics,vertex_samples:samples,minimum_vertical_gap_to_conservative_roof_minus23mm_m:minGap,tightest_helmet_vertex_deck_m:tightest});
}
const sourceFiles=['src/antropik-motion-v113.mjs','src/antropik-astronaut-v100.mjs','assets/models/antropik-astronaut-rig-v095.mjs','assets/models/antropik-astronaut-mesh0-v095.mjs','assets/models/antropik-astronaut-mesh1-v095.mjs','assets/models/antropik-astronaut-mesh2-v095.mjs','assets/models/antropik-astronaut-mesh3-v095.mjs','assets/astronaut-animations/astra-motion-clips-v113.mjs'].map(p=>({path:'games/wandering-through-space/'+p,sha256:createHash('sha256').update(fs.readFileSync(path.join(gamePath,p))).digest('hex')}));
const report={reference_commit:'10239d00422069c36f698a294a89f14f349429f5',method:'Existing Antropik mesh and seated action evaluated with original game loader. Actor deck translation[.65,0,-3.55],yawpi. Each helmet/visor vertex is compared with seven-knot canopy curve less23mm inner rib radius.',scope:'Five nominal seated head poses only; excludes camera-specific first-person rigid shell realignment, other seated clip times, combined seat slide/recline and human ergonomics. Source mesh is not distributed.',source_files:sourceFiles,reference_credit:{creator:'Antropik',title:'astronaut',url:'https://sketchfab.com/3d-models/astronaut-482bf87662fd4b378bcb3a2931d59ca3',license:'CC BY 4.0 (as credited in existing repository)',use:'In-memory fit reference only.'},poses,minimum_gap_m:Math.min(...poses.map(p=>p.minimum_vertical_gap_to_conservative_roof_minus23mm_m))};
const output=opt('--output')||'helmet-clearance-reference.json';fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,samples:poses.reduce((s,p)=>s+p.vertex_samples,0),minimum_gap_m:report.minimum_gap_m}));
