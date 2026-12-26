// Scientific reference atlas for the fictional game. In no case are these
// approximate data an operational navigation, launch, or trajectory solution.
export const AU_M=149597870700, LY_M=9460730472580800, PC_M=AU_M*648000/Math.PI;
export const J2000=2451545, CENTURY_DAYS=36525, D2R=Math.PI/180;
export const JPL_ELEMENTS='https://ssd.jpl.nasa.gov/planets/approx_pos.html';
export const JPL_PHYS='https://ssd.jpl.nasa.gov/planets/phys_par.html';
export const IAU_AU='https://www.iau.org/static/resolutions/IAU2012_English.pdf';
export const SOURCES={elements:JPL_ELEMENTS,physical:JPL_PHYS,units:IAU_AU,satellites:'https://ssd.jpl.nasa.gov/sats/phys_par/',archive:'https://exoplanetarchive.ipac.caltech.edu/docs/API_PS_columns.html',sun:'https://science.nasa.gov/sun/facts/'};
export const FRAME_INFO={
 solar:'Sun-centred J2000 mean ecliptic and equinox; x toward equinox, y along ecliptic, z toward ecliptic north. Distances in AU or metres.',
 neighbors:'Sun-centred Galactic longitude/latitude reported in NASA Archive, x toward galactic longitude 0°, y toward 90°, z north. Distances in pc or metres.',
 sky:'Equatorial right ascension/declination as reported by NASA Archive. Earth-facing static reference directions; not the sky of the fictional unknown world. Archive display does not report common coordinate observation epoch.'
};
// JPL Table 1, 1800–2050 AD. Elements [a,e,I,L,long.peri,long.node], rates /century.
// Radius and its nominal +/- uncertainty copied as numerical facts from JPL physical parameter table.
const rows=[
 ['mercury','Mercury','rocky',2439.4,.1,.330103,3.70,0.2408467,[.38709927,.20563593,7.00497902,252.25032350,77.45779628,48.33076593],[.00000037,.00001906,-.00594749,149472.67411175,.16047689,-.12534081],[15,1,1],'#c5b3a0'],
 ['venus','Venus','rocky',6051.8,1,4.86731,8.87,.61519726,[.72333566,.00677672,3.39467605,181.97909950,131.60246718,76.67984255],[.00000390,-.00004107,-.00078890,58517.81538729,.00268329,-.27769418],[20,1,4],'#d9ae73'],
 ['earth','Earth system','rocky',6371.0084,.0001,5.97217,9.80,1.0000174,[1.00000261,.01671123,-.00001531,100.46457166,102.93768193,0],[.00000562,-.00004392,-.01294668,35999.37244981,.32327364,0],[20,8,6],'#82c5d8'],
 ['mars','Mars','rocky',3389.50,.2,.641691,3.71,1.8808476,[1.52371034,.09339410,1.84969142,-4.55343205,-23.94362959,49.55953891],[.00001847,.00007882,-.00813131,19140.30268499,.44441088,-.29257343],[40,2,25],'#d47e5b'],
 ['jupiter','Jupiter','gas giant',69911,6,1898.125,24.79,11.862615,[5.20288700,.04838624,1.30439695,34.39644051,14.72847983,100.47390909],[-.00011607,-.00013253,-.00183714,3034.74612775,.21252668,.20469106],[400,10,600],'#cfb090'],
 ['saturn','Saturn','gas giant',58232,6,568.317,10.44,29.447498,[9.53667594,.05386179,2.48599187,49.95424423,92.59887831,113.66242448],[-.00125060,-.00050991,.00193609,1222.49362201,-.41897216,-.28867794],[600,25,1500],'#e0c799'],
 ['uranus','Uranus','ice giant',25362,7,86.8099,8.87,84.016846,[19.18916464,.04725744,.77263783,313.23810451,170.95427630,74.01692503],[-.00196176,-.00004397,-.00242939,428.48202785,.40805281,.04240589],[50,2,1000],'#7ec8c9'],
 ['neptune','Neptune','ice giant',24622,19,102.4092,11.15,164.79132,[30.06992276,.00859048,1.77004347,-55.12002969,44.96476227,131.78422574],[.00026291,.00005105,.00035372,218.45945325,-.32241464,-.00508664],[10,1,200],'#7796d5']
];
export const PLANETS=Object.freeze(rows.map(([id,name,kind,radiusKm,radiusSigmaKm,massE24,gravity,periodYr,base,rates,err,color])=>Object.freeze({id,name,kind,radiusM:radiusKm*1e3,radiusUncertaintyM:radiusSigmaKm*1e3,massKg:massE24*1e24,equatorialGravityMps2:gravity,periodYr,base:Object.freeze(base),rates:Object.freeze(rates),nominalPositionError:{longitudeArcsec:err[0],latitudeArcsec:err[1],distanceKm:err[2]*1000},color,source:JPL_ELEMENTS,physicalSource:JPL_PHYS,provenance:'JPL approximate modeled ephemeris; not observed live. '+(id==='earth'?'Position is Earth–Moon barycenter; physical properties are Earth.':'Position is JPL planetary element approximation.')})));
export const SUN=Object.freeze({id:'sol',name:'Sun',kind:'star',radiusM:695700000,color:'#ffe1a0',source:'https://science.nasa.gov/sun/facts/',provenance:'Reference Sun at heliocentric origin. Radius nominal/rounded; not physical size of display marker.'});
export const MOON=Object.freeze({id:'moon',name:'Moon',kind:'natural satellite',radiusM:1737400,radiusUncertaintyM:100,source:SOURCES.satellites,color:'#b8bfc7',provenance:'Physical size only here. Earth system position is barycenter; no independent lunar ephemeris in this atlas. Select the detailed source globe in Options.'});
const hms=(h,m,s)=>(h+m/60+s/3600)*15;
const dms=(sign,d,m,s)=>sign*(d+m/60+s/3600);
function host(id,name,RA,dec,dist,dp,dm,p,ps,l,b,color,ref,note=''){
 return Object.freeze({id,name,kind:'star system',raDeg:hms(...RA),decDeg:dms(...dec),distancePc:dist,distancePlusPc:dp,distanceMinusPc:dm,parallaxMas:p,parallaxSigmaMas:ps,galacticLongitudeDeg:l,galacticLatitudeDeg:b,color,source:'https://exoplanetarchive.ipac.caltech.edu/overview/'+ref,coordinateFrame:'Archive RA/Dec equatorial and Galactic longitude/latitude; coordinate reference epoch not specified in aggregate display',provenance:'Measured astrometry as summarized by NASA Exoplanet Archive; distances and uncertainties copied as listed; no proper-motion update, no live view. '+note});
}
export const NEARBY_STARS=Object.freeze([
 host('proxima','Proxima Centauri',[14,29,34.43],[-1,62,40,34.26],1.30119,.00034,.00035,768.5,.203021,313.92595,-1.91805,'#f5a38a','Proxima'),
 host('alpha-cen','α Centauri A/B',[14,39,40.90],[-1,60,50,6.53],1.347491,.002542,.002542,742.12,1.40,315.74188,-.68433,'#fff0bd','Proxima','Single marker uses component A’s reported direction and pair distance; binary not resolved.'),
 host('barnard','Barnard’s Star',[17,57,47.67],[1,4,44,16.73],1.826550,.000975,.000975,547.451,.289901,31.04815,14.08585,'#f69d88','Barnards%20star'),
 host('epsilon-eri','ε Eridani',[3,32,54.82],[-1,9,27,29.42],3.20260,.00483,.00483,312.219,.467348,195.84135,-48.05487,'#f4c99a','eps%20Eri'),
 host('gj887','GJ 887',[23,6,0.66],[-1,35,50,50.46],3.28679,.00049,.00049,304.219,.045097,5.09735,-65.98674,'#f7a48c','GJ%20887'),
 host('ross128','Ross 128',[11,47,45.02],[1,0,47,57.44],3.374540,.000805,.000805,296.307,.069922,270.15662,59.55577,'#f39c86','Ross%20128%20b'),
 host('gj15a','GJ 15 A',[0,18,27.04],[1,44,1,29.03],3.56228,.00055,.00055,280.690,.042903,116.69017,-18.44687,'#f8ae90','GJ%2015','Host primary; companion LHS 4 is not plotted separately.'),
 host('gj1061','GJ 1061',[3,36,0.78],[-1,44,30,51.52],3.67278,.00089,.00090,272.245,.0660788,251.87109,-52.90138,'#f69c85','GJ%201061'),
 host('teegarden','Teegarden’s Star',[2,53,4.59],[1,16,51,53.65],3.83078,.00398,.00397,261.015,.26896,160.29013,-37.03132,'#f49e83','teegarden')
]);
export const ID_MAP=Object.freeze(Object.fromEntries([SUN,MOON,...PLANETS,...NEARBY_STARS].map(o=>[o.id,o])));
export const TAU=Math.PI*2, normRad=a=>((a+Math.PI)%TAU+TAU)%TAU-Math.PI;
export function dateToJd(day){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(day);if(!m)throw new RangeError('Expected YYYY-MM-DD');const t=Date.parse(day+'T12:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==day)throw new RangeError('Invalid date');return t/86400000+2440587.5;}
const minJD=dateToJd('1800-01-01'),maxJD=dateToJd('2050-12-31');
export function elementsAt(planet,jd=J2000){
 if(!planet?.base||!Number.isFinite(jd)||jd<minJD||jd>maxJD)throw new RangeError('JPL Table 1 validity: 1800–2050');
 const T=(jd-J2000)/CENTURY_DAYS;return planet.base.map((x,i)=>x+planet.rates[i]*T);
}
function ellipsePoint(elements,E){const [a,e,I,L,peri,node]=elements,cI=Math.cos(I*D2R),sI=Math.sin(I*D2R),w=(peri-node)*D2R,N=node*D2R,cw=Math.cos(w),sw=Math.sin(w),cn=Math.cos(N),sn=Math.sin(N),xp=a*(Math.cos(E)-e),yp=a*Math.sqrt(1-e*e)*Math.sin(E);
 return [(cw*cn-sw*sn*cI)*xp+(-sw*cn-cw*sn*cI)*yp,(cw*sn+sw*cn*cI)*xp+(-sw*sn+cw*cn*cI)*yp,sw*sI*xp+cw*sI*yp];}
export function solarPositionAU(id,jd=J2000){
 if(id==='sol')return [0,0,0];
 const es=elementsAt(ID_MAP[id],jd),e=es[1],M=normRad((es[3]-es[4])*D2R);let E=M;
 for(let i=0;i<12;i++){const d=(M-E+e*Math.sin(E))/(1-e*Math.cos(E));E+=d;if(Math.abs(d)<1e-12)break;}
 return ellipsePoint(es,E);
}
export const solarPositionM=(id,jd)=>solarPositionAU(id,jd).map(x=>x*AU_M);
export function solarOrbitAU(id,jd=J2000,steps=128){if(!Number.isInteger(steps)||steps<16||steps>2048)throw new RangeError('invalid sampling');const e=elementsAt(ID_MAP[id],jd);return Array.from({length:steps+1},(_,i)=>ellipsePoint(e,i/steps*TAU));}
export function sphericalXYZ(lonDeg,latDeg,r=1){const l=lonDeg*D2R,b=latDeg*D2R,c=Math.cos(b);return [r*c*Math.cos(l),r*c*Math.sin(l),r*Math.sin(b)];}
export function galacticPositionPc(id){if(id==='sol')return [0,0,0];const o=ID_MAP[id];if(!o?.distancePc)throw new RangeError('No measured nearby-star coordinate');return sphericalXYZ(o.galacticLongitudeDeg,o.galacticLatitudeDeg,o.distancePc);}
export const galacticPositionM=id=>galacticPositionPc(id).map(x=>x*PC_M);
export function equatorialDirection(id){const o=ID_MAP[id];if(!o||!Number.isFinite(o.raDeg))throw new RangeError('No measured RA/Dec');return sphericalXYZ(o.raDeg,o.decDeg);}
export function separationM(a,b,layer,jd=J2000){let f=layer==='solar'?id=>solarPositionM(id,jd):galacticPositionM;const A=f(a),B=f(b);return Math.hypot(...A.map((x,i)=>x-B[i]));}
export function displayDistance(valueMeters){return valueMeters>=LY_M*.1?`${(valueMeters/LY_M).toFixed(3)} ly`:valueMeters>=AU_M*.01?`${(valueMeters/AU_M).toFixed(3)} AU`:`${Math.round(valueMeters/1000).toLocaleString('en-US')} km`;}
export function physicalSelection(id,layer='solar',jd=J2000){const o=ID_MAP[id];if(!o)return null;let xyz=null,distanceM=null,unit=null,frame=null;if(layer==='solar'&&(o.base||id==='sol')){xyz=solarPositionM(id,jd);distanceM=Math.hypot(...xyz);unit='AU';frame=FRAME_INFO.solar;}else if(layer==='neighbors'&&(o.distancePc||id==='sol')){xyz=galacticPositionM(id);distanceM=Math.hypot(...xyz);unit='pc';frame=FRAME_INFO.neighbors;}else if(layer==='sky'&&o.distancePc){xyz=equatorialDirection(id);distanceM=o.distancePc*PC_M;unit='direction';frame=FRAME_INFO.sky;}return {id,object:o,layer,xyz,distanceM,unit,frame,epoch:layer==='solar'?`JD ${jd.toFixed(1)} (treated as TDB; date-only approximation)`:'Archive snapshot; coordinate epoch unspecified',referenceOnly:true};}
