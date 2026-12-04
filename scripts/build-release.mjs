// Curate a release from pristine templates, never from the user's runtime/profile.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import JSZip from 'jszip';
import {auditRelease} from './audit-release.mjs';
import {INVENTORY_SCHEMA_VERSION} from '../app/inventory-format.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const packageInfo=JSON.parse(await fs.readFile(path.join(root,'package.json'),'utf8'));
const git=(...args)=>{const r=spawnSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error('Build from a Git checkout; git '+args.join(' ')+' failed: '+(r.stderr||r.error));return r.stdout.trim();};
// A release must match a commit, so a diagnostics file names the exact source. Test builds may opt out and are marked.
const shipped=['app','templates','START_HERE.html','THIRD_PARTY_NOTICES.md','package.json','package-lock.json','scripts/runtime-manifest.json','Application Tracker.cmd','Restart tracker.cmd','Stop tracker.cmd','Application Tracker.command','Restart tracker.command','Stop tracker.command'];
const uncommitted=git('status','--porcelain','--',...shipped);
if(uncommitted&&process.env.JOBTRACKER_ALLOW_DIRTY_BUILD!=='1')throw Error('Commit these shipped files first, or set JOBTRACKER_ALLOW_DIRTY_BUILD=1 for a test build:\n'+uncommitted);
const buildInfo={version:packageInfo.version,commit:git('rev-parse','HEAD'),...(uncommitted?{uncommitted:true}:{}),builtAt:new Date().toISOString()};
const manifest=JSON.parse(await fs.readFile(new URL('./runtime-manifest.json',import.meta.url),'utf8'));
const targets={
 'windows-x64':{filePart:'-win-x64.',runtime:'win-x64',os:'windows'},
 'windows-arm64':{filePart:'-win-arm64.',runtime:'win-arm64',os:'windows'},
 'mac-intel':{filePart:'-darwin-x64.',runtime:'darwin-x64',os:'mac'},
 'mac-apple-silicon':{filePart:'-darwin-arm64.',runtime:'darwin-arm64',os:'mac'}
};
const aliases={'win-x64':'windows-x64','win-arm64':'windows-arm64','mac-x64':'mac-intel','mac-arm64':'mac-apple-silicon'};
const args=process.argv.slice(2);
const target=aliases[args[1]]||args[1];
if(args.length&&!(args.length===2&&args[0]==='--target'&&Object.hasOwn(targets,target)))throw Error('Usage: node scripts/build-release.mjs [--target win-x64|win-arm64|mac-x64|mac-arm64]');
const selected=args.length?[target]:['windows-x64','mac-intel','mac-apple-silicon'];
const cache=process.env.JOBTRACKER_BUILD_CACHE||path.join(root,'.build-cache');await fs.mkdir(cache,{recursive:true});
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
// Git Bash can put GNU tar first on PATH. Windows tar accepts drive-letter archive paths.
const tar=process.platform==='win32'?path.join(process.env.SystemRoot||'C:/Windows','System32','tar.exe'):'tar';

async function refreshCheckoutRuntime(directory,name,executable,license){
 await fs.mkdir(directory,{recursive:true});
 const target=path.join(directory,name);
 const installed=await fs.readFile(target).catch(error=>{if(error.code!=='ENOENT')throw error;});
 if(!installed?.equals(executable)){
  // Replace in one step so a running Windows executable can remain in place.
  const temporary=target+'.'+crypto.randomUUID()+'.tmp';
  try{
   await fs.writeFile(temporary,executable,{mode:0o755,flag:'wx'});
   try{await fs.rename(temporary,target);}catch(error){
    if(process.platform!=='win32'||!installed||!['EBUSY','EPERM','EACCES'].includes(error.code))throw error;
    console.warn('Could not refresh '+target+' ('+error.code+'). The ZIP uses the verified runtime. If the tracker is running, stop it and rerun the build to refresh the checkout.');
    return;
   }
  }finally{await fs.rm(temporary,{force:true});}
 }
 await fs.writeFile(path.join(directory,'LICENSE'),license);
}
// Common buffers are read once and reused by each platform archive.
const shared=[];
const add=(name,data,executable=false)=>shared.push({name,data,executable});
async function tree(source,destination){
 for(const entry of await fs.readdir(source,{withFileTypes:true})){
  if(entry.isSymbolicLink())throw Error(`Unexpected symlink: ${source}/${entry.name}`);
  const from=path.join(source,entry.name),to=destination+'/'+entry.name;
  if(entry.isDirectory())await tree(from,to);else add(to,await fs.readFile(from),entry.name.endsWith('.command'));
 }
}
async function loadRuntime(item){
 const cached=path.join(cache,item.file);
 let bytes=await fs.readFile(cached).catch(()=>null);
 if(!bytes||digest(bytes)!==item.sha256){
  console.log('Downloading '+item.file);
  const response=await fetch('https://nodejs.org/dist/'+manifest.version+'/'+item.file,{signal:AbortSignal.timeout(180000)});if(!response.ok)throw Error('Download failed: '+response.status);
  bytes=Buffer.from(await response.arrayBuffer());if(digest(bytes)!==item.sha256)throw Error('Runtime checksum mismatch: '+item.file);
  await fs.writeFile(cached,bytes);
 }
 const platform=item.file.includes('-win-')?'win':'darwin',arch=item.file.includes('-arm64')?'arm64':'x64',prefix=`node-${manifest.version}-${platform}-${arch}`;
 let executable,license;
 if(platform==='win'){
  const zip=await JSZip.loadAsync(bytes);executable=await zip.file(prefix+'/node.exe').async('nodebuffer');license=await zip.file(prefix+'/LICENSE').async('nodebuffer');
 }else{
  const destination=path.join(cache,prefix);await fs.mkdir(destination,{recursive:true});
  const extracted=spawnSync(tar,['-xzf',cached,'-C',destination,'--strip-components=1',prefix+'/bin/node',prefix+'/LICENSE'],{encoding:'utf8',windowsHide:true});
  if(extracted.status!==0)throw Error('Could not extract Mac runtime: '+(extracted.stderr||extracted.error));
  executable=await fs.readFile(path.join(destination,'bin/node'));license=await fs.readFile(path.join(destination,'LICENSE'));
 }
 const runtime=`runtime/${platform}-${arch}`,name=platform==='win'?'node.exe':'node';
 // Also make the source checkout's starters usable without a global Node install.
 await refreshCheckoutRuntime(path.join(root,runtime),name,executable,license);
 console.log('Verified '+item.file);
 return {runtime,name,executable,license};
}
for(const name of ['setup-state.mjs','setup-progress.mjs','setup-reset.mjs','SETUP_WORKFLOW.md','capture-check.mjs','ledger.mjs','finish-run.mjs','read-posting.mjs','record-dropped.mjs','diagnostics.mjs','app.js','batch.schema.json','column-layout.mjs','config.mjs','countries.json','employer-workbook.mjs','entry-editor.mjs','entry-form.mjs','export-applications.mjs','group-colours.mjs','import-discoveries.mjs','index.html','inventory.schema.json','inventory-v1.schema.json','initialize.mjs','jsonschema.mjs','migrate-posted-dates.mjs','migrate-interviews.mjs','inventory-format.mjs','launch.mjs','port-settings.mjs','print-applications.mjs','README.md','SEARCH_WORKFLOW.md','self-check.mjs','settings-cli.mjs','server.mjs','settings.mjs','status-history.mjs','startup.mjs','store.mjs','style.css','view-model.mjs'])add('app/'+name,await fs.readFile(path.join(root,'app',name)));
// Files the user never opens live in app/, so the package root shows only START_HERE, the starters and the user's folders.
await tree(path.join(root,'node_modules'),'app/node_modules');
for(const name of ['agent','guides','profile'])await tree(path.join(root,'templates',name),name);
add('START_HERE.html',await fs.readFile(path.join(root,'START_HERE.html')));
for(const name of ['THIRD_PARTY_NOTICES.md','package.json','package-lock.json'])add('app/'+name,await fs.readFile(path.join(root,name)));
add('app/BUILD_INFO.json',JSON.stringify(buildInfo,null,2)+'\n');
add('settings/tracker.json',JSON.stringify({schemaVersion:1,exportLanguage:'en'},null,2)+'\n');
add('data/jobs.json',JSON.stringify({schemaVersion:INVENTORY_SCHEMA_VERSION,jobs:[]},null,2)+'\n');
const denyTerms=process.env.JOBTRACKER_RELEASE_DENY_TERMS_FILE?JSON.parse(await fs.readFile(process.env.JOBTRACKER_RELEASE_DENY_TERMS_FILE,'utf8')):[];
const dist=path.join(root,'dist');await fs.mkdir(dist,{recursive:true});
await fs.rm(path.join(dist,'Application-tracker.zip'),{force:true});
await fs.rm(path.join(dist,'Application-tracker.zip.sha256'),{force:true});
for(const target of selected){
 const config=targets[target];
 const item=manifest.artifacts.find(entry=>entry.file.includes(config.filePart));
 if(!item)throw Error('Missing manifest entry for '+target);
 const runtime=await loadRuntime(item);
 const archive=new JSZip();
 const addFile=(name,data,executable=false)=>archive.file('Application tracker/'+name,data,{unixPermissions:executable?0o100755:0o100644});
 for(const entry of shared)addFile(entry.name,entry.data,entry.executable);
 for(const name of config.os==='windows'?['Application Tracker.cmd','Restart tracker.cmd','Stop tracker.cmd']:['Application Tracker.command','Restart tracker.command','Stop tracker.command']){
  const content=await fs.readFile(path.join(root,name));
  // Shell scripts need LF even when Windows Git checks out source files with CRLF.
  addFile(name,name.endsWith('.command')?Buffer.from(content.toString().replace(/\r\n/g,'\n')):content,name.endsWith('.command'));
 }
 addFile(runtime.runtime+'/'+runtime.name,runtime.executable,true);
 addFile(runtime.runtime+'/LICENSE',runtime.license);
 for(const sub of ['incoming/imported','reports','backups','exports'])archive.folder('Application tracker/data/'+sub);
 addFile('app/RUNTIME_CHECKSUMS.json',JSON.stringify({version:manifest.version,artifacts:[item]},null,2)+'\n');
 const names=Object.keys(archive.files);
 if(names.some(n=>/^Application tracker\/(?:\.git(?:\/|$)|(?:CLAUDE|HANDOFF(?:_AGENT|_WRAPPER)?|PLAN|HISTORY|PORTABILITY)\.md$|agent\/ROUTINE_PROMPT\.filled\.md$|profile\/cv\/(?!README\.txt$))/.test(n)&&!n.endsWith('/')))throw Error('Private/developer content in release.');
 console.log(target+' release audit: '+JSON.stringify(await auditRelease(archive,{denyTerms})));
 const filename=`Application-tracker-${target}.zip`;
 const output=path.join(dist,filename);
 const contents=await archive.generateAsync({type:'nodebuffer',platform:'UNIX',compression:'DEFLATE',compressionOptions:{level:6}});
 await fs.writeFile(output,contents);
 await fs.writeFile(output+'.sha256',digest(contents)+'  '+filename+'\n');
 console.log('Release: '+output);
}
