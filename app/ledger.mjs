// The search run's ledger writes, so the lead no longer keeps its books in one-off scripts (JobTracker, 27 Nov: ingest.py,
// triage.py, resolve.py, fix1.py … rewrote run-ledger.jsonl by line number).
//   node app/ledger.mjs <run-id> add <finds file> [...]
//     Capture check against jobs.json, dropped and this run's ledger, then every find goes in at once: known → a
//     duplicate line with its record or dropped entry; repeat → its source onto the earlier line, no new line;
//     similar and new → pending (similar keeps what it resembles). Prints the capture lines; the file joins
//     run-completion.json `inputs`. Each find needs company, title and `source` (alert, board, portal name); if any find
//     lacks one, nothing is written and no file is listed as taken in, so a resume cannot skip it (exit 1: repair, add again).
//   node app/ledger.mjs <run-id> set <decisions file>
//     One decision per line: {"find": "<company | title | location | url as printed>", "state": …, other fields}.
//     `sameAs: "<find>"` marks the line a duplicate of that other ledger line and moves its sources there. Any error
//     (unknown find, bad state, no reason, a sameAs naming a line that is itself a sameAs duplicate) writes nothing, so
//     no cycle can hide both vacancies. When a line that others name in sameAs becomes a duplicate itself, those lines
//     are re-pointed to its new target, so every duplicate names a representative line (no A → B → C chains).
//   Exit codes: 0 written; 1 refused, nothing written (repair and run again); 2 jobs.json not found (wrong ROOT).
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {classify, describe, findOf, findLine, rowsOf} from './capture-check.mjs';

const STATES = new Set(['pending', 'assessed', 'excluded', 'duplicate']);
const folderOf = (root, runId) => path.join(root, 'reports', 'runs', runId);
const readLedger = file => fs.existsSync(file) ? rowsOf(file) : [];
const writeAtomic = (file, text) => { fs.writeFileSync(file + '.tmp', text); fs.renameSync(file + '.tmp', file); };
const writeLedger = (file, rows) => writeAtomic(file, rows.map(r => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''));
const keyOf = row => findLine(findOf(row));
const sourceOf = row => ({label: row.source, url: row.url || '', mail: row.mail || ''});
const addSources = (line, sources) => {
  line.sources ||= [];
  for (const s of sources) if (!line.sources.some(x => x.label === s.label && x.url === s.url && x.mail === s.mail)) line.sources.push(s);
};

export function add(root, runId, files) {
  const folder = folderOf(root, runId), file = path.join(folder, 'run-ledger.jsonl');
  if (!fs.existsSync(folder)) throw new Error(`run folder not found: ${folder}`);
  const ledger = readLedger(file), rows = files.flatMap(rowsOf), results = classify(root, rows, ledger);
  const errors = results.flatMap((r, i) => r.kind === 'invalid' ? [describe(r)] : !String(rows[i].source || '').trim() ? [`invalid | ${findLine(r.d)} (needs source)`] : []);
  if (errors.length) return {lines: errors, errors, counts: {invalid: errors.length}, ledger: ledger.length};
  const placed = [], printed = [], counts = {};
  results.forEach((r, i) => {
    const row = rows[i];
    // A link-less find with exactly the name of a link-less line of this run is that line: nothing could tell the two
    // apart later, and the dropped list and --open give them one identity too (27 Nov: 80 jobvector repeats).
    const sameName = r.kind === 'similar' && !r.d.url && !r.d.providerJobId && (r.hit.ledger ?? r.hit.call) !== undefined;
    const twin = sameName && (r.hit.ledger ?? placed[r.hit.call]);
    if (twin !== undefined && twin !== false && keyOf(ledger[twin]) === findLine(r.d) && !ledger[twin].url && !ledger[twin].providerJobId) r = {...r, kind: 'repeat', note: ' (same name, no link)'};
    counts[r.kind] = (counts[r.kind] || 0) + 1;
    printed.push(describe(r) + (r.kind === 'repeat' ? r.note || '' : ''));
    if (r.kind === 'repeat') {
      const target = r.hit.ledger ?? placed[r.hit.call];
      if (target !== undefined) { addSources(ledger[target], [sourceOf(row)]); placed[i] = target; return; }
    }
    const d = r.d, line = {company: d.company, title: d.title, location: d.location, url: d.url || '', provider: d.provider || '', providerJobId: d.providerJobId || '', source: row.source, sources: [sourceOf(row)], state: 'pending'};
    if (row.mail) line.mail = row.mail;
    if (r.kind === 'known') Object.assign(line, {state: 'duplicate', known: String(r.hit), reason: String(r.hit).startsWith('dropped') ? `previously ${r.hit}` : `known record ${r.hit}`});
    if (r.kind === 'similar') line.similar = String(r.hit) + (r.note || '');
    placed[i] = ledger.push(line) - 1;
  });
  writeLedger(file, ledger);
  const completion = path.join(folder, 'run-completion.json');
  if (fs.existsSync(completion)) {
    const rc = JSON.parse(fs.readFileSync(completion, 'utf8').replace(/^﻿/, ''));
    rc.inputs ||= [];
    for (const f of files) { const rel = path.relative(folder, path.resolve(f)).split(path.sep).join('/'); if (!rc.inputs.includes(rel)) rc.inputs.push(rel); }
    writeAtomic(completion, JSON.stringify(rc));
  }
  return {lines: printed, errors: [], counts, ledger: ledger.length};
}

// The one ledger line a find names: its only pending line, else its only line.
function locate(ledger, find) {
  const all = ledger.map((row, i) => keyOf(row) === find ? i : -1).filter(i => i >= 0);
  const pending = all.filter(i => ledger[i].state === 'pending');
  return pending.length === 1 ? pending[0] : all.length === 1 ? all[0] : all.length ? `ambiguous (${all.length} lines, ${pending.length} pending)` : 'not in the ledger';
}

export function set(root, runId, decisionsFile) {
  const file = path.join(folderOf(root, runId), 'run-ledger.jsonl'), ledger = readLedger(file), errors = [], changes = [];
  rowsOf(decisionsFile).forEach((dec, n) => {
    const where = `decision ${n + 1}`, {find, sameAs, ...fields} = dec || {};
    const i = locate(ledger, String(find || ''));
    if (typeof i === 'string') return errors.push(`${where}: ${find}: ${i}`);
    const state = sameAs ? 'duplicate' : fields.state;
    if (!STATES.has(state)) return errors.push(`${where}: state ${JSON.stringify(state)} is not pending, assessed, excluded or duplicate`);
    let target;
    if (sameAs) { target = locate(ledger, String(sameAs)); if (typeof target === 'string') return errors.push(`${where}: sameAs ${sameAs}: ${target}`); if (target === i) return errors.push(`${where}: sameAs names the same line`); }
    const reason = fields.reason || (sameAs ? `same vacancy as ${sameAs}` : '');
    if ((state === 'excluded' || state === 'duplicate') && !String(reason).trim()) return errors.push(`${where}: ${state} needs a reason`);
    changes.push({where, i, target, fields: {...fields, state, ...(reason ? {reason} : {}), ...(sameAs ? {sameAs} : {})}});
  });
  // A sameAs target must stay a representative after this whole call: one that is (or becomes) a sameAs duplicate
  // itself would chain, and A→B with B→A would leave neither vacancy pending.
  const final = i => changes.filter(c => c.i === i).reduce((row, c) => ({...row, ...c.fields}), ledger[i]);
  for (const c of changes) if (c.target !== undefined) { const t = final(c.target); if (t.state === 'duplicate' && t.sameAs) errors.push(`${c.where}: sameAs ${c.fields.sameAs} is itself a duplicate of ${t.sameAs}; name that line instead`); }
  if (errors.length) return {errors, updated: 0};
  for (const {i, target, fields} of changes) {
    const oldKey = keyOf(ledger[i]);
    Object.assign(ledger[i], fields);
    if (target === undefined) continue;
    addSources(ledger[target], ledger[i].sources || [sourceOf(ledger[i])]);
    // Lines that named this one now name its representative (their sources already came along with this line's).
    for (const row of ledger) if (row !== ledger[i] && row.state === 'duplicate' && row.sameAs === oldKey) row.sameAs = fields.sameAs;
  }
  writeLedger(file, ledger);
  return {errors, updated: changes.length};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), root = path.resolve('data');
  const [runId, command, ...files] = args;
  if (!runId || !['add', 'set'].includes(command) || !files.length || (command === 'set' && files.length > 1)) {
    console.error('Usage: node app/ledger.mjs <run-id> add <finds file> [...] | <run-id> set <decisions file>');
    process.exit(1);
  }
  // A wrong ROOT or a missing mount would make every find `new`: refuse, as the capture check does.
  if (!fs.existsSync(path.join(root, 'jobs.json'))) { console.error(`jobs.json not found in ${root}: run from the verified ROOT`); process.exit(2); }
  try {
    if (command === 'add') {
      const r = add(root, runId, files);
      console.log([...r.lines, `RESULT ${JSON.stringify({...r.counts, ledger: r.ledger, written: !r.errors.length})}`].join('\n'));
      if (r.errors.length) process.exitCode = 1;
    } else {
      const r = set(root, runId, files[0]);
      console.log([...r.errors, `RESULT ${JSON.stringify(r)}`].join('\n'));
      if (r.errors.length) process.exitCode = 1;
    }
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
