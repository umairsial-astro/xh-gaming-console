import {renderSurveyJournal} from './survey-scanner-world-v306.mjs';
// Backpack reads only the existing mission state. No new items or numerical conditions.
import {equipmentState,packOptions,packEquipment,usePackedEquipment,EQ_CAPS,conditionPercentLabel} from './equipment-state-v110.mjs';
import {EQUIPMENT_NAMES} from './astra-equipment-material-v117.mjs';
import {assignEquipmentIcon} from './equipment-icon-demand-v241.mjs';
import {currentTarget} from './surface-physics-machinery-mars-v124.mjs';
import {conditionsAt} from './weather-art-mars-v135.mjs';
import {isLocalSpace} from './local-space-state-v105.mjs';
export const PACK_ITEMS=Object.freeze(['tank','water','ration','patches','med']);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pct=v=>Number.isFinite(v)?clamp(v,0,100):0,fmtPct=v=>Math.round(pct(v))+'%',hr=v=>Number.isFinite(v)?(v/3600).toFixed(2)+' game h':'—';
const mins=v=>Number.isFinite(v)?(Math.max(0,v)/60).toFixed(1)+' min':'—';
const finiteCount=v=>Number.isFinite(v)?String(Math.max(0,Math.floor(v))):'—';
const clone=m=>structuredClone(m);
const stationNames={water:'Water supply',food:'Food supply','equipment-rack':'Supply rack','equipment-cradle':'Oxygen cradle','repair-equipment':'Maintenance supply','ship-locker':'Surveyor locker',oxygen:'Habitat oxygen reserve','ship-oxygen':'Surveyor oxygen reserve'};
const effect={tank:'Refill suit oxygen from stored reserve; unused oxygen stays packed.',water:'0.25 L pouch · restores up to 2 health in a sheltered cabin.',ration:'One meal · restores up to 4 health in a sheltered cabin.',patches:'One patch · repairs the more damaged suit or helmet by up to 24 points in a sheltered cabin.',med:'One kit · restores up to 12 health in a sheltered cabin.'};
const node=(doc,tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export function backpackSnapshot(m){
 const p=m.player,s=m.surface,eq=equipmentState(clone(m)),target=currentTarget(m),c=s.interior,space=isLocalSpace(m),roverCabin=m.roverCabinVisit?.mode==='walk',rover=!!s.rover?.driving,flight=!!(s.flight?.piloting||s.flight?.preparing),carrier=!!m.carrierVisit,scannerHeld=!c&&!space&&!carrier&&!rover&&!roverCabin&&!flight;
 const kit=s.habDeployed?'Deployed':s.kitRecovered?'Recovered':'Not collected';
 const cabin=c&&s.cabins?.[c.kind],stock=cabin?{tank:c.kind==='hab'?s.oxygenReserveSeconds:cabin.oxygenSeconds,water:Math.floor(cabin.waterL/.25+1e-7),ration:cabin.meals,patches:s.environment?.patchPacks?.[c.kind]??0,med:eq.medStock[c.kind]}:null;
 const opts=packOptions(clone(m),target);const items=PACK_ITEMS.map(id=>({id,amount:eq.pack[id],capacity:EQ_CAPS[id],near:opts.includes(id),stock:opts.includes(id)&&stock?stock[id]:null,pack:opts.includes(id)?packEquipment(clone(m),id,target):null,use:usePackedEquipment(clone(m),id)}));
 const vitals=[['Crew health',pct(p.healthPercent),'health'],['Suit condition',pct(p.suitPercent),'suit'],['Helmet condition',pct(p.helmetPercent),'helmet'],['Suit oxygen reserve',pct(p.oxygenPercent),'oxygen']];
 const status=[['Habitat kit',kit,s.habDeployed?'Active shelter':s.kitRecovered?'Deployment available at the shelter site':'Recover the physical supply crate first']];
 if(s.habDeployed||s.kitRecovered)status.push(['Habitat oxygen reserve',hr(s.oxygenReserveSeconds),s.habDeployed?'Finite shelter reserve · use at the station':'Stored until deployment']);
 if(s.environment){status.push(['Thermal stress',fmtPct(s.environment.thermalLoad),'Modeled environmental exposure'],['Last damage',s.environment.lastDamage||'—','Recorded gameplay condition']);}
 if(flight&&!carrier)status.push(['Surveyor energy',fmtPct(s.flight.energyPercent),'Finite flight reserve']);
 if(rover||roverCabin){status.push(['Rover charge',fmtPct(s.rover.chargePercent),'Finite vehicle reserve'],['Rover cabin air',hr(s.rover.cabinReserveSeconds),'Vehicle air reserve']);}
 if(cabin&&!space&&!carrier){status.push([c.kind==='hab'?'Habitat cabin air':'Surveyor cabin air',hr(cabin.airSeconds),'Finite cabin reserve'],['Cabin power',fmtPct(cabin.powerPercent),'Local cabin reserve'],['Cabin water',cabin.waterL.toFixed(2)+' L','Stored supply'],['Cabin meals',finiteCount(cabin.meals),'Stored supply'],...(c.kind==='ship'?[['Cabin oxygen',hr(stock.tank),'Refill station reserve']]:[]),['Cabin patch packs',finiteCount(stock.patches),'Station stock · not packed'],['Cabin first aid kits',finiteCount(stock.med),'Station stock · not packed']);}
 const readings=scannerHeld?conditionsAt(m.elapsedSimulationSeconds,p.positionM,s.flight?.altitudeM||0):null;
 const scannerLabel=scannerHeld?'In hand':carrier?'Stowed while aboard carrier / docked craft':rover||roverCabin?'Stowed in rover':space||flight?'Stowed during flight':c?'Stowed in cabin':'Stowed';
 return{vitals,status,scannerHeld,scannerLabel,readings,items,nearby:opts.length?stationNames[target]||'Matching supply station':null,cabin:!!cabin};
}
export function inventoryFeedback(world,message,{global=false}={}){world._inventoryNotice=String(message||'');const e=typeof document!=='undefined'?document.getElementById('inventory-status'):null;const inline=e&&world.overlay==='inventory';if(inline)e.textContent=world._inventoryNotice;if(global||!inline)world.onNotice(message);}
function makeSection(doc,heading,sub){const section=node(doc,'section','backpack-section'),head=node(doc,'div','backpack-section-head');head.append(node(doc,'h3','',heading));if(sub)head.append(node(doc,'p','',sub));section.append(head);return section;}
function statusRow(doc,name,value,detail){const r=node(doc,'div','inventory-row backpack-reading'),a=node(doc,'span','',name),b=node(doc,'strong','',value);r.append(a,b,node(doc,'small','',detail));return r;}
function icon(doc,src){const i=node(doc,'img','backpack-source-image');if(src)i.src=src;i.alt='';i.width=54;i.height=54;i.loading='lazy';return i;}
function actionButton(doc,id,name,valid,reason,fn){const b=node(doc,'button','backpack-action',name);b.type='button';b.dataset.inventoryAction=id+':'+name.toLowerCase();b.setAttribute('aria-label',name+' '+EQUIPMENT_NAMES[id]);b.disabled=!valid;if(reason){b.title=reason;b.setAttribute('aria-describedby','inventory-'+id+'-reason');}b.addEventListener('click',()=>{if(!b.disabled)fn();});return b;}
export function buildEquipmentRows(world,doc=document,snapshot=backpackSnapshot(world.m)){
 const busy=world.pickupBusy?.()===true;return snapshot.items.map(item=>{
 const {id,amount,capacity,near,stock,pack,use}=item,row=node(doc,'article','inventory-row equipment-item');row.dataset.equipmentId=id;row.tabIndex=-1;row.setAttribute('aria-label',EQUIPMENT_NAMES[id]);
 const photo=icon(doc,null);assignEquipmentIcon(photo,id,{isCurrent:()=>!world.disposed&&world.overlay==='inventory'});const title=node(doc,'span','backpack-equipment-title',EQUIPMENT_NAMES[id]),count=node(doc,'strong','backpack-equipment-count',id==='tank'?mins(amount)+' / '+mins(capacity):amount+' / '+capacity),sub=node(doc,'small','backpack-equipment-effect',effect[id]);
 const bar=node(doc,'progress','backpack-capacity');bar.max=capacity;bar.value=amount;bar.setAttribute('aria-label',EQUIPMENT_NAMES[id]+' packed capacity');
 const actions=node(doc,'div','equipment-actions'),reason=node(doc,'small','backpack-action-reason');reason.id='inventory-'+id+'-reason';
 if(near){const stockText=id==='tank'?mins(stock):finiteCount(stock)+' unit(s)';reason.textContent='Nearby stock: '+stockText+'. ';let failure=busy?'Physical pickup is being prepared.':pack?.ok?(typeof world.packPhysical!=='function'?'Physical pickup unavailable.':world.canPickup&&!world.canPickup()?'Stand safely near the physical supply.':''):pack?.message||'Unavailable';if(failure)reason.textContent+=failure+' ';actions.append(actionButton(doc,id,'Pack',!failure,failure||'Packing begins a physical pickup animation.',()=>world.packPhysical(id)));}
 const useFailure=busy?'Wait for the physical pickup to finish.':use.ok?'':use.message;reason.textContent=(reason.textContent||'')+(useFailure?'Use: '+useFailure:'Ready to use from the backpack.');
 actions.append(actionButton(doc,id,'Use',!useFailure,useFailure||effect[id],()=>{const result=usePackedEquipment(world.m,id);inventoryFeedback(world,result.message);world.inventory();world.updateHUD();}));
 row.append(photo,title,count,bar,sub,actions,reason);return row;});
}
export function renderBackpack(world,doc=document){
 const host=doc.getElementById('inventory-items'),active=doc.activeElement,focusId=active&&host.contains?.(active)?active.dataset?.inventoryAction:null,oldRow=active?.closest?.('[data-equipment-id]')?.dataset?.equipmentId,scroll=host.scrollTop||0,s=backpackSnapshot(world.m);
 const crew=makeSection(doc,'Crew & life support','Current modeled game state · condition percentages are simulated');const grid=node(doc,'div','backpack-vital-grid');for(const [name,value,key] of s.vitals){const card=node(doc,'div','backpack-vital'),label=node(doc,'span','',name),val=node(doc,'strong','',key==='oxygen'?fmtPct(value):conditionPercentLabel(value)),progress=node(doc,'progress','backpack-vital-progress');progress.value=value;progress.max=100;progress.setAttribute('aria-label',name);card.dataset.kind=key;card.dataset.low=String(value<20);card.append(label,val,progress);grid.append(card);}crew.append(grid);
 const scanner=node(doc,'article','backpack-scanner');scanner.append(icon(doc,'assets/hud/scanner.webp'));const sc=node(doc,'div','backpack-scanner-copy');sc.append(node(doc,'h4','','Environmental scanner'),node(doc,'p','',(world.planetSurface?.active?'Foreground historical survey · use the source scanner action in the field.':s.scannerLabel)+' · no simulated damage/condition percentage.'));if(!world.planetSurface?.active&&s.readings)sc.append(node(doc,'p','backpack-scanner-reading','Modeled local surface: '+Math.round(s.readings.temperatureK-273.15)+' °C · '+Math.round(s.readings.pressurePa)+' Pa · '+s.readings.windMps.toFixed(1)+' m/s.'));scanner.append(sc);crew.append(scanner);
 const packed=makeSection(doc,'Packed supplies','Storage slots show carried amount / maximum capacity. Zero means not carried.'),packGrid=node(doc,'div','backpack-equipment-grid');if(s.nearby)packed.append(node(doc,'p','backpack-nearby','Accessible station: '+s.nearby+' · Pack starts a physical pickup.'));else packed.append(node(doc,'p','backpack-nearby','No matching supply station within reach. Approach a station to pack more.'));packGrid.append(...world.equipmentRows(s));packed.append(packGrid);
 const status=makeSection(doc,'Shelter & vehicle reserves','Station and vehicle supplies are separate from the backpack.');const rg=node(doc,'div','backpack-reading-grid');rg.append(...s.status.map(a=>statusRow(doc,...a)));status.append(rg);
 const machines=world.machineRows?.()||[],sections=[packed,crew,status];if(machines.length){const machineSection=makeSection(doc,'Nearby work station / field samples','Actual available local actions and finite modeled records.');machineSection.append(...machines);sections.push(machineSection);}
 host.replaceChildren(...sections);renderSurveyJournal(world,host,doc);host.scrollTop=scroll;const statusEl=doc.getElementById('inventory-status');if(statusEl)statusEl.textContent=world._inventoryNotice||'Simulation paused · time and movement stop; explicit actions still apply.';
 if(focusId){const b=host.querySelector?.(`[data-inventory-action="${focusId}"]`);if(b&&!b.disabled)b.focus({preventScroll:true});else if(oldRow)host.querySelector?.(`[data-equipment-id="${oldRow}"]`)?.focus({preventScroll:true});}
}
