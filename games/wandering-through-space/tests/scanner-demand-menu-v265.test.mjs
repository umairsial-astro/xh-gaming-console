import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const probe=new URL('./scanner-demand-menu-v265-probe.mjs',import.meta.url);
function run(args){const output=execFileSync(process.execPath,['--preserve-symlinks','--experimental-vm-modules',probe.pathname,...args],{encoding:'utf8',timeout:120000,maxBuffer:2e6});const line=output.split('\n').find(q=>q.startsWith('SCANNER_PROBE '));assert(line,output);return JSON.parse(line.slice(14));}
test('fresh actual source-ready compatibility FPP menu defers both hidden scanner roots; demand preserves exact bridge and handheld source',()=>{
 const baseline=run(['--baseline']),candidate=run([]);
 assert.equal(baseline.initial.imports,1);assert.equal(candidate.initial.imports,0);
 assert.equal(baseline.initial.canvases,2);assert.equal(candidate.initial.canvases,0);
 assert.deepEqual(candidate.scan,baseline.scan);assert.equal(candidate.scannerTriangles,baseline.scannerTriangles);assert.equal(candidate.scannerGeometryBytes,baseline.scannerGeometryBytes);
 // Both child probes independently assert exact accepted mission bytes and actual
 // bridge RGB/depth before/after scanner demand. Independent cold camera easing
 // may differ, so comparing two separately started frame hashes is not valid.
 console.log('native cold source import/canvases',baseline.initial,candidate.initial,'deferred scanner load ms',candidate.scannerMs,'actual scanner geometry bytes',candidate.scannerGeometryBytes);
});
