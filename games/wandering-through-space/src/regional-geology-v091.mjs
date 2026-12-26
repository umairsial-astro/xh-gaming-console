// Fictional mapped field region. Shape parameters are original authored
// geology-inspired terrain, not a reconstruction of any observed planet.
export const REGION=Object.freeze({extentM:608,tileM:38,segments:512,id:'unknown-world-01',localSurveyM:152});
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function hash(x,z){let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function noise(x,z){const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;}
function mound(x,z,cx,cz,rx,rz,angle){let dx=x-cx,dz=z-cz,c=Math.cos(angle),s=Math.sin(angle);return Math.exp(-(((dx*c+dz*s)/rx)**2+((-dx*s+dz*c)/rz)**2));}
export function geology(x,z){
 const d=Math.max(Math.abs(x),Math.abs(z)),fade=smooth((d-43)/54);if(fade===0)return 0;
 // Asymmetric sedimentary ridges and long eroded valleys, offset from the
 // landing basin. The actual terrain mesh and physical height use this function.
 const north=53*mound(x,z,-35,-142,145,58,-.18)+44*mound(x,z,122,-183,77,60,.45);
 const west=69*mound(x,z,-215,65,78,142,.28)+32*mound(x,z,-349,-145,120,90,-.55);
 const east=39*mound(x,z,181,130,70,112,-.42)+55*mound(x,z,321,-180,133,75,.65);
 const south=44*mound(x,z,12,294,150,79,.15)+23*mound(x,z,-188,354,96,128,.7);
 const broad=north+west+east+south+18*(noise(x*.006+18,z*.006-13)-.4);
 const gully=18*mound(x,z,55,193,26,150,.28)+11*mound(x,z,-122,-215,30,142,-.45);
 const detail=(noise(x*.026+53,z*.026-22)-.5)*9+(noise(x*.095-93,z*.095+27)-.5)*2.6+(noise(x*.22+7,z*.22+41)-.5)*.65;
 const h=broad-gully+detail;const layer=Math.floor(h/5)*5+smooth((h/5)%1<0?1+(h/5)%1:(h/5)%1)*5;
 return fade*(h*.75+layer*.25);
}
export function terrainTone(x,z){return noise(x*.027+61,z*.027-12)*.72+noise(x*.13-21,z*.13+72)*.28;}
