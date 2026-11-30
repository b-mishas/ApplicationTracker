import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {add, set} from './ledger.mjs';
import {open} from './capture-check.mjs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-'));
const runId = 'run-202611271816-test', folder = path.join(root, 'reports', 'runs', runId);
fs.mkdirSync(folder, {recursive: true});
fs.writeFileSync(path.join(root, 'jobs.json'), JSON.stringify({schemaVersion: 1, jobs: [
  {id: 'rec-1', company: 'Veltrum', title: 'Stored role', status: 'Dismissed', url: 'https://jobs.example.com/veltrum/1'},
]}));
fs.writeFileSync(path.join(root, 'reports', 'coverage.json'), JSON.stringify({dropped: [
  {provider: 'linkedin', providerJobId: '900', url: '', company: 'Nordkamm', title: 'Old drop', reason: 'low fit', droppedAt: '2026-11-20'},
]}));
fs.writeFileSync(path.join(folder, 'run-completion.json'), JSON.stringify({runId, status: 'started', inputs: []}));
const ledgerFile = path.join(folder, 'run-ledger.jsonl'), ledger = () => fs.readFileSync(ledgerFile, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const write = (name, rows) => { const f = path.join(folder, name); fs.writeFileSync(f, rows.map(r => JSON.stringify(r)).join('\n') + '\n'); return f; };
const kinds = lines => lines.map(l => l.split(' | ')[0]);

// First file: known record, previously dropped, new, a repeat in the same file, a link-less pair with one name, a
// link-less namesake elsewhere (similar), the known record again, and (first) a find without source.
const mailRows = [
  {company: 'Veltrum', title: 'Stored role', url: 'https://jobs.example.com/veltrum/1', source: 'LinkedIn alert'},
  {company: 'Nordkamm', title: 'Old drop', provider: 'linkedin', providerJobId: '900', url: 'https://www.linkedin.com/jobs/view/900/', source: 'LinkedIn alert'},
  {company: 'Corvid Bio', title: 'Protein Engineer', location: 'Basel', provider: 'linkedin', providerJobId: '501', url: 'https://www.linkedin.com/jobs/view/501/', source: 'LinkedIn alert', mail: 'm1'},
  {company: 'Corvid Bio', title: 'Protein Engineer', location: 'Basel', provider: 'linkedin', providerJobId: '501', url: 'https://www.linkedin.com/jobs/view/501/', source: 'LinkedIn alert', mail: 'm2'},
  {company: 'Halden GmbH', title: 'Data Steward', location: 'Köln', source: 'jobvector alert', mail: 'm3'},
  {company: 'Halden GmbH', title: 'Data Steward', location: 'Köln', source: 'jobvector alert', mail: 'm4'},
  {company: 'Halden GmbH', title: 'Data Steward', source: 'jobvector alert', mail: 'm5'},
  {company: 'Veltrum', title: 'Stored role', url: 'https://jobs.example.com/veltrum/1', source: 'Indeed alert'},
  {company: 'Nosource', title: 'Scientist'},
];
// Codex review: a find that needs repair must not leave its file marked as taken in, or a resume skips it.
let mailA = write('mail-A.jsonl', mailRows);
const refusedAdd = add(root, runId, [mailA]);
assert.deepEqual(refusedAdd.errors, ['invalid | Nosource | Scientist | Unknown (needs source)']);
assert.ok(!fs.existsSync(ledgerFile), 'nothing written while a find needs repair');
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(folder, 'run-completion.json'), 'utf8')).inputs, [], 'file not marked as taken in');
mailA = write('mail-A.jsonl', mailRows.slice(0, -1));
const first = add(root, runId, [mailA]);
assert.deepEqual(kinds(first.lines), ['known', 'known', 'new', 'repeat', 'new', 'repeat', 'similar', 'known']);
assert.ok(first.lines[5].endsWith('(same name, no link)'));
assert.deepEqual(first.counts, {known: 3, new: 2, repeat: 2, similar: 1});
let rows = ledger();
assert.equal(rows.length, 6, 'repeats merged');
assert.deepEqual(rows.map(r => r.state), ['duplicate', 'duplicate', 'pending', 'pending', 'pending', 'duplicate']);
assert.ok(rows[0].reason.startsWith('known record rec-1'));
assert.ok(rows[1].reason.startsWith('previously dropped: low fit'));
assert.deepEqual(rows[2].sources.map(s => s.mail), ['m1', 'm2'], 'repeat source on the existing line');
assert.deepEqual(rows[3].sources.map(s => s.mail), ['m3', 'm4'], 'link-less namesake merged');
assert.ok(rows[4].similar.startsWith('this call: Halden GmbH | Data Steward | Köln'), 'other location stays a similar line');
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(folder, 'run-completion.json'), 'utf8')).inputs, ['mail-A.jsonl']);

// Second file: the same vacancy from a company board repeats a ledger line: no new line; the file is listed once.
const board = write('companies-A.jsonl', [{company: 'Corvid Bio', title: 'Protein Engineer', location: 'Basel', provider: 'linkedin', providerJobId: '501', url: 'https://www.linkedin.com/jobs/view/501/', source: 'company board'}]);
assert.deepEqual(kinds(add(root, runId, [board]).lines), ['repeat']);
add(root, runId, [board]);
rows = ledger();
assert.equal(rows.length, 6);
assert.deepEqual(rows[2].sources.map(s => s.label), ['LinkedIn alert', 'LinkedIn alert', 'company board']);
assert.equal(JSON.parse(fs.readFileSync(path.join(folder, 'run-completion.json'), 'utf8')).inputs.length, 2);

// Decisions by find identity, not line number. An error anywhere writes nothing.
const corvid = 'Corvid Bio | Protein Engineer | Basel | https://www.linkedin.com/jobs/view/501/';
const halden = 'Halden GmbH | Data Steward | Köln', other = 'Halden GmbH | Data Steward | Unknown';
const stored = 'Veltrum | Stored role | Unknown | https://jobs.example.com/veltrum/1';
const bad = write('bad.jsonl', [
  {find: corvid, state: 'assessed', fit: 4, basis: 'Posting reviewed'},
  {find: 'Nobody | Nothing | Unknown', state: 'excluded', reason: 'x'},
  {find: halden, state: 'excluded'},
  {find: halden, state: 'rated'},
  {find: stored, state: 'excluded', reason: 'two lines, none pending'},
]);
const refused = set(root, runId, bad);
assert.equal(refused.updated, 0);
assert.deepEqual(refused.errors.map(e => e.split(': ')[0]), ['decision 2', 'decision 3', 'decision 4', 'decision 5']);
assert.ok(refused.errors[3].includes('ambiguous (2 lines, 0 pending)'));
assert.deepEqual(ledger(), rows, 'nothing written on error');

// sameAs makes a line the duplicate of another and moves its sources there.
const good = write('good.jsonl', [
  {find: corvid, state: 'assessed', fit: 4, basis: 'Posting reviewed'},
  {find: other, sameAs: halden},
]);
assert.deepEqual(set(root, runId, good), {errors: [], updated: 2});
rows = ledger();
assert.equal(rows[2].state, 'assessed');
assert.equal(rows[2].fit, 4);
assert.equal(rows[4].state, 'duplicate');
assert.ok(rows[4].reason.startsWith('same vacancy as Halden GmbH'));
assert.equal(rows[3].state, 'pending', 'the sameAs target keeps its state');
assert.deepEqual(rows[3].sources.map(s => s.mail), ['m3', 'm4', 'm5'], 'sources moved to the sameAs line');

// The rest of the toolchain reads the result: the assessed find stays open until imported, the pending one too.
assert.deepEqual(open(root, [ledgerFile]).filter(l => l.startsWith('open |')).map(l => l.split(' | ')[1]), ['assessed, not imported', 'pending']);

// Codex review: sameAs must point at a representative, so A→B with B→A (one call or two) cannot hide both vacancies.
const pair = write('pair.jsonl', [
  {company: 'Ostrava Labs', title: 'Analyst', url: 'https://jobs.example.com/ostrava/1', source: 'portal'},
  {company: 'Ostrava Labs', title: 'Analyst (EU)', url: 'https://jobs.example.com/ostrava/2', source: 'portal'},
]);
add(root, runId, [pair]);
const x = 'Ostrava Labs | Analyst | Unknown | https://jobs.example.com/ostrava/1', y = 'Ostrava Labs | Analyst (EU) | Unknown | https://jobs.example.com/ostrava/2';
const before = ledger();
const cycle = set(root, runId, write('cycle.jsonl', [{find: x, sameAs: y}, {find: y, sameAs: x}]));
assert.equal(cycle.updated, 0);assert.ok(cycle.errors.every(e => e.includes('is itself a duplicate')), cycle.errors.join('; '));
assert.deepEqual(ledger(), before, 'a cycle in one call writes nothing');
assert.deepEqual(set(root, runId, write('first.jsonl', [{find: x, sameAs: y}])), {errors: [], updated: 1});
const back = set(root, runId, write('back.jsonl', [{find: y, sameAs: x}]));
assert.equal(back.updated, 0);assert.ok(back.errors[0].includes(`is itself a duplicate of ${y}`), 'a cycle across calls is refused');
assert.ok(open(root, [ledgerFile]).some(l => l.startsWith('open | pending') && l.includes('Analyst (EU)')), 'the representative stays pending');
// A → B, then B → C: A is re-pointed to C, so no duplicate names another duplicate (Codex, JobTracker port review).
add(root, runId, [write('third.jsonl', [{company: 'Ostrava Labs', title: 'Analyst (Remote)', url: 'https://jobs.example.com/ostrava/3', source: 'board'}])]);
const z = 'Ostrava Labs | Analyst (Remote) | Unknown | https://jobs.example.com/ostrava/3';
assert.deepEqual(set(root, runId, write('chain.jsonl', [{find: y, sameAs: z}])), {errors: [], updated: 1});
const byKey = Object.fromEntries(ledger().map(r => [[r.company, r.title, r.location, r.url].join(' | '), r]));
assert.equal(byKey[x].sameAs, z, 'A now names C');assert.equal(byKey[y].sameAs, z);assert.equal(byKey[z].state, 'pending');
assert.ok(byKey[z].sources.some(s => s.url === 'https://jobs.example.com/ostrava/1'), "A's source reached C");

// Refusals on a populated ledger leave it unchanged, and the command line reports 0, 1 and 2.
const populated = fs.readFileSync(ledgerFile, 'utf8');
assert.equal(add(root, runId, [write('nosource.jsonl', [{company: 'Late Co', title: 'Analyst'}])]).errors.length, 1);
assert.equal(fs.readFileSync(ledgerFile, 'utf8'), populated, 'refused add leaves a populated ledger as it was');
fs.writeFileSync(path.join(root, 'jobs.json'), JSON.stringify({schemaVersion: 1, jobs: []}));
const cli = (cwd, ...args) => spawnSync(process.execPath, [fileURLToPath(new URL('./ledger.mjs', import.meta.url)), ...args], {cwd, encoding: 'utf8'});
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-cli-'));fs.cpSync(root, path.join(cwd, 'data'), {recursive: true});
const cliFolder = path.join(cwd, 'data', 'reports', 'runs', runId), cliLedger = path.join(cliFolder, 'run-ledger.jsonl');
assert.equal(cli(cwd, runId, 'add', path.join(cliFolder, 'nosource.jsonl')).status, 1, 'refused add exits 1');
assert.equal(fs.readFileSync(cliLedger, 'utf8'), populated);
assert.equal(cli(cwd, runId, 'set', path.join(cliFolder, 'back.jsonl')).status, 1, 'refused set exits 1');
fs.writeFileSync(path.join(cliFolder, 'late.jsonl'), JSON.stringify({company: 'Late Co', title: 'Analyst', source: 'portal'}) + '\n');
assert.equal(cli(cwd, runId, 'add', path.join(cliFolder, 'late.jsonl')).status, 0, 'accepted add exits 0');
assert.equal(cli(os.tmpdir(), runId, 'add', path.join(cliFolder, 'late.jsonl')).status, 2, 'no jobs.json under ROOT exits 2');
fs.rmSync(cwd, {recursive: true, force: true});

fs.rmSync(root, {recursive: true, force: true});
console.log('ledger tests passed');
