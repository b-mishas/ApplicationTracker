// The filled routine prompt is rebuilt from the user's Part A and the shipped Part B without losing either.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {syncRoutinePrompt,rebuildFromPersonal,RoutinePromptConflict} from './routine-prompt.mjs';

const root=await fs.mkdtemp(path.join(os.tmpdir(),'routine-prompt-'));
const file=name=>path.join(root,'agent',name);
const read=name=>fs.readFile(file(name),'utf8');
const write=(name,text)=>fs.writeFile(file(name),text);
const backups=async()=>(await fs.readdir(file('backups')).catch(()=>[])).sort();
const unchanged=async(fn,pattern)=>{
 const names=['PERSONAL_SETTINGS.md','ROUTINE_PROMPT.filled.md','.routine-prompt-sync.json'];
 const before=await Promise.all(names.map(name=>read(name).catch(()=>null))),backupsBefore=await backups();
 await assert.rejects(fn(),pattern);
 assert.deepEqual(await Promise.all(names.map(name=>read(name).catch(()=>null))),before);assert.deepEqual(await backups(),backupsBefore);
};
const routine=core=>'# Daily job-position search\n\n## Part A\n\n- Gmail label with job alerts: `{{GMAIL_LABEL}}`\n\n## Part B — Fixed core\n\n'+core+'\n\nEND OF SEARCH PROMPT\n';
const core=text=>'## Part B — Fixed core\n\n'+text+'\n\nEND OF SEARCH PROMPT\n';
try{
 await fs.mkdir(path.join(root,'agent'));
 const partA='# Daily job-position search\r\n\r\n## Part A — Personal settings\r\n\r\n- Gmail label with job alerts: `Jobs`\r\n\r\n';
 await write('ROUTINE_PROMPT.md',routine('Old rules.'));
 assert.equal(await syncRoutinePrompt(root),'none');
 await assert.rejects(read('PERSONAL_SETTINGS.md'),{code:'ENOENT'});
 // A v0.1.0 installation: Part A exists only in the filled prompt; migration keeps the bytes, so approvals stay valid.
 const legacy=partA+core('Old rules.');
 await write('ROUTINE_PROMPT.filled.md',legacy);
 assert.equal(await syncRoutinePrompt(root),'migrated');
 assert.equal(await read('PERSONAL_SETTINGS.md'),partA);assert.equal(await read('ROUTINE_PROMPT.filled.md'),legacy);assert.deepEqual(await backups(),[]);
 assert.equal(await syncRoutinePrompt(root),'current');
 // An update replaces Part B; the next Start carries Part A over unchanged. Our own output needs no backup.
 await write('ROUTINE_PROMPT.md',routine('New rules.'));
 assert.equal(await syncRoutinePrompt(root),'built');
 assert.equal(await read('ROUTINE_PROMPT.filled.md'),partA+core('New rules.'));assert.deepEqual(await backups(),[]);
 // Editing PERSONAL_SETTINGS.md is authoritative regardless of file times.
 const edited=partA.replace('`Jobs`','`Alerts`');await write('PERSONAL_SETTINGS.md',edited);
 const old=new Date(Date.now()-3600000);await fs.utimes(file('PERSONAL_SETTINGS.md'),old,old);
 assert.equal(await syncRoutinePrompt(root),'built');assert.equal(await read('ROUTINE_PROMPT.filled.md'),edited+core('New rules.'));
 // The previous working settings survive a Part A change, even though the old filled prompt was generated.
 const [lastGood]=(await backups()).filter(name=>name.startsWith('ROUTINE_PROMPT.filled-'));assert.equal(await fs.readFile(path.join(root,'agent','backups',lastGood),'utf8'),partA+core('New rules.'));
 // Only the filled prompt changed since the last build: keep that edit, back up the replaced personal copy.
 const direct=edited.replace('`Alerts`','`Direct`');await write('ROUTINE_PROMPT.filled.md',direct+core('New rules.'));
 assert.equal(await syncRoutinePrompt(root),'adopted');
 assert.equal(await read('PERSONAL_SETTINGS.md'),direct);
 const [personalBackup]=await backups();assert.match(personalBackup,/^PERSONAL_SETTINGS-.*\.md$/);assert.equal(await fs.readFile(path.join(root,'agent','backups',personalBackup),'utf8'),edited);
 // Both changed: a conflict writes nothing and keeps both copies; the user then chooses PERSONAL_SETTINGS.md explicitly.
 await write('PERSONAL_SETTINGS.md',direct.replace('`Direct`','`Mine`'));await write('ROUTINE_PROMPT.filled.md',direct.replace('`Direct`','`Theirs`')+core('New rules.'));
 await unchanged(()=>syncRoutinePrompt(root),RoutinePromptConflict);
 assert.equal(await rebuildFromPersonal(root),'built');
 assert.equal(await read('ROUTINE_PROMPT.filled.md'),direct.replace('`Direct`','`Mine`')+core('New rules.'));
 assert((await backups()).some(name=>name.startsWith('ROUTINE_PROMPT.filled-')),'the replaced filled prompt is backed up');
 // Malformed inputs fail without any write or backup.
 for(const bad of ['','\n','# Title only\n',partA+'## Part B\n','## Part A\n\nNo settings lines.\n',partA.replace('`Jobs`','`{{GMAIL_LABEL}}`')]){
  await write('PERSONAL_SETTINGS.md',bad);await unchanged(()=>syncRoutinePrompt(root),/PERSONAL_SETTINGS\.md must hold/);
 }
 await write('PERSONAL_SETTINGS.md',partA);await write('ROUTINE_PROMPT.md','no core');await unchanged(()=>syncRoutinePrompt(root),/no Part B/);
 // A legacy filled prompt without a usable Part A is not migrated.
 await fs.rm(file('PERSONAL_SETTINGS.md'));await write('ROUTINE_PROMPT.md',routine('New rules.'));await write('ROUTINE_PROMPT.filled.md',core('Only core.'));
 await unchanged(()=>syncRoutinePrompt(root),/no usable Part A/);
 assert.deepEqual((await fs.readdir(path.join(root,'agent'))).filter(name=>name.endsWith('.tmp')),[]);
 console.log('PASS: routine prompt: nothing before setup, byte-exact migration, Part B update, PERSONAL_SETTINGS authoritative regardless of timestamps, one-sided filled edit adopted with backup, two-sided conflict refused then resolved explicitly with backup, malformed inputs including unfilled {{...}} values refused without writes or backups, last working settings backed up on Part A changes.');
}finally{await fs.rm(root,{recursive:true,force:true});}
