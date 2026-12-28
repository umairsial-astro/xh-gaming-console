// Exact original five backpack source images, requested only by real rows.
// Historical embedded source pack remains the fallback, not a synthetic icon.
const IDS=new Set(['tank','water','ration','patches','med']);
let pending=null;
function embedded(){if(!pending)pending=import('../assets/equipment/equipment-icons-v110.mjs').then(m=>m.default).catch(e=>{pending=null;throw e;});return pending;}
export function equipmentIconURL(id){return IDS.has(id)?new URL('../assets/equipment/icons-v241/'+id+'.webp',import.meta.url).href:null;}
export function assignEquipmentIcon(img,id,{isCurrent=()=>true,loadOriginal=embedded}={}){
 const url=equipmentIconURL(id);if(!img||!url)return false;
 const current=()=>img.isConnected!==false&&isCurrent();
 img.addEventListener('error',async()=>{
  if(!current())return;
  try{const source=await loadOriginal();if(!current())return;const exact=source?.[id];if(typeof exact!=='string'||!exact.startsWith('data:image/webp;base64,'))throw Error('Original icon unavailable');img.src=exact;}
  catch{if(current()){img.removeAttribute('src');img.title='Original source icon unavailable';}}
 },{once:true});
 img.src=url;return true;
}
