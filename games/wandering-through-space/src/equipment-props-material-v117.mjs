import {loadEquipment,placeEquipmentInSlot,updateScanner} from './astra-equipment-material-v117.mjs';
import {RACK_SITE,CRADLE_SITE,equipmentState} from './equipment-state-v110.mjs';
export async function makeEquipmentFixtures(T,{software=false,quality='low'}={}){
 const root=new T.Group();root.name='Astra / native supply fixtures';
 // Existing Astra wing coordinates, against storage and airlock walls. Low props limit interior cost.
 const load=id=>loadEquipment(id,{T,quality:'low',software});
 const [rack,cradle,...items]=await Promise.all(['rack','cradle','med','scanner','water','ration','battery','sample','tank','tank'].map(load));
 rack.position.set(RACK_SITE.x,0,RACK_SITE.z);rack.rotation.y=Math.PI;root.add(rack);
 cradle.position.set(CRADLE_SITE.x,0,CRADLE_SITE.z);root.add(cradle);
 for(let i=0;i<6;i++)placeEquipmentInSlot(T,items[i],rack,'SLOT_'+(i+1));
 placeEquipmentInSlot(T,items[6],cradle,'TANK_L');placeEquipmentInSlot(T,items[7],cradle,'TANK_R');
 root.userData.items={med:items[0],water:items[2],ration:items[3],tankL:items[6],tankR:items[7]};return root;
}
export function syncEquipmentFixtures(root,m){if(!root)return;const i=root.userData.items,s=m.surface,e=equipmentState(m);i.med.visible=e.medStock.hab>0;i.water.visible=s.cabins.hab.waterL>=.25;i.ration.visible=s.cabins.hab.meals>=1;i.tankL.visible=s.oxygenReserveSeconds>0;i.tankR.visible=s.oxygenReserveSeconds>1800;}
