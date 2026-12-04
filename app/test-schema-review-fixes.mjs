// Regressions for the three schema-versioning review findings. Disposable data only.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {ensureCurrentInventory} from './migrate-interviews.mjs';
import {upgradeInventory} from './inventory-format.mjs';
import {commit,withLock} from './store.mjs';
import {importBatch} from './import-discoveries.mjs';
const original=JSON.parse(await fs.readFile(new URL('./test-fixtures/inventory-v1.json',import.meta.url)));
const root=await fs.mkdtemp(path.join(tmpdir(),'at-schema-review-fixes-')),file=path.join(root,'jobs.json');
let child,holder,release;
const write=async(data=original)=>{const text=JSON.stringify(data,null,2)+'\n';await fs.writeFile(file,text);return text;};
const reports=async()=>(await fs.readdir(path.join(root,'reports')).catch(()=>[])).filter(name=>name.startsWith('inventory-migration-'));
async function stop(){if(child&&child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;}child=null;}
function start(port){
 child=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env:{...process.env,PORT:String(port),JOBTRACKER_DATA_DIR:root,JOBTRACKER_SETTINGS_FILE:path.join(root,'settings.json')},stdio:['ignore','pipe','pipe']});
 return new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(Error('Server startup timeout')),15000);const fail=error=>{clearTimeout(timer);reject(error);};child.once('error',fail);child.once('exit',code=>fail(Error('Server exited '+code)));child.stderr.on('data',chunk=>fail(Error(String(chunk))));child.stdout.on('data',chunk=>{output+=chunk;if(output.includes('http://127.0.0.1:')){clearTimeout(timer);resolve();}});});
}
try{
 await fs.writeFile(path.join(root,'settings.json'),JSON.stringify({schemaVersion:1,exportLanguage:'en'}));
 // The port must be owned before any database migration occurs.
 let before=await write();holder=http.createServer((req,res)=>res.end('existing server'));
 await new Promise(resolve=>holder.listen(0,'127.0.0.1',resolve));
 await assert.rejects(start(holder.address().port),/EADDRINUSE/);await stop();
 assert.equal(await fs.readFile(file,'utf8'),before);assert.equal((await reports()).length,0);
 assert.equal(await(await fetch('http://127.0.0.1:'+holder.address().port)).text(),'existing server');
 const port=holder.address().port;await new Promise(resolve=>holder.close(resolve));holder=null;
 // A bound server returns 503 while waiting for the inventory lock; no route can edit v1 data.
 let locked;const acquired=new Promise(resolve=>locked=resolve);
 const holding=withLock(root,async()=>{locked();await new Promise(resolve=>release=resolve);});await acquired;
 const starting=start(port);starting.catch(()=>{});
 let gated=false;
 for(let attempt=0;attempt<100;attempt++){
  try{const response=await fetch('http://127.0.0.1:'+port+'/api/jobs');if(response.status===503){gated=true;break;}}catch{}
  await new Promise(resolve=>setTimeout(resolve,30));
 }
 assert(gated,'Requests are gated until migration succeeds');assert.equal(await fs.readFile(file,'utf8'),before);
 release();release=null;await holding;await starting;await stop();
 assert.equal(JSON.parse(await fs.readFile(file,'utf8')).schemaVersion,2);
 console.log('PASS: occupied-port startup leaves v1 bytes unchanged and bound requests wait until upgrade completes.');
 // Explicit malformed markers and invalid known types are rejected without replacing the file.
 const current=upgradeInventory(original).data;
 for(const version of [null,'1',false,0,99]){
  before=await write({...original,schemaVersion:version});await assert.rejects(ensureCurrentInventory(root),/Unsupported inventory schema/);assert.equal(await fs.readFile(file,'utf8'),before);
 }
 for(const data of [original,current])for(const bad of [{company:{}},{countries:'DE'},{sources:'invalid'},{statusHistory:'invalid'}]){
  const invalid=structuredClone(data);Object.assign(invalid.jobs[0],bad);before=await write(invalid);
  await assert.rejects(ensureCurrentInventory(root),/Invalid inventory/);assert.equal(await fs.readFile(file,'utf8'),before);
  await assert.rejects(commit(root,()=>{}),/Invalid inventory/);assert.equal(await fs.readFile(file,'utf8'),before);
 }
 before=await write({...original,schemaVersion:null});await assert.rejects(start(0),/Unsupported inventory schema/);await stop();assert.equal(await fs.readFile(file,'utf8'),before);
 // Preserve inputs accepted by the released editor, including its 200-character group limit.
 const longGroup=structuredClone(original);longGroup.jobs[0].group='g'.repeat(200);await write(longGroup);await ensureCurrentInventory(root);
 assert.equal(JSON.parse(await fs.readFile(file,'utf8')).jobs[0].group,longGroup.jobs[0].group);
 const missingMarker=structuredClone(original);delete missingMarker.schemaVersion;await write(missingMarker);await ensureCurrentInventory(root);
 assert.equal(JSON.parse(await fs.readFile(file,'utf8')).schemaVersion,2);
 console.log('PASS: malformed versions and declared v1/v2 field types fail before replacement or ordinary writes.');
 // Ordinary mutators cannot silently downgrade the root version.
 before=await write(current);await assert.rejects(commit(root,data=>{data.schemaVersion=1;}),/cannot downgrade/);assert.equal(await fs.readFile(file,'utf8'),before);
 // Every writer must verify staged bytes and record a version transition, even before first launch.
 before=await write();const count=(await reports()).length;
 await assert.rejects(commit(root,()=>{},{verifyTemporary:async tmp=>{const data=JSON.parse(await fs.readFile(tmp,'utf8'));data.jobs[0].notes='Unexpected staged edit';await fs.writeFile(tmp,JSON.stringify(data));}}),/differs from the verified write plan/);
 assert.equal(await fs.readFile(file,'utf8'),before);assert.equal((await reports()).length,count);
 const written=await commit(root,data=>{data.jobs[0].notes='Requested edit';});assert(written.report);assert.equal((await reports()).length,count+1);
 assert.equal(await fs.readFile(path.join(root,written.backup),'utf8'),before);
 assert.equal(JSON.parse(await fs.readFile(file,'utf8')).schemaVersion,2);
 const audit=JSON.parse(await fs.readFile(path.join(root,written.report),'utf8'));assert.equal(audit.from,1);assert.equal(audit.to,2);assert.equal(audit.targetRevision,written.revision);
 await write();const job=original.jobs[0],name='2026-12-04-first-import.json';
 const batch={schemaVersion:1,runId:'first-import',searchedAt:'2026-12-04T12:00:00Z',jobs:[{company:job.company,title:job.title,group:job.group,countries:job.countries,city:job.city,locationRaw:job.locationRaw,workMode:job.workMode,workModeRaw:job.workModeRaw,fit:job.fit,assessmentBasis:job.assessmentBasis,url:job.url,linkType:job.linkType,reasoning:'Refresh before first launch',gaps:'',seniority:'',postedDate:'',availability:'Unverified',observedAt:'2026-12-04T12:00:00Z',sources:job.sources.map(source=>({...source,file:name}))}]};
 const batchPath=path.join(root,name);await fs.writeFile(batchPath,JSON.stringify(batch));before=await fs.readFile(file,'utf8');const auditCount=(await reports()).length;
 for(const options of [{validateOnly:true},{dryRun:true}]){const result=await importBatch({root,batchPath,...options});assert.equal(result.exitCode,0,JSON.stringify(result));assert.equal(await fs.readFile(file,'utf8'),before);assert.equal((await reports()).length,auditCount);}
 const imported=await importBatch({root,batchPath});assert.equal(imported.exitCode,0,JSON.stringify(imported));assert.equal(JSON.parse(await fs.readFile(file,'utf8')).schemaVersion,2);assert.equal((await reports()).length,auditCount+1);
 console.log('PASS: mandatory staged readback/audit for ordinary writes and first import; preview/dry-run remain write-free.');
}finally{if(release)release();await stop();if(holder)await new Promise(resolve=>holder.close(resolve));await fs.rm(root,{recursive:true,force:true});}
