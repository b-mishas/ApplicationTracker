// Preview first; --apply requires the revision printed by a fresh preview.
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dataRoot} from './config.mjs';
import {readState,commit,assertValidData,ConflictError} from './store.mjs';
import {upgradeInventory} from './inventory-format.mjs';
export {verifyPreservation} from './inventory-format.mjs';

export function planInterviewMigration(original){
 assertValidData(original);
 const plan=upgradeInventory(original);assertValidData(plan.data);return plan;
}
export async function migrateInterviews({root=dataRoot,apply=false,expectedRevision,beforeRename}={}){
 const before=await readState(root),plan=planInterviewMigration(before.data);
 const report={from:plan.from,to:plan.to,needed:plan.needed,mode:apply?'apply':'preview',revision:before.revision,positions:plan.data.jobs.length,changed:plan.changes.length,ids:plan.changes};
 if(!apply)return report;
 if(!expectedRevision)throw Error('Apply requires --expected-revision from a fresh preview.');
 const result=await commit(root,()=>plan.needed?{}:{skipWrite:true},{expectedRevision,tag:'before-interview-rounds',updateGroupColours:false,beforeRename});
 return {...report,...result};
}
export async function ensureCurrentInventory(root=dataRoot,{beforeApply}={}){
 // A concurrent writer (e.g. a scheduled import) may change the file between preview and apply; re-check once.
 for(let attempt=0;;attempt++){
  const preview=await migrateInterviews({root});
  if(!preview.needed)return {...preview,written:false};
  if(beforeApply)await beforeApply(attempt);
  try{return await migrateInterviews({root,apply:true,expectedRevision:preview.revision});}
  catch(error){if(!(error instanceof ConflictError)||attempt)throw error;}
 }
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2),options={};
  for(let i=0;i<args.length;i++){
   const key=args[i];
   if(key==='--apply')options.apply=true;
   else if(['--root','--expected-revision'].includes(key)&&args[i+1]&&!args[i+1].startsWith('--'))options[key==='--root'?'root':'expectedRevision']=args[++i];
   else throw Error('Unknown option or missing value: '+key);
  }
  console.log(JSON.stringify(await migrateInterviews(options),null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
