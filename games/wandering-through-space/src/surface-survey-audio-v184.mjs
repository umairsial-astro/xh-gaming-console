// Existing original non-musical wind, heard only through the optional game
// external microphone on the active registered Gale foreground survey. The
// survey camera has no simulated suit, pressure cabin, instrument hull or life
// support; do not borrow those sounds from the preserved Astra mission.
// The sampled weather is a representative game climate, never live telemetry.
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const silent=Object.freeze({medium:'vacuum',listener:'external',cabinPressurized:false,externalMic:false,groundContact:false,hullContact:false,gasPath:false});
export function foregroundSurveyAudio(view,settings={},opts={}){
 const q={context:{...silent},survey:true,inside:false,driving:false,flying:false,suited:false,walking:false,deckWalking:false,breathAllowed:false,dust:false,dustAmount:0,gust:0,pressure:0,density:0};
 const loops=new Map(),out={q,loops,breathDemand:0,stepAsset:null,terrain:'fine'};
 if(opts.paused||settings.externalMic!==true||view?.active!==true||view.id!=='mars'||view.measured!==true||view.field?.measuredSourceValidated!==true||view.kind)return out;
 const wx=view.weather;
 if(wx?.type!=='representative-simulation'||wx.live!==false||![wx.pressurePa,wx.temperatureK,wx.windMps].every(Number.isFinite)||wx.pressurePa<=.01||wx.temperatureK<=0||wx.windMps<=0)return out;
 // Use the same existing representative CO2 density/reference gain as the
 // primary Mars game; no calibrated acoustic transmission or observed audio.
 q.context={...silent,medium:'atmosphere',externalMic:true};q.pressure=wx.pressurePa;q.density=wx.pressurePa/(191.18*wx.temperatureK);q.gust=wx.windMps;q.dustAmount=clamp(Number(wx.dustOpacity)||0);
 const pressure=clamp((q.pressure-.01)/.5),density=clamp(Math.sqrt(q.density/.016));
 // Dust modulation is a gain on the original wind only. The separate dust-
 // hull-contact foley is inappropriate here because no hull is represented.
 const gain=.56*pressure*density*clamp(q.gust/12)*(.8+.2*q.dustAmount);
 if(gain>0)loops.set('mars-wind',gain);
 return out;
}
export function surveyAudioFlags(view){return {scope:'foreground-survey:'+view.id,hatch:false,doors:'',doorFlags:{},seat:false,mode:'',actions:0,machineLog:-1};}
