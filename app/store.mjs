// Shared transactional storage for jobs.json. The server and the discovery importer both write only through commit().
// A lock file serializes writers (also across processes), revisions detect stale readers, writes make backups
// (UI saves at most every 30 minutes; old automatic backups are pruned), and the file is replaced atomically.
// Readers never see a partial file.
import {readFile, rename, mkdir, copyFile, open, unlink, readdir} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {INVENTORY_SCHEMA_VERSION,inventoryVersion,upgradeInventory,validateInventory,verifyPreservation} from './inventory-format.mjs';
import {ensureGroupColours} from './group-colours.mjs';
import {STATUS_VALUES,validateMilestones} from './status-history.mjs';

export const STATUSES=STATUS_VALUES;
export const revision = s => crypto.createHash('sha256').update(s).digest('hex');
export class ConflictError extends Error { constructor(m) { super(m); this.code = 'CONFLICT'; } }
export class BusyError extends Error { constructor(m) { super(m); this.code = 'BUSY'; } }
export class DataError extends Error { constructor(m) { super(m); this.code = 'DATA'; } }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// `openLock` is a test seam for failures after the lock file was created; `remove` lets tests observe deletions.
// noDelete never deletes: the lock is released by renaming, and old released locks are kept.
export async function withLock(root, fn, {timeoutMs = 15000, noDelete = false, openLock = open, remove = unlink} = {}) {
  const lock = path.join(root, 'jobs.json.lock'), start = Date.now(), token = crypto.randomUUID();
  // Prefer delete; where deletion is forbidden (mounted folder in a scheduled session) rename instead, which also frees the lock.
  const release = async () => { try { if (noDelete) throw new Error('delete forbidden (simulated)'); await remove(lock); } catch { await rename(lock, `${lock}.released-${token}`); } };
  // Released locks are renamed (deleting is not allowed in scheduled Cowork sessions); purge old ones whenever deletion works.
  if (!noDelete) for (const f of await readdir(root).catch(() => [])) if (f.startsWith('jobs.json.lock.released-')) await remove(path.join(root, f)).catch(() => {});
  for (;;) {
    let h;
    try { h = await openLock(lock, 'wx'); } catch (e) {
      // Windows answers EPERM while another writer's released lock file is still being deleted: wait as for a held lock.
      const deleting = e.code === 'EPERM' && process.platform === 'win32';
      if (e.code !== 'EEXIST' && !deleting) throw e;
      // Age cannot prove that a writer is dead (especially across mounted filesystems).
      // Never steal locks. Recovery requires stopping all writers and explicit removal.
      if (Date.now() - start > timeoutMs) {
        if (deleting) throw e; // EPERM for the whole wait is a real permission problem, not a busy lock
        throw new BusyError('jobs.json is locked. Retry shortly; if the owner crashed, stop all writers before manually removing jobs.json.lock.');
      }
      await sleep(20 + Math.random() * 60);
      continue;
    }
    // The lock file is ours from here: a failure while writing its owner token is not contention. Close, free the lock, fail.
    try { await h.writeFile(JSON.stringify({token, pid: process.pid, at: new Date().toISOString()})); await h.close(); }
    catch (e) { await h.close().catch(() => {}); await release().catch(() => {}); throw e; }
    break;
  }
  try { return await fn(); } finally {
    const owner = await readFile(lock, 'utf8').then(JSON.parse).catch(() => null);
    if (owner?.token === token) await release();
  }
}

export function assertValidData(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.jobs)) throw new DataError('jobs.json must be an object with a jobs array.');
  const version=inventoryVersion(data);
  try{validateInventory(data);}catch(error){throw new DataError(error.message);}
  const ids = new Set();
  for (const j of data.jobs) {
    if (!j || typeof j.id !== 'string' || !j.id) throw new DataError('A position has no id.');
    if (ids.has(j.id)) throw new DataError(`Duplicate position id ${j.id}.`);
    ids.add(j.id);
    if(version===2&&Object.hasOwn(j,'interviewDate'))throw new DataError('Schema 2 cannot store legacy interviewDate.');
    if (!STATUSES.includes(j.status)) throw new DataError(`Position ${j.id} has invalid status ${j.status}.`);
    try{validateMilestones(j);}catch(error){throw new DataError(`Position ${j.id}: ${error.message}`);}
  }
}

export async function readState(root) {
  const raw = (await readFile(path.join(root, 'jobs.json'), 'utf8')).replace(/^﻿/, '');
  const data=JSON.parse(raw);inventoryVersion(data);
  return {raw, data, revision: revision(raw)};
}

async function atomicWrite(file, text, beforeRename, verifyTemporary) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(3).toString('hex')}.tmp`;
  try {
    const h = await open(tmp, 'w');
    try { await h.writeFile(text); await h.sync(); } finally { await h.close(); }
    if(verifyTemporary)await verifyTemporary(tmp);
    if (beforeRename) await beforeRename();
    for (let attempt = 0; ; attempt++) {
      try { await rename(tmp, file); return; }
      catch (e) { if (attempt < 20 && ['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) { await sleep(50); continue; } throw e; }
    }
  } catch (e) { await unlink(tmp).catch(() => {}); throw e; }
}

// Automatic backups; any other backups/ name (before-*, migrations, manual copies) is never pruned. The timestamp comes from the name.
const AUTO_BACKUP=/^jobs(?:-import|-delete)?-(\d{13})-[0-9a-f]{6}\.json$/;
export const BACKUP_INTERVAL_MS=30*60*1000,KEEP_NEWEST_BACKUPS=20,KEEP_DAILY_BACKUP_DAYS=30;
// Future-dated names are left out, so a clock change can neither suppress backups nor get them pruned.
const autoBackups=async(dir,now)=>(await readdir(dir,{withFileTypes:true}).catch(()=>[])).filter(e=>e.isFile()).map(({name})=>{const m=AUTO_BACKUP.exec(name);return m&&{name,at:+m[1]};}).filter(b=>b&&b.at<=now).sort((a,b)=>b.at-a.at);

// Keeps the newest 20 automatic backups, the newest per UTC day within 30 days, and `keep`. Failed deletes are ignored.
export async function pruneBackups(dir,{now=Date.now(),keep,remove=unlink}={}){
  const all=await autoBackups(dir,now),kept=new Set(all.slice(0,KEEP_NEWEST_BACKUPS).map(b=>b.name)),days=new Set();
  if(keep)kept.add(keep);
  for(const b of all){const day=new Date(b.at).toISOString().slice(0,10);if(now-b.at<KEEP_DAILY_BACKUP_DAYS*864e5&&!days.has(day)){days.add(day);kept.add(b.name);}}
  for(const b of all)if(!kept.has(b.name))await remove(path.join(dir,b.name)).catch(()=>{});
}

// backupInterval (ordinary UI saves): skip the backup while the newest automatic one is under 30 minutes old; format conversions always back up.
// mutate(data) edits the parsed data in place and may return {skipWrite:true, ...extra}. Returns {...extra, revision, written, backup}.
export async function commit(root, mutate, {expectedRevision, lock, beforeRename, tag = 'jobs', verifyTemporary, updateGroupColours=true, backupInterval=false, removeBackup} = {}) {
  return withLock(root, async () => {
    const file = path.join(root, 'jobs.json');
    const {data:original, revision: current} = await readState(root);
    if (expectedRevision && expectedRevision !== current) throw new ConflictError('The file changed. Reload before saving; copy any unsaved notes first.');
    assertValidData(original);
    // Every writer uses the same checked conversion before its requested edit.
    const plan=upgradeInventory(original),data=plan.data;
    assertValidData(data);
    if(plan.needed)verifyPreservation(original,data);
    if(updateGroupColours)ensureGroupColours(data);
    const result = (await mutate(data)) || {};
    if (result.skipWrite) return {...result, revision: current, written: false};
    if(inventoryVersion(data)!==INVENTORY_SCHEMA_VERSION)throw new DataError('A write cannot downgrade the inventory schema version.');
    if(updateGroupColours)ensureGroupColours(data);
    assertValidData(data);
    const next = JSON.stringify(data, null, 2) + '\n';
    const backups = path.join(root, 'backups'), now = Date.now();
    const recent = backupInterval && !plan.needed && (await autoBackups(backups, now)).some(b => now - b.at < BACKUP_INTERVAL_MS);
    // A conversion's pre-upgrade copy is the downgrade path: give it a name pruning never touches.
    const name = plan.needed && AUTO_BACKUP.test(`${tag}-${now}-000000.json`) ? 'before-inventory-upgrade' : tag;
    const backup = recent ? null : path.join('backups', `${name}-${now}-${crypto.randomBytes(3).toString('hex')}.json`);
    if (backup) { await mkdir(backups, {recursive: true}); await copyFile(file, path.join(root, backup)); }
    const metadata={backup,revision:current,targetRevision:revision(next)};
    let report;
    await atomicWrite(file,next,beforeRename,async tmp=>{
      // Optional test hooks cannot bypass mandatory validation of the staged bytes.
      if(verifyTemporary)await verifyTemporary(tmp,metadata);
      const staged=JSON.parse(await readFile(tmp,'utf8'));assertValidData(staged);
      if(!isDeepStrictEqual(staged,data))throw new DataError('Staged inventory differs from the verified write plan.');
      if(plan.needed){
        report=path.join('reports','inventory-migration-'+Date.now()+'-'+crypto.randomBytes(3).toString('hex')+'.json');
        await writeJsonAtomic(path.join(root,report),{from:plan.from,to:plan.to,ids:plan.changes,positionsBefore:original.jobs.length,positionsAfter:staged.jobs.length,...metadata,checks:'Passed: conversion preserves unrelated fields/counts/history; staged file matches the validated edit. Replacement attempted only after this report.'});
      }
    });
    // Only after the replacement succeeded; pruning never fails the save.
    if (backup) await pruneBackups(backups, {now, keep: path.basename(backup), remove: removeBackup}).catch(() => {});
    return {...result, revision: revision(next), written: true, backup,...(report?{report}:{})};
  }, lock);
}

export async function writeJsonAtomic(file, value) {
  await mkdir(path.dirname(file), {recursive: true});
  await atomicWrite(file, JSON.stringify(value, null, 2) + '\n');
}
