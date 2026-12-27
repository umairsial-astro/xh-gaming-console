// One bounded measured USGS/NAIP crop, not a global Earth terrain or tide model.
export const RUBY=Object.freeze({id:'earth-ruby-beach-2017',halfExtentM:160,spacingM:4,side:81,datumNavd88M:4.9330028891563416,spawnX:-50,spawnZ:0,originEasting:393867,originNorthing:5284974});
const shoreline=[[0,92],[40,95],[80,100],[120,104],[160,103],[200,100],[240,95],[280,89],[320,85]];
export function decodeRubyGrid(buffer){if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==RUBY.side*RUBY.side*4)throw Error('Ruby Beach source grid size mismatch');const view=new DataView(buffer),arr=new Float32Array(RUBY.side*RUBY.side);for(let i=0;i<arr.length;i++){let v=view.getFloat32(i*4,true);if(!Number.isFinite(v))throw Error('Invalid source height');arr[i]=v;}return arr;}
export async function loadRubyGrid(fetchImpl=globalThis.fetch){const url=new URL('./height-grid.bin',import.meta.url),r=await fetchImpl(url.href);if(!r.ok)throw Error('Measured Ruby Beach height grid unavailable');return decodeRubyGrid(await r.arrayBuffer());}
export function rubyHeightAt(grid,x,z){if(!(grid instanceof Float32Array)||grid.length!==6561||![x,z].every(Number.isFinite)||Math.abs(x)>160||Math.abs(z)>160)return null;const u=(x+160)/4,v=(z+160)/4,i=Math.min(Math.floor(u),79),j=Math.min(Math.floor(v),79),fu=u-i,fv=v-j,A=grid[j*81+i],B=grid[j*81+i+1],C=grid[(j+1)*81+i],D=grid[(j+1)*81+i+1];return fu+fv<=1?A+(B-A)*fu+(C-A)*fv:D+(C-D)*(1-fu)+(B-D)*(1-fv);}
export function rubyGroundCoordinates(x,z){if(![x,z].every(Number.isFinite)||Math.abs(x)>160||Math.abs(z)>160)return null;return{crs:'EPSG:32610',easting:RUBY.originEasting+x,northing:RUBY.originNorthing-z};}
// Safety guard is deliberately conservative hand-traced gameplay restriction
// from the 2017 optical source. This is NOT a scientific waterline.
export function rubyCanWalk(grid,x,z,radius=.27){if(!Number.isFinite(radius)||radius<0||rubyHeightAt(grid,x,z)===null||Math.abs(x)>158-radius||Math.abs(z)>158-radius)return false;const south=z+160;let k=Math.min(7,Math.floor(south/40));const [a,b]=shoreline[k],[c,d]=shoreline[k+1],cut=b+(d-b)*(south-a)/(c-a)+3;return x+160-radius>=cut;}
// WGS84 UTM zone 10 inverse transverse Mercator, for source-display location.
// The UTM metre grid is the collision authority, not this display conversion.
export function rubyGeoAt(x,z){const c=rubyGroundCoordinates(x,z);if(!c)return null;const a=6378137,e2=.0066943799901413165,k=.9996,e1=(1-Math.sqrt(1-e2))/(1+Math.sqrt(1-e2)),ep=e2/(1-e2),M=c.northing/k,mu=M/(a*(1-e2/4-3*e2*e2/64-5*e2**3/256));
 const f=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+151*e1**3/96*Math.sin(6*mu)+1097*e1**4/512*Math.sin(8*mu),s=Math.sin(f),cs=Math.cos(f),t=Math.tan(f),T=t*t,C=ep*cs*cs,N=a/Math.sqrt(1-e2*s*s),R=a*(1-e2)/(1-e2*s*s)**1.5,D=(c.easting-500000)/(N*k);
 const lat=f-(N*t/R)*(D*D/2-(5+3*T+10*C-4*C*C-9*ep)*D**4/24+(61+90*T+298*C+45*T*T-252*ep-3*C*C)*D**6/720),lon=-123*Math.PI/180+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*ep+24*T*T)*D**5/120)/cs;
 return {...c,latitudeDeg:lat*180/Math.PI,longitudeDeg:lon*180/Math.PI};
}
