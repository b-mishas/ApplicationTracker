// Real storage/API and migration tests use disposable data only.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {fixtureData,fixtureSettings} from './test-fixtures.mjs';
import {interviewDetails,interviewHistoryText,updateStage,validateInterviews,hasSentApplication} from './status-history.mjs';
import {planInterviewMigration,migrateInterviews} from './migrate-interviews.mjs';
import {planApplications} from './export-applications.mjs';
import {validate} from './jsonschema.mjs';

const root=await fs.mkdtemp(path.join(tmpdir(),'jobtracker-rounds-'));
let server;
try{
 const original=fixtureData();
 Object.assign(original.jobs[0],{status:'Interview',interviewDate:'2026-12-01',applicationDate:'2026-11-25',applicationStatusText:'My wording'});
 original.jobs[1].interviewDate='';
 original.jobs[1].statusHistory=[{id:'old',status:'Interview',date:'2026-11-01'}];
 original.jobs[2].statusHistory=[{id:'legacy',status:'Interview',date:'2026-11-03'}];
 const before=JSON.stringify(original,null,2)+'\n';
 await fs.writeFile(path.join(root,'jobs.json'),before);
 await fs.writeFile(path.join(root,'settings.json'),JSON.stringify(fixtureSettings));
 const preview=await migrateInterviews({root});assert.equal(preview.changed,3);
 assert.equal(await fs.readFile(path.join(root,'jobs.json'),'utf8'),before);
 await assert.rejects(migrateInterviews({root,apply:true,expectedRevision:'stale'}));
 const migration=await migrateInterviews({root,apply:true,expectedRevision:preview.revision});
 assert.equal(await fs.readFile(path.join(root,migration.backup),'utf8'),before);
 const migrated=JSON.parse(await fs.readFile(path.join(root,'jobs.json'),'utf8'));
 assert.deepEqual(migrated.jobs[0].interviews,[{date:'2026-12-01',notes:''}]);
 assert.deepEqual(migrated.jobs[1].interviews,[{date:'',notes:''}]);
 assert(!interviewDetails(migrated.jobs[1]).hasInterview,'Explicit cleared dates suppress legacy dates');
 assert.equal(migrated.jobs[2].interviews[0].date,'2026-11-03');
 for(let i=0;i<original.jobs.length;i++){
  const {interviewDate,...old}=original.jobs[i],{interviews,...current}=migrated.jobs[i];
  assert.deepEqual(current,old,'Migration preserves every unrelated record field');
 }
 assert.equal((await migrateInterviews({root,apply:true,expectedRevision:migration.revision})).written,false);
 assert.deepEqual(planApplications([],original.jobs).rows,planApplications([],migrated.jobs).rows,'Migration preserves exports');
 const schema=JSON.parse(await fs.readFile(new URL('./inventory.schema.json',import.meta.url)));
 assert.deepEqual(validate(schema,migrated),[]);
 console.log('PASS: revision-guarded repeatable migration, byte-exact backup, explicit clears, legacy dates, schema, preserved fields and export output.');

 server=spawn(process.execPath,[fileURLToPath(new URL('./server.mjs',import.meta.url))],{env:{...process.env,PORT:'0',JOBTRACKER_DATA_DIR:root,JOBTRACKER_SETTINGS_FILE:path.join(root,'settings.json')},stdio:['ignore','pipe','pipe']});
 const base=await new Promise((resolve,reject)=>{
  let output='';server.stdout.on('data',chunk=>{output+=chunk;const match=output.match(/http:\/\/127\.0\.0\.1:\d+/);if(match)resolve(match[0]);});
  server.once('error',reject);server.once('exit',code=>reject(Error('Server exited: '+code)));server.stderr.on('data',chunk=>reject(Error(String(chunk))));
 });
 let state=await (await fetch(base+'/api/jobs')).json();
 const patch=async(payload,code=200)=>{
  const response=await fetch(base+'/api/jobs',{method:'PATCH',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({id:'fixture-0',revision:state.revision,...payload})});
  const result=await response.json();assert.equal(response.status,code,JSON.stringify(result));
  if(code===200)state=await (await fetch(base+'/api/jobs')).json();
  return result;
 };
 let added=await patch({status:'Interview',nextInterview:true});
 assert.equal(added.job.status,'Interview');assert.equal(added.job.interviews.length,2);
 assert(!Object.hasOwn(added.job,'interviewDate'));assert.equal(interviewDetails(added.job).interviewDate,'2026-12-01');
 assert.equal(state.data.jobs.filter(job=>interviewDetails(job).hasInterview).length,migrated.jobs.filter(job=>interviewDetails(job).hasInterview).length,'Counters count positions, not rounds');
 const undone=await patch({quickAction:'undo',undoToken:added.undoToken});
 assert.deepEqual(undone.job.interviews,migrated.jobs[0].interviews);
 added=await patch({status:'Interview',nextInterview:true});
 const rounds=[{date:'2026-12-01',notes:'Technical round <literal>'},{date:'2026-12-08',notes:''}];
 await patch({changes:{interviews:rounds,applicationStatusText:'Manual status'}});
 const notesOnly=await patch({changes:{interviews:[{...rounds[0],notes:'Changed notes'},rounds[1]]}});
 assert.equal(notesOnly.job.applicationStatusText,'Manual status','Notes do not rewrite manual status text');
 const reloaded=(await (await fetch(base+'/api/jobs')).json()).data.jobs[0];
 assert.equal(reloaded.interviews[0].notes,'Changed notes');assert.equal(interviewDetails(reloaded).interviewDate,'2026-12-08');
 assert(interviewHistoryText(reloaded).includes('Interview 2 08.12.2026'));
 assert(!interviewHistoryText(reloaded).includes('Changed notes'),'Notes stay out of generated exports');
 const clearedSecond=await patch({status:'Interview',interviews:[rounds[0],{date:'',notes:''}]});
 assert.equal(clearedSecond.job.status,'Interview');assert.equal(interviewDetails(clearedSecond.job).interviewDate,'2026-12-01');
 await patch({status:'Interview',interviews:rounds});
 const firstWithLater=await patch({status:'Interview',interviews:[{date:'',notes:'Keep these notes'},rounds[1]]});
 assert.equal(firstWithLater.job.status,'Interview','Later dates prevent rollback');
 await patch({status:'Interview',interviews:rounds});
 const clearedFirst=await patch({status:'Interview',interviews:[{date:'',notes:'Keep these notes'},{date:'',notes:''}]});
 assert.equal(clearedFirst.job.status,'Shortlisted');assert.equal(clearedFirst.job.interviews[0].notes,'Keep these notes');
 assert(hasSentApplication(clearedFirst.job),'Application date survives interview rollback');
 await patch({quickAction:'undo',undoToken:clearedFirst.undoToken});
 const three=[...rounds,{date:'2026-12-10',notes:''}];
 await patch({status:'Interview',interviews:three});
 const secondWithLater=await patch({status:'Interview',interviews:[rounds[0],{date:'',notes:''},three[2]]});
 assert.equal(secondWithLater.job.status,'Interview');
 const thirdClear=await patch({status:'Interview',interviews:[rounds[0],{date:'',notes:''},{date:'',notes:''}]});
 assert.equal(thirdClear.job.status,'Interview','Later-round clearing never rolls status back');
 await patch({status:'Offer',offerDate:'2026-12-09'});
 const offerClear=await patch({status:'Offer',interviews:[{date:'',notes:'Retained'}]});
 assert.equal(offerClear.job.status,'Offer','First-date rollback applies only to current Interview status');
 await patch({status:'Interview',interviews:[{date:'2026-12-01',notes:''}]});
 for(let i=1;i<8;i++)await patch({status:'Interview',nextInterview:true});
 assert.equal(state.data.jobs[0].interviews.length,8);
 const eight=structuredClone(state.data.jobs[0].interviews);
 await patch({status:'Interview',removeInterview:0},400);
 await patch({status:'Interview',removeInterview:1},400);
 const removed=await patch({status:'Interview',removeInterview:7});
 assert.deepEqual(removed.job.interviews,eight.slice(0,7));assert.equal(removed.job.status,'Interview');
 await patch({quickAction:'undo',undoToken:removed.undoToken});
 assert.deepEqual(state.data.jobs[0].interviews,eight,'Undo restores the removed round');
 await patch({changes:{interviews:[...rounds,{date:'2026-12-10',notes:'Round to remove'}]}});
 const removedDated=await patch({status:'Interview',removeInterview:2});
 assert.deepEqual(removedDated.job.interviews,rounds);assert.equal(removedDated.job.status,'Interview');
 await patch({quickAction:'undo',undoToken:removedDated.undoToken});
 assert.equal(state.data.jobs[0].interviews.at(-1).notes,'Round to remove');
 await patch({changes:{interviews:eight}});
 const limitRevision=state.revision;
 await patch({status:'Interview',nextInterview:true},400);
 for(const rounds of [[{date:'2026-02-30',notes:''}],[{date:'',notes:'x'.repeat(5001)}],Array.from({length:9},()=>({date:'',notes:''}))]){
  assert.throws(()=>validateInterviews(rounds));await patch({changes:{interviews:rounds}},400);
 }
 assert.equal(state.revision,limitRevision,'Rejected edits never modify inventory');
 const backward=await patch({status:'Applied'});assert.deepEqual(backward.job.interviews,[]);
 assert(!Object.hasOwn(backward.job,'interviewDate'));
 console.log('PASS: next rounds, 8-round cap, storage/reload, notes/manual text/export, latest date/counters, first/later date clearing, terminal status preservation, Undo, validation and backward correction.');

}finally{
 if(server){server.kill();await new Promise(resolve=>server.once('exit',resolve));}
 await fs.rm(root,{recursive:true,force:true});
}
