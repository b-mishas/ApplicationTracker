import {INVENTORY_SCHEMA_VERSION} from './inventory-format.mjs';
import {mkdir,writeFile,copyFile,readdir,constants} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dataRoot} from './config.mjs';
import {settingsFile,defaults} from './settings.mjs';
await mkdir(path.dirname(settingsFile),{recursive:true});
try{await writeFile(settingsFile,JSON.stringify(defaults,null,2)+'\n',{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;}
for (const folder of ['', 'incoming', 'incoming/imported', 'reports', 'backups', 'exports']) {
  await mkdir(path.join(dataRoot, folder), {recursive:true});
}
// Exclusive creation protects an existing inventory, even on repeated setup.
try {
  await writeFile(path.join(dataRoot,'jobs.json'), JSON.stringify({schemaVersion:INVENTORY_SCHEMA_VERSION,jobs:[]},null,2)+'\n', {flag:'wx'});
  console.log('Created empty inventory.');
} catch(error) {
  if(error.code!=='EEXIST')throw error;
  console.log('Existing inventory preserved.');
}
// Releases ship the blank profile in app/templates so an update never overwrites the user's copy; the source checkout keeps it one level up.
const app=fileURLToPath(new URL('.',import.meta.url));
const templates=[path.join(app,'templates','profile'),path.join(app,'..','templates','profile')].find(existsSync);
async function seed(from,to){
  await mkdir(to,{recursive:true});
  for(const entry of await readdir(from,{withFileTypes:true})){
    if(entry.isDirectory())await seed(path.join(from,entry.name),path.join(to,entry.name));
    else try{await copyFile(path.join(from,entry.name),path.join(to,entry.name),constants.COPYFILE_EXCL);}catch(e){if(e.code!=='EEXIST')throw e;}
  }
}
if(templates)await seed(templates,path.join(app,'..','profile'));
// After an update the shipped Part B changes; rebuild the filled routine prompt from the user's Part A. A failure must not stop the tracker.
try{const {syncRoutinePrompt}=await import('./routine-prompt.mjs');const result=await syncRoutinePrompt();if(!['none','current'].includes(result))console.log('Routine prompt: '+result+'.');}catch(error){console.error('Routine prompt not rebuilt: '+error.message);}
console.log(`Data: ${dataRoot}`);
