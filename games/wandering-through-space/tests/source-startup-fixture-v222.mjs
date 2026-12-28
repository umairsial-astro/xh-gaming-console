/**
 * The production menu has no network/test hooks. Make a disposable copy of
 * that exact menu, replacing only its loader import with a fixture module
 * that uses the real exported createSurfaceModuleLoader's injection API.
 * All other modules and assets resolve to the current checkout. Never modify
 * the checked-out game source, browser session, or actual saved-game storage.
 */
import {mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
export function isolatedStartupMenu(){
 const dir=mkdtempSync(join(tmpdir(),'wts-source-menu-fixture-'));
 process.once('exit',()=>rmSync(dir,{recursive:true,force:true}));
 const src=join(dir,'src');mkdirSync(src);
 for(const name of readdirSync(join(root,'src')))if(name!=='menu-v142.mjs')symlinkSync(join(root,'src',name),join(src,name));
 for(const folder of ['assets','vendor'])symlinkSync(join(root,folder),join(dir,folder),'dir');
 const original=readFileSync(join(root,'src','menu-v142.mjs'),'utf8'),needle="import {loadSurfaceModules,startupDiagnostic} from './surface-module-readiness-v150.mjs';";
 assert.equal(original.split(needle).length,2,'fixture loader substitution must match exactly one real menu import');
 const copy=original.replace(needle,"import {loadSurfaceModules} from './fixture-startup-loader.mjs';import {startupDiagnostic} from './surface-module-readiness-v150.mjs';");
 writeFileSync(join(src,'menu-v142.mjs'),copy);
 writeFileSync(join(src,'fixture-startup-loader.mjs'),`
import {createSurfaceModuleLoader,startupModuleURLs} from './surface-module-readiness-v150.mjs';
// Same mandatory startup list and revision resolution as actual production,
// then inject only transport and native-import outcomes for this test process.
const mapped=startupModuleURLs(new URL('https://fixture.invalid/game/src/surface-module-readiness-v150.mjs'),globalThis.document);
export const loadSurfaceModules=createSurfaceModuleLoader({
 urls:mapped,
 probe:true,
 fetchImpl:(url,opts)=>globalThis.__surfaceProbe(url,opts),
 importImpl:url=>globalThis.__surfaceImport(url)
});
`);
 return pathToFileURL(join(src,'menu-v142.mjs')).href;
}
