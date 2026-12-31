// Measured game-only support assessment, no scenery or mission mutation on a rejected candidate.
import {makeAstraLandingRampSpec} from './astra-landing-ramp-v226.mjs';
import {GROUND_CHAPTER} from './astra-ground-chapter-v226.mjs';
export function surfaceGroundLandingPlan(w,pose,liftM){
  const rec=w._astraGround,mod=w._astraGroundModule;if(!rec||!mod)return null;
  const key=pose.x+'/'+pose.z+'/'+pose.yaw;if(w._groundLandingAssessment?.key!==key){
   const park=mod.sampleAstraGalePark(rec.field,rec.root.children[0],{...pose,contextMesh:rec.root.children[1]}),ramp=park&&makeAstraLandingRampSpec(rec.field,park);
   w._groundLandingAssessment={key,park:park&&ramp?park:null,ramp};
  }
  const {park,ramp}=w._groundLandingAssessment;if(!park||!ramp)return null;
  const adjusted=rec.park.y+liftM-park.y;if(adjusted<4||adjusted>GROUND_CHAPTER.maxLiftM)return null;
  return {liftM:adjusted,commit:()=>{rec.park=park;w._astraGroundRamp=ramp;w._groundLandingAssessment=null;}};
}
