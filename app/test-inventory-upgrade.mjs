// Frozen v0.1.0 fixtures establish upgrade and backup recovery against the released contract.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validate} from './jsonschema.mjs';
import {INVENTORY_SCHEMA_VERSION} from './inventory-format.mjs';
import {migrateInterviews,ensureCurrentInventory,verifyPreservation} from './migrate-interviews.mjs';
import {readState,commit,ConflictError} from './store.mjs';
import {importBatch} from './import-discoveries.mjs';
import {interviewDetails,hasSentApplication,hasReceivedOffer} from './status-history.mjs';
import * as oldModel from './test-fixtures/status-history-v1.mjs';
const original=JSON.parse(await fs.readFile(new URL('./test-fixtures/inventory-v1.json',import.meta.url)));
const oldSchema=JSON.parse(await fs.readFile(new URL('./inventory-v1.schema.json',import.meta.url)));
assert.deepEqual(validate(oldSchema,original),[]);
const newSchema=JSON.parse(await fs.readFile(new URL('./inventory.schema.json',import.meta.url)));assert.equal(newSchema.properties.schemaVersion.const,INVENTORY_SCHEMA_VERSION);
const root=await fs.mkdtemp(path.join(tmpdir(),'at-schema-upgrade-'));
let child;
const file=path.join(root,'jobs.json'),originalText=JSON.stringify(original,null,2)+'\n';
const writeOriginal=()=>fs.writeFile(file,originalText);
async function start(){
 child=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env:{...process.env,PORT:'0',JOBTRACKER_DATA_DIR:root,JOBTRACKER_SETTINGS_FILE:path.join(root,'settings.json')},stdio:['ignore','pipe','pipe']});
 return new Promise((resolve,reject)=>{let out='';const timer=setTimeout(()=>reject(Error('Server startup timeout')),15000);child.stdout.on('data',chunk=>{out+=chunk;const m=out.match(/http:\/\/127\.0\.0\.1:\d+/);if(m){clearTimeout(timer);resolve(m[0]);}});child.stderr.on('data',chunk=>{clearTimeout(timer);reject(Error(String(chunk)));});child.once('error',reject);child.once('exit',code=>{clearTimeout(timer);reject(Error('Startup exit '+code));});});
}
async function stop(){if(child&&child.exitCode===null){const exited=new Promise(r=>child.once('exit',r));child.kill();await exited;}child=null;}
try{
 await writeOriginal();await fs.writeFile(path.join(root,'settings.json'),JSON.stringify({schemaVersion:1,exportLanguage:'en'}));
 const preview=await migrateInterviews({root});assert.equal(preview.from,1);assert.equal(preview.to,2);assert.equal(await fs.readFile(file,'utf8'),originalText);
 // A failed rename hook leaves the original and a recoverable byte-exact backup.
 await assert.rejects(migrateInterviews({root,apply:true,expectedRevision:preview.revision,beforeRename:()=>{throw Error('Simulated interruption');}}),/Simulated interruption/);
 assert.equal(await fs.readFile(file,'utf8'),originalText);assert(!(await fs.readdir(root)).some(name=>name.endsWith('.tmp')));
 // A failed candidate readback must never replace jobs.json.
 await assert.rejects(commit(root,()=>{}, {verifyTemporary:async(tmp)=>{await fs.writeFile(tmp,'{broken');JSON.parse(await fs.readFile(tmp,'utf8'));}}));
 assert.equal(await fs.readFile(file,'utf8'),originalText);
 const base=await start();const loaded=await(await fetch(base+'/api/jobs')).json();assert.equal(loaded.data.schemaVersion,2);verifyPreservation(original,loaded.data);
 const backups=await fs.readdir(path.join(root,'backups'));assert(backups.length>=1);
 const backup=await fs.readFile(path.join(root,'backups',backups.find(name=>name.startsWith('before-interview-rounds-'))),'utf8');assert.equal(backup,originalText);
 for(let i=0;i<original.jobs.length;i++){
  const old=original.jobs[i],now=loaded.data.jobs[i];
  assert.equal(interviewDetails(now).hasInterview,oldModel.interviewDetails(old).hasInterview);
  assert.equal(hasSentApplication(now),oldModel.hasSentApplication(old));assert.equal(hasReceivedOffer(now),oldModel.hasReceivedOffer(old));
 }
 assert((await fs.readdir(path.join(root,'reports'))).some(name=>name.startsWith('inventory-migration-')));
 await stop();const current=await fs.readFile(file,'utf8'),backupCount=(await fs.readdir(path.join(root,'backups'))).length;
 assert.equal((await ensureCurrentInventory(root)).written,false);assert.equal(await fs.readFile(file,'utf8'),current);
 await start();await stop();assert.equal((await fs.readdir(path.join(root,'backups'))).length,backupCount,'Subsequent launches do not remigrate');
 // The unchanged v1 discovery contract can refresh upgraded records without changing interviews.
 const job=loaded.data.jobs[0],batch={schemaVersion:1,runId:'schema-upgrade',searchedAt:'2026-12-04T12:00:00Z',jobs:[{company:job.company,title:job.title,group:job.group,countries:job.countries,city:job.city,locationRaw:job.locationRaw,workMode:job.workMode,workModeRaw:job.workModeRaw,fit:job.fit,assessmentBasis:job.assessmentBasis,url:job.url,linkType:job.linkType,reasoning:'Updated fixture',gaps:'',seniority:'',postedDate:'',observedAt:'2026-12-04T12:00:00Z',availability:'Unverified',sources:job.sources.map(source=>({...source,file:'2026-12-04-schema-upgrade.json'}))}]};
 const batchFile=path.join(root,'2026-12-04-schema-upgrade.json');await fs.writeFile(batchFile,JSON.stringify(batch));
 const imported=await importBatch({root,batchPath:batchFile});assert.equal(imported.exitCode,0,JSON.stringify(imported));
 const afterImport=(await readState(root)).data;assert.deepEqual(afterImport.jobs.find(j=>j.id===job.id).interviews,job.interviews);
 // Recovery restores exact original bytes, which the frozen released model/schema still read.
 await fs.writeFile(file,backup);const recovered=JSON.parse(await fs.readFile(file,'utf8'));assert.deepEqual(validate(oldSchema,recovered),[]);assert.deepEqual(recovered,original);
 assert.equal(oldModel.interviewDetails(recovered.jobs[0]).interviewDate,'2026-11-15');
 // A legacy writer changes a real user field, not just whitespace, before apply.
 const raced=await ensureCurrentInventory(root,{beforeApply:async attempt=>{
  if(!attempt){const latest=structuredClone(original);latest.jobs[0].notes='Concurrent legacy edit';await fs.writeFile(file,JSON.stringify(latest));}
 }});
 assert.equal(raced.written,true);assert.equal((await readState(root)).data.schemaVersion,2);
 assert.equal((await readState(root)).data.jobs[0].notes,'Concurrent legacy edit');
 assert.equal(JSON.parse(await fs.readFile(path.join(root,raced.backup),'utf8')).jobs[0].notes,'Concurrent legacy edit');
 // A current writer may complete the upgrade itself. Startup must reuse it without another write.
 await fs.writeFile(file,backup);let winningWrite,attempts=0;
 const alreadyUpgraded=await ensureCurrentInventory(root,{beforeApply:async()=>{
  attempts++;winningWrite=await commit(root,data=>{data.jobs[0].notes='Concurrent current edit';});
 }});
 assert.equal(attempts,1);assert.equal(alreadyUpgraded.written,false);
 assert.equal((await readState(root)).revision,winningWrite.revision);assert.equal((await readState(root)).data.jobs[0].notes,'Concurrent current edit');
 // Repeated contention is bounded: stop after one retry and preserve the latest writer's bytes.
 await fs.writeFile(file,backup);attempts=0;let latestText;
 await assert.rejects(ensureCurrentInventory(root,{beforeApply:async()=>{
  const latest=structuredClone(original);latest.jobs[0].notes='Concurrent edit '+(++attempts);latestText=JSON.stringify(latest);await fs.writeFile(file,latestText);
 }}),ConflictError);
 assert.equal(attempts,2);assert.equal(await fs.readFile(file,'utf8'),latestText);
 // Unsupported/corrupt replacement data must not be hidden by retrying non-conflict failures.
 await fs.writeFile(file,backup);attempts=0;
 await assert.rejects(ensureCurrentInventory(root,{beforeApply:async()=>{attempts++;await fs.writeFile(file,JSON.stringify({...original,schemaVersion:99}));}}),/Unsupported inventory schema/);
 assert.equal(attempts,1);assert.equal(JSON.parse(await fs.readFile(file,'utf8')).schemaVersion,99);
 await fs.writeFile(file,backup);
 console.log('PASS: startup re-check retains concurrent edits, reuses another completed upgrade, bounds retry and propagates unsupported versions.');
 await fs.writeFile(file,JSON.stringify({...original,schemaVersion:99}));const future=await fs.readFile(file,'utf8');
 await assert.rejects(ensureCurrentInventory(root),/Unsupported inventory schema/);await assert.rejects(start(),/Unsupported inventory schema/);await stop();assert.equal(await fs.readFile(file,'utf8'),future);
 await fs.writeFile(file,'{broken');await assert.rejects(ensureCurrentInventory(root));assert.equal(await fs.readFile(file,'utf8'),'{broken');
 await fs.writeFile(file,JSON.stringify({...original,schemaVersion:2}));await assert.rejects(ensureCurrentInventory(root),/Schema 2/);
 console.log('PASS: frozen release upgrade, actual first startup, repeated startup, staged-file/interruption failures, exact backup recovery, preservation, legacy import, audit and unsupported/malformed versions.');
}finally{await stop();await fs.rm(root,{recursive:true,force:true});}
