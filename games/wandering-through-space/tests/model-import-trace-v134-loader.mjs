import fs from 'node:fs';
export async function resolve(specifier,context,nextResolve){
 const r=await nextResolve(specifier,context);
 if(process.env.WTS_MODEL_TRACE&&r.url.startsWith('file:')&&r.url.includes('/assets/'))fs.appendFileSync(process.env.WTS_MODEL_TRACE,r.url+'\n');
 if(process.env.WTS_FAIL_SOURCE&&r.url.includes(process.env.WTS_FAIL_SOURCE))throw Error('Test-only source import failure');
 return r;
}
