import {BODIES} from './cosmos-data-v160.mjs';
import {validFlight} from './navigation-flight-v160.mjs';
import {DATED_EXTENSION_SNAPSHOT} from './game-celestial-reference-mode-v177.mjs';
import {prepareExtensionWorld,extensionDate} from './horizons-extension-cache-v207.mjs';
export async function prepareMissionExtension(m,opts){const f=m.astraNavigation,owner=validFlight(f,id=>BODIES.find(b=>b.id===id))?f:m,r=owner.celestialReference;if(r?.mode!==DATED_EXTENSION_SNAPSHOT)return false;if(!extensionDate(r.epochMs))throw Error('Saved January source epoch outside verified segment');await prepareExtensionWorld(opts);return true;}
