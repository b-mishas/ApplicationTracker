// Inventory versions are independent of application, settings and discovery-batch versions.
import {interviewRounds,validateInterviews,interviewDetails,hasSentApplication,hasReceivedOffer,interviewHistoryText} from './status-history.mjs';
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {validate} from './jsonschema.mjs';
const schemas=new Map(await Promise.all([1,2].map(async version=>[version,JSON.parse(await readFile(new URL(version===1?'./inventory-v1.schema.json':'./inventory.schema.json',import.meta.url),'utf8'))])));
// v0.1.0's editor accepted 200-character groups although its schema said 100.
// Keep that released input valid on upgrade without altering the frozen schema file.
const legacyReader=structuredClone(schemas.get(1));legacyReader.$defs.record.properties.group.maxLength=200;schemas.set(1,legacyReader);
export const INVENTORY_SCHEMA_VERSION=2;
export function inventoryVersion(data){
 const version=data&&Object.hasOwn(data,'schemaVersion')?data.schemaVersion:1;
 if(!Number.isInteger(version)||![1,INVENTORY_SCHEMA_VERSION].includes(version))throw Error('Unsupported inventory schema version '+version+'. Update the tracker before opening this database.');
 return version;
}
export function validateInventory(data){
 const version=inventoryVersion(data);
 // Missing markers were accepted by the legacy runtime; null is explicitly invalid.
 const checked=data&&typeof data==='object'&&!Array.isArray(data)&&!Object.hasOwn(data,'schemaVersion')?{...data,schemaVersion:version}:data;
 const errors=validate(schemas.get(version),checked);
 if(errors.length)throw Error('Invalid inventory: '+errors.join('; '));
}
export function upgradeInventory(original){
 const from=inventoryVersion(original),data=structuredClone(original),changes=[];
 if(from===INVENTORY_SCHEMA_VERSION){
  for(const job of data.jobs){if(Object.hasOwn(job,'interviewDate'))throw Error('Schema 2 record '+job.id+' still contains legacy interviewDate.');if(Object.hasOwn(job,'interviews'))validateInterviews(job.interviews);}
  return {data,changes,from,to:INVENTORY_SCHEMA_VERSION,needed:false};
 }
 for(const job of data.jobs){
  const rounds=interviewRounds(job);validateInterviews(rounds);
  if(Object.hasOwn(job,'interviewDate')||!Object.hasOwn(job,'interviews')&&rounds.length){job.interviews=structuredClone(rounds);delete job.interviewDate;changes.push(job.id);}
 }
 data.schemaVersion=INVENTORY_SCHEMA_VERSION;
 return {data,changes,from,to:INVENTORY_SCHEMA_VERSION,needed:true};
}

export function verifyPreservation(before,after){
 if(before.jobs.length!==after.jobs.length)throw Error('Migration changed the position count.');
 for(let i=0;i<before.jobs.length;i++){
  const old=before.jobs[i],current=after.jobs[i];
  const {interviewDate,interviews,...oldFields}=old,{interviews:rounds,...newFields}=current;
  if(!isDeepStrictEqual(oldFields,newFields))throw Error('Migration changed unrelated fields for '+old.id);
  if(!isDeepStrictEqual(interviewDetails(old),interviewDetails(current))||hasSentApplication(old)!==hasSentApplication(current)||hasReceivedOffer(old)!==hasReceivedOffer(current)||interviewHistoryText(old)!==interviewHistoryText(current))throw Error('Migration changed application history for '+old.id);
 }
 const {schemaVersion:oldVersion,jobs:oldJobs,...oldRoot}=before,{schemaVersion:newVersion,jobs:newJobs,...newRoot}=after;
 if(!isDeepStrictEqual(oldRoot,newRoot))throw Error('Migration changed inventory metadata.');
}
