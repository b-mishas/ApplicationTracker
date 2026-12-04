// Builds agent/ROUTINE_PROMPT.filled.md = the user's agent/PERSONAL_SETTINGS.md (title and Part A)
// + Part B of the shipped agent/ROUTINE_PROMPT.md. Updates replace only the shipped file; Start rebuilds.
// PERSONAL_SETTINGS.md is authoritative. agent/.routine-prompt-sync.json records the hashes of what the
// last build read and wrote, so an edit made directly in the filled prompt is told apart from a conflict.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';

const PART_A='## Part A',PART_B='## Part B';
const sha=text=>crypto.createHash('sha256').update(text).digest('hex');
const optional=async file=>{try{return await fs.readFile(file,'utf8');}catch(e){if(e.code==='ENOENT')return null;throw e;}};
async function writeAtomic(file,text){
 const tmp=file+'.'+process.pid+'.'+crypto.randomBytes(3).toString('hex')+'.tmp';
 try{await fs.writeFile(tmp,text);await fs.rename(tmp,file);}catch(e){await fs.rm(tmp,{force:true});throw e;}
}
export function validPartA(text){
 // Unresolved template values ({{GMAIL_LABEL}}) are not settings: a scheduled run would use them literally.
 return typeof text==='string'&&text.includes(PART_A)&&!text.includes(PART_B)&&!/\{\{[^}]*\}\}/.test(text)&&/^\s*[-*] \S/m.test(text.slice(text.indexOf(PART_A)));
}
export class RoutinePromptConflict extends Error{}

// Returns 'none' (not set up yet), 'migrated', 'adopted', 'built' or 'current'. Throws without writing on invalid input or a conflict.
export async function syncRoutinePrompt(root=fileURLToPath(new URL('..',import.meta.url))){
 const agent=path.join(root,'agent');
 const files={routine:path.join(agent,'ROUTINE_PROMPT.md'),personal:path.join(agent,'PERSONAL_SETTINGS.md'),filled:path.join(agent,'ROUTINE_PROMPT.filled.md'),record:path.join(agent,'.routine-prompt-sync.json')};
 const [routine,personal,filled,recordText]=await Promise.all(Object.values(files).map(optional));
 if(!routine?.includes(PART_B))throw Error('agent/ROUTINE_PROMPT.md has no Part B; restore it from the release ZIP.');
 let record=null;try{record=recordText&&JSON.parse(recordText);}catch{record=null;}
 const partB=routine.slice(routine.indexOf(PART_B));
 const filledPrefix=filled?.includes(PART_B)?filled.slice(0,filled.indexOf(PART_B)):null;
 let action='built',prefix=personal,personalBackup=false;
 if(personal===null){
  // Installations set up before PERSONAL_SETTINGS.md existed keep Part A only inside the filled prompt.
  if(filledPrefix===null)return 'none';
  if(!validPartA(filledPrefix))throw Error('agent/ROUTINE_PROMPT.filled.md has no usable Part A; nothing was changed. Ask the assistant to recreate agent/PERSONAL_SETTINGS.md.');
  prefix=filledPrefix;action='migrated';
 }else{
  if(!validPartA(personal))throw Error('agent/PERSONAL_SETTINGS.md must hold the title and a filled Part A (with its "## Part A" heading and settings lines), no unfilled {{...}} values and no Part B; nothing was changed.');
  const filledEdited=filled!==null&&record?.filled&&sha(filled)!==record.filled;
  if(filledEdited&&filledPrefix!==null&&filledPrefix!==personal){
   const personalEdited=record.personal!==sha(personal);
   if(personalEdited)throw new RoutinePromptConflict('Part A was changed in both agent/PERSONAL_SETTINGS.md and agent/ROUTINE_PROMPT.filled.md since the last build; nothing was changed. Copy the wanted settings into agent/PERSONAL_SETTINGS.md, then run node app/routine-prompt.mjs --use-personal.');
   if(!validPartA(filledPrefix))throw Error('agent/ROUTINE_PROMPT.filled.md was edited and has no usable Part A; nothing was changed.');
   // Only the filled prompt changed: keep that edit and make it the authoritative copy.
   prefix=filledPrefix;action='adopted';personalBackup=true;
  }
 }
 const next=prefix+partB;
 const writeRecord=()=>writeAtomic(files.record,JSON.stringify({personal:sha(prefix),filled:sha(next)},null,1)+'\n');
 if(filled===next&&personal===prefix){if(record?.personal!==sha(prefix)||record?.filled!==sha(next))await writeRecord();return 'current';}
 // Back up anything replaced that this script did not itself produce.
 const backups=path.join(agent,'backups'),stamp=new Date().toISOString().replace(/[:.]/g,'-')+'-'+crypto.randomBytes(2).toString('hex');
 const backup=async(name,text)=>{await fs.mkdir(backups,{recursive:true});await fs.writeFile(path.join(backups,name.replace('.md','-'+stamp+'.md')),text,{flag:'wx'});};
 if(personalBackup)await backup('PERSONAL_SETTINGS.md',personal);
 // Also keep the last working settings whenever Part A changes: the filled prompt may be their only surviving copy.
 if(filled!==null&&filled!==next&&(sha(filled)!==record?.filled||filledPrefix!==prefix))await backup('ROUTINE_PROMPT.filled.md',filled);
 if(personal===null)await fs.writeFile(files.personal,prefix,{flag:'wx'});
 else if(personal!==prefix)await writeAtomic(files.personal,prefix);
 if(filled!==next)await writeAtomic(files.filled,next);
 await writeRecord();
 return action;
}

// After a reported conflict the user decides; --use-personal rebuilds from PERSONAL_SETTINGS.md and backs up the filled prompt.
export async function rebuildFromPersonal(root=fileURLToPath(new URL('..',import.meta.url))){
 await fs.rm(path.join(root,'agent','.routine-prompt-sync.json'),{force:true});
 return syncRoutinePrompt(root);
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const index=process.argv.indexOf('--root'),root=index<0?undefined:path.resolve(process.argv[index+1]);
  const result=process.argv.includes('--use-personal')?await rebuildFromPersonal(root):await syncRoutinePrompt(root);
  console.log({none:'No agent/PERSONAL_SETTINGS.md or filled routine prompt yet; nothing to build.',migrated:'Created agent/PERSONAL_SETTINGS.md from the existing filled prompt.',adopted:'Kept the Part A edited directly in the filled prompt; agent/PERSONAL_SETTINGS.md now holds it (previous copy in agent/backups/).',built:'Rebuilt agent/ROUTINE_PROMPT.filled.md.',current:'agent/ROUTINE_PROMPT.filled.md is current.'}[result]);
 }catch(error){console.error(error.message);process.exitCode=1;}
}
