import {AstraAudioPack as Base} from './astra-audio-pack-v157.mjs';
import {BOUNDARY_WARNING_ASSETS} from '../assets/audio/foley/manifest-boundary-v158.mjs';
export {SILENT_CONTEXT,canPlay,permittedRoutes} from './astra-audio-pack-v157.mjs';
export class AstraAudioPack extends Base{
 async init(){await super.init();if(!this.manifest.assets.some(a=>a.id==='game-atmosphere-boundary-warning'))this.manifest={...this.manifest,assets:[...this.manifest.assets,...BOUNDARY_WARNING_ASSETS]};return this;}
}
