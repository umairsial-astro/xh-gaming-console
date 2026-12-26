import * as T from '../vendor/three/three.module.min.js';
import {loadUserAstronaut,poseUserAstronaut} from '../src/antropik-astronaut-v100.mjs';
import {loadEquipment,poseEquipmentGrip,bodySocket,socketMatrix,META} from '../src/astra-equipment-v110.mjs';
import assert from 'node:assert/strict';
const a=await loadUserAstronaut({software:true}),scanner=await loadEquipment('scanner',{T,software:true});let tests=0;
for(const stance of ['stand','crouch','prone'])for(const gesture of ['none','raise','side','reach']){for(let i=0;i<18;i++)poseUserAstronaut(a,{stance,gesture,speed:1,dt:1/60,strideDistance:.03,grounded:true});assert(poseEquipmentGrip(T,scanner,a));const expected=bodySocket(T,a.userData.userRig,'handA');scanner.updateMatrix();const actual=scanner.matrix.clone().multiply(socketMatrix(T,META.scanner.markers.GRIP));assert(actual.elements.every((v,i)=>Math.abs(v-expected.elements[i])<1e-5));tests++}
console.log('Actual Antropik user rig grip alignment:',tests,'pose combinations');
