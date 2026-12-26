import {loadNativeAstraHabitat as original} from './astra-hab-native-material-v117.mjs';
import {repairHabExterior} from './hab-exterior-repair-v121.mjs';
export async function loadNativeAstraHabitat(options={}){const model=await original(options);return repairHabExterior(options.T,model,options);}
