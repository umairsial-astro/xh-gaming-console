// Existing Options / Object Library bridge. Nothing is fetched until the user presses the guide's Atmosphere button.
const previewURL=new URL('../assets/atmosphere/options-preview-v125.html?embedded=1',import.meta.url);
export function attachAtmosphereGuide({root,button,slot,onOpen=()=>{},onClose=()=>{}}){
 if(!root||!button||!slot)throw Error('Atmosphere guide controls unavailable');
 let frame=null;const archive=root.querySelector('.archive-body'),doc=root.ownerDocument;
 const originalLabel=button.textContent;
 function close(restore=true){
  if(!frame)return false;
  frame.remove();frame=null;slot.hidden=true;if(archive)archive.hidden=false;
  button.setAttribute('aria-expanded','false');button.textContent=originalLabel;
  if(restore)onClose();return true;
 }
 function open(){
  if(frame)return false;onOpen();if(archive)archive.hidden=true;slot.hidden=false;
  frame=doc.createElement('iframe');frame.title='ASTRA atmosphere asset preview';frame.loading='lazy';frame.src=previewURL.href;
  frame.style.cssText='display:block;width:100%;height:clamp(240px,75dvh,820px);min-height:0;border:0;border-radius:10px;background:#08090a';
  slot.append(frame);button.setAttribute('aria-expanded','true');button.textContent='← Object library';return true;
 }
 const toggle=()=>frame?close():open();button.addEventListener('click',toggle);button.setAttribute('aria-expanded','false');slot.hidden=true;
 return {open,close,isOpen:()=>!!frame,destroy(){close(false);button.removeEventListener('click',toggle);}};
}
