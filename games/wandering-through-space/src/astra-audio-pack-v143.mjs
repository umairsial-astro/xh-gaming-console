import {AstraAudioPack as Base} from './astra-audio-pack-v120.mjs';
import {FOLEY_ASSETS} from '../assets/audio/foley/manifest-v143.mjs';
export {SILENT_CONTEXT,canPlay,permittedRoutes} from './astra-audio-pack-v120.mjs';
// Keep original Astra audio manifest exact. Register new authored foley separately.
export class AstraAudioPack extends Base{
 async init(){await super.init();if(!this.manifest.assets.some(a=>a.id==='metal-deck-contact'))this.manifest={...this.manifest,assets:[...this.manifest.assets,...FOLEY_ASSETS]};return this;}
}