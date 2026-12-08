// Backup interval and pruning against disposable folders, never the live inventory.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {commit,pruneBackups,BACKUP_INTERVAL_MS} from './store.mjs';
import {fixtureData} from './test-fixtures.mjs';
import {upgradeInventory} from './inventory-format.mjs';

const DAY=864e5,MIN=60e3;
const name=(at,tag='jobs',i=0)=>`${tag}-${at}-${i.toString(16).padStart(6,'0')}.json`;
async function test(title,fn){
 const root=await fs.mkdtemp(path.join(tmpdir(),'at-backups-'));
 try{await fs.mkdir(path.join(root,'backups'));await fs.writeFile(path.join(root,'jobs.json'),JSON.stringify(upgradeInventory(fixtureData()).data));await fn(root,path.join(root,'backups'));console.log('ok -',title);}
 finally{await fs.rm(root,{recursive:true,force:true});}
}
const list=dir=>fs.readdir(dir).then(n=>n.sort());
const put=(dir,file)=>fs.writeFile(path.join(dir,file),'{}');
const edit=(root,opts)=>commit(root,d=>{d.jobs[0].notes=String(Math.random());},opts);
const ui={tag:'jobs',backupInterval:true};

await test('UI saves back up only when the newest automatic backup is at least 30 min old',async(root,dir)=>{
 const first=await edit(root,ui);assert(first.backup);
 const second=await edit(root,ui);assert.equal(second.written,true);assert.equal(second.backup,null);
 assert.equal((await list(dir)).length,1);
 await fs.rm(path.join(root,first.backup));await put(dir,name(Date.now()-BACKUP_INTERVAL_MS-MIN));
 assert((await edit(root,ui)).backup,'old backup is due');
 // A named backup does not count as a recent automatic one.
 for(const f of await list(dir))await fs.rm(path.join(dir,f));await put(dir,name(Date.now(),'before-dev-mocks'));
 assert((await edit(root,ui)).backup);
});

await test('imports, deletes and migrations always back up',async(root,dir)=>{
 await edit(root,ui);
 for(const tag of ['jobs-import','jobs-delete','before-posted-date-migration'])assert((await edit(root,{tag})).backup,tag);
 assert.equal((await list(dir)).length,4);
});

await test('a format conversion during a UI save always backs up',async(root,dir)=>{
 await put(dir,name(Date.now()-MIN));
 await fs.copyFile(new URL('./test-fixtures/inventory-v1.json',import.meta.url),path.join(root,'jobs.json'));
 const r=await edit(root,ui);assert(r.report);assert.match(path.basename(r.backup),/^before-inventory-upgrade-\d{13}-[0-9a-f]{6}\.json$/);
 // Later pruning must not remove the pre-upgrade copy, whichever writer converted.
 for(let i=0;i<40;i++)await put(dir,name(Date.now()-90*DAY-i*MIN,'jobs-import',i));
 await edit(root,{tag:'jobs-import'});assert((await list(dir)).includes(path.basename(r.backup)));
 assert((await list(dir)).length<30);
});

await test('future-dated names neither suppress backups nor get pruned',async(root,dir)=>{
 const future=name(Date.now()+DAY);await put(dir,future);
 assert((await edit(root,ui)).backup);
 const base=Date.UTC(2026,0,1);await pruneBackups(dir,{now:base});
 assert((await list(dir)).includes(future));
});

await test('pruning keeps the newest 20 plus the newest per UTC day within 30 days and never named backups',async(root,dir)=>{
 const now=Date.UTC(2026,11,8,12);
 for(let d=0;d<60;d++)for(let h=0;h<3;h++)await put(dir,name(now-d*DAY-h*MIN,d%2?'jobs-import':'jobs',d*3+h));
 await put(dir,name(now-90*DAY,'before-interview-rounds'));await put(dir,'manual-copy.json');
 await pruneBackups(dir,{now});
 const left=await list(dir);
 assert(left.includes(name(now-90*DAY,'before-interview-rounds',0))&&left.includes('manual-copy.json'));
 const auto=left.filter(f=>/^jobs/.test(f));
 // Newest 20 span days 0..6 (3 per day); days 7..29 add one each (the newest of that day); older days go.
 assert.equal(auto.length,20+23);
 for(let d=7;d<30;d++)assert(auto.includes(name(now-d*DAY,d%2?'jobs-import':'jobs',d*3)),`newest of day ${d}`);
 assert(!auto.some(f=>+f.split('-').at(-2)<now-30*DAY));
});

await test('the backup just made is always kept',async(root,dir)=>{
 const now=Date.UTC(2026,11,8,12),keep=name(now-100*DAY);await put(dir,keep);
 for(let i=0;i<25;i++)await put(dir,name(now-i*MIN,'jobs',i+1));
 await pruneBackups(dir,{now,keep});assert((await list(dir)).includes(keep));
 // Through commit: real save after many old backups.
 for(let i=0;i<40;i++)await put(dir,name(now-60*DAY-i*MIN,'jobs',100+i));
 const r=await edit(root,{tag:'jobs-import'});assert((await list(dir)).includes(path.basename(r.backup)));
 assert(!(await list(dir)).includes(name(now-60*DAY,'jobs',100)),'old backups pruned after the save');
});

await test('a failed save prunes nothing',async(root,dir)=>{
 const base=Date.now()-60*DAY;for(let i=0;i<30;i++)await put(dir,name(base-i*MIN,'jobs',i));
 const before=await list(dir),text=await fs.readFile(path.join(root,'jobs.json'),'utf8');
 await assert.rejects(edit(root,{tag:'jobs-import',beforeRename:()=>{throw Error('disk full');}}),/disk full/);
 const after=await list(dir);assert.equal(await fs.readFile(path.join(root,'jobs.json'),'utf8'),text);
 assert(before.every(f=>after.includes(f)));assert.equal(after.length,31,'the pre-write copy stays as well');
});

await test('a failed delete does not fail the save',async(root,dir)=>{
 const base=Date.now()-60*DAY;for(let i=0;i<25;i++)await put(dir,name(base-i*MIN,'jobs',i));
 let calls=0;const removeBackup=async()=>{calls++;throw Object.assign(Error('denied'),{code:'EPERM'});};
 const r=await edit(root,{tag:'jobs-import',removeBackup});assert.equal(r.written,true);assert(calls>0);
 assert.equal((await list(dir)).length,26,'nothing deleted, new backup added');
});

await test('a directory with a backup name is neither counted nor deleted',async(root,dir)=>{
 const fake=name(Date.now()-MIN);await fs.mkdir(path.join(dir,fake));
 assert((await edit(root,ui)).backup,'a recent-looking directory does not suppress the backup');
 assert((await list(dir)).includes(fake));
});
console.log('PASS: backup interval for UI saves, always-backup writers, conversions, future-dated names, pruning rules, kept new backup, failed save and failed delete.');
