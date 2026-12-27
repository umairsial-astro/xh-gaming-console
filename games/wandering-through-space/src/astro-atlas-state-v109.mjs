/** Persist only finite, known celestial reference selections. No world waypoint/flight state. */
export const ATLAS_IDS=Object.freeze({
 solar:Object.freeze(['sol','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','moon','pluto','ceres','vesta','pallas','haumea','makemake','eris']),
 neighbors:Object.freeze(['sol','proxima','alpha-cen','barnard','epsilon-eri','gj887','ross128','gj15a','gj1061','teegarden']),
 cosmic:Object.freeze(['proxima','lmc','smc','m31']),
 sky:Object.freeze(['proxima','alpha-cen','barnard','epsilon-eri','gj887','ross128','gj15a','gj1061','teegarden'])
});
export const ATLAS_LAYERS=Object.freeze(Object.keys(ATLAS_IDS));
const defaultSelection={solar:'earth',neighbors:'proxima',sky:'proxima',cosmic:'m31'};
export function validAtlasDate(day){if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<'1800-01-01'||day>'2050-12-31')return false;const time=Date.parse(day+'T12:00:00Z');return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===day;}
export function normalizeAtlasState(raw={}){
 if(!raw||typeof raw!=='object')raw={};const layer=ATLAS_LAYERS.includes(raw.layer)?raw.layer:'solar',date=validAtlasDate(raw.date)?raw.date:'2026-12-26',selected={},marks={};
 for(const k of ATLAS_LAYERS){selected[k]=ATLAS_IDS[k].includes(raw.selected?.[k])?raw.selected[k]:defaultSelection[k];marks[k]=ATLAS_IDS[k].includes(raw.marks?.[k])?raw.marks[k]:null;}
 return {schema:1,layer,date,selected,marks};
}
export const readAtlasReference=mission=>normalizeAtlasState(mission?.astronomyReference);
export function writeAtlasReference(mission,raw){if(!mission||typeof mission!=='object')throw new TypeError('Mission required');return mission.astronomyReference=normalizeAtlasState(raw);}
