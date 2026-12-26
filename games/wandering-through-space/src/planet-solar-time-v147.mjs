// Public NASA scientific reference values. The fictional mission epoch is not
// an actual UTC epoch; local mean solar clock and seasons are game approximations.
// NASA GISS Mars24 https://www.giss.nasa.gov/tools/mars24/help/notes.html
// NASA/NSSDC https://nssdc.gsfc.nasa.gov/planetary/factsheet/
// NASA lunar noon-to-noon https://www.nasa.gov/wp-content/uploads/2009/07/143711main_once.and_.future.moon_.pdf
export const SOLAR_DAY_SECONDS=Object.freeze({mercury:4222.6*3600,venus:2802*3600,earth:86400,moon:29.53*86400,mars:88775.244,jupiter:9.9*3600,saturn:10.7*3600,uranus:17.2*3600,neptune:16.1*3600,pluto:153.3*3600});
export const MARS_TIME=Object.freeze({daySeconds:SOLAR_DAY_SECONDS.mars,yearSols:668.59,obliquityDeg:25.2,epochLsDeg:16.6,epochHour:10.5,epochLongitudeDeg:137.40000945,epochLatitudeDeg:-4.6000066});
const R=Math.PI/180,wrap=(n,m)=>((n%m)+m)%m,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),safe=(n,d)=>Number.isFinite(n)?n:d,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
// Seasonal angle varies with approximate Martian orbital eccentricity, not a
// live ephemeris. Kepler phase is seeded by the fictional landing season.
const e=.0934,peri=251*R,ls0=MARS_TIME.epochLsDeg*R,nu=ls0-peri,E0=2*Math.atan2(Math.sqrt(1-e)*Math.sin(nu/2),Math.sqrt(1+e)*Math.cos(nu/2)),M0=E0-e*Math.sin(E0);
function marsSeason(seconds){const mean=M0+2*Math.PI*seconds/(MARS_TIME.daySeconds*MARS_TIME.yearSols);let E=mean;for(let i=0;i<5;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));const n=2*Math.atan2(Math.sqrt(1+e)*Math.sin(E/2),Math.sqrt(1-e)*Math.cos(E/2));return wrap((n+peri)/R,360);}
export function sunClock({seconds=0,latDeg=0,lonDeg=0,epochLonDeg=0,epochHour=12,daySeconds,declinationDeg=0}){
 const sec=Math.max(0,safe(seconds,0)),lat=clamp(safe(latDeg,0),-90,90),lon=safe(lonDeg,epochLonDeg),hour=wrap(epochHour+24*sec/daySeconds+(wrap(lon-epochLonDeg+180,360)-180)/15,24),p=lat*R,d=declinationDeg*R,H=(hour-12)*15*R;
 const east=-Math.cos(d)*Math.sin(H),up=clamp(Math.sin(p)*Math.sin(d)+Math.cos(p)*Math.cos(d)*Math.cos(H),-1,1),north=Math.cos(p)*Math.sin(d)-Math.sin(p)*Math.cos(d)*Math.cos(H);
 // Center of Sun, flat geometric horizon: no refraction, terrain shadows,
 // topographic polar illumination or local weather correction.
 const a=Math.sin(p)*Math.sin(d),b=Math.cos(p)*Math.cos(d),cosH=b>1e-12?-a/b:a>0?-Infinity:Infinity;
 const fraction=cosH<=-1?1:cosH>=1?0:Math.acos(cosH)/Math.PI,daylightSeconds=daySeconds*fraction;
 return {hour,daySeconds,daylightSeconds,nightSeconds:daySeconds-daylightSeconds,sunriseHour:fraction>0&&fraction<1?12-12*fraction:null,sunsetHour:fraction>0&&fraction<1?12+12*fraction:null,polar:fraction===1?'polar day':fraction===0?'polar night':null,altitudeRad:Math.asin(up),direction:[east,up,-north],day:smooth(-.09,.20,up),latitudeDeg:lat,longitudeDeg:wrap(lon+180,360)-180,declinationDeg};
}
export function marsLocalSolar(seconds=0,latDeg=MARS_TIME.epochLatitudeDeg,lonDeg=MARS_TIME.epochLongitudeDeg){const sec=Math.max(0,safe(seconds,0)),ls=marsSeason(sec),dec=Math.asin(Math.sin(MARS_TIME.obliquityDeg*R)*Math.sin(ls*R))/R;return {...sunClock({seconds:sec,latDeg,lonDeg,epochLonDeg:MARS_TIME.epochLongitudeDeg,epochHour:MARS_TIME.epochHour,daySeconds:MARS_TIME.daySeconds,declinationDeg:dec}),lsDeg:ls,missionSol:1+Math.floor(sec/MARS_TIME.daySeconds)};}
export function moonLocalSolar(seconds=0,latDeg=.6740679943,lonDeg=23.4729395957){const sec=Math.max(0,safe(seconds,0)),declinationDeg=1.54*Math.sin(2*Math.PI*sec/(365.2422*86400));return sunClock({seconds:sec,latDeg,lonDeg,epochLonDeg:23.4729395957,epochHour:16.3,daySeconds:SOLAR_DAY_SECONDS.moon,declinationDeg});}
export function formatLocalTime(hour){const m=Math.floor(wrap(hour,24)*60+1e-7);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');}
export function formatEarthDuration(s){const n=Math.max(0,Math.round(s/60)),d=Math.floor(n/1440),h=Math.floor(n/60)%24,m=n%60;return (d?d+'d ':'')+h+'h '+String(m).padStart(2,'0')+'m';}
export function solarDayReference(id){if(id==='mars')return '24h 39m 35.244s mean solar day (Earth units)';const s=SOLAR_DAY_SECONDS[id];return Number.isFinite(s)?formatEarthDuration(s)+' mean solar day (Earth units)':null;}
export function formatElapsedMission(s){const n=Math.max(0,Math.floor(Number(s)||0)),d=Math.floor(n/86400),h=Math.floor(n/3600)%24,m=Math.floor(n/60)%60,sec=n%60;return (d?d+'d ':'')+[h,m,sec].map(x=>String(x).padStart(2,'0')).join(':');}
export function formatDurationSeconds(s){const n=Math.max(0,Math.round(s)),d=n<172800?0:Math.floor(n/86400),h=Math.floor(n/3600)-d*24,m=Math.floor(n/60)%60,ss=n%60;return (d?d+'d ':'')+h+'h '+String(m).padStart(2,'0')+'m '+String(ss).padStart(2,'0')+'s';}
export function sunlightCaption(q,{precise=false}={}){const total=Math.round(q.daySeconds),day=Math.min(total,Math.max(0,Math.round(q.daylightSeconds))),night=total-day,fmt=s=>{if(precise)return formatDurationSeconds(s);if(q.daySeconds===SOLAR_DAY_SECONDS.mars){const n=Math.round(s/60);return '≈'+Math.floor(n/60)+'h '+String(n%60).padStart(2,'0')+'m';}return '≈'+formatEarthDuration(s);};return q.polar?q.polar+' · '+fmt(day)+' day / '+fmt(night)+' night':'Day '+fmt(day)+' · Night '+fmt(night);}

