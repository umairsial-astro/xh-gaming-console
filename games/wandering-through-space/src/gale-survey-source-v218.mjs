// Exact existing independent Gale survey source registration. No terrain or optical request here.
export const GALE_SURVEY_RADIUS_M=3396190,GALE_SURVEY_PROJECTED=Object.freeze([8144344,-272664]),GALE_SURVEY_DATUM_M=-4497.83203125;
const rad=Math.PI/180;
export const GALE_SOURCE=Object.freeze({name:'Gale Crater representative site',latitudeDeg:GALE_SURVEY_PROJECTED[1]/GALE_SURVEY_RADIUS_M/rad,longitudeDeg:GALE_SURVEY_PROJECTED[0]/GALE_SURVEY_RADIUS_M/rad,datumElevationM:GALE_SURVEY_DATUM_M,sourcePostingM:2,nativeDEMPostingM:1,nativeOpticalPostingM:.25,registrationAccuracyM:100});
