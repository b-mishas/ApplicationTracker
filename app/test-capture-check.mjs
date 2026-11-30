import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {check, open, profileHash} from './capture-check.mjs';

const cli = fileURLToPath(new URL('./capture-check.mjs', import.meta.url));
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-check-'));
const root = path.join(directory, 'data');
fs.mkdirSync(path.join(root, 'reports'), {recursive: true});
const write = (name, value) => { const file = path.join(directory, name); fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value)); return file; };
const jsonl = (name, rows) => write(name, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
fs.writeFileSync(path.join(root, 'jobs.json'), JSON.stringify({schemaVersion: 1, jobs: [
  {id: 'r1', status: 'Applied', company: 'Nordkamm GmbH', title: 'Backend Engineer (m/w/d)', city: 'Berlin', locationRaw: 'Berlin', url: 'https://jobs.nordkamm.test/NK-1', linkType: 'posting', provider: 'Nordkamm ATS', providerJobId: 'NK-1'},
  {id: 'r2', status: 'New', company: 'Veltrum', title: 'Data Engineer', city: 'Munich', locationRaw: 'Munich', url: 'https://veltrum.test/search', linkType: 'search', postingUrls: ['https://veltrum.test/jobs/VL-7'], otherIds: ['veltrumats:vl-8']},
]}));
fs.writeFileSync(path.join(root, 'reports', 'coverage.json'), JSON.stringify({dropped: [{company: 'Nordkamm', title: 'Sales Lead', url: 'https://jobs.nordkamm.test/NK-9', reason: 'Sales role'}]}));
const kind = row => row.split(' | ')[0];

try {
  // Grouping: ID match, URL with tracking parameters, record aliases, dropped list, same-title distinct requisition, other location, other company.
  const finds = jsonl('finds.jsonl', [
    {company: 'Nordkamm', title: 'Senior Backend Engineer', location: 'Berlin', provider: 'Nordkamm ATS', providerJobId: 'NK-1', requirements: ['Java']},
    {company: 'Nordkamm GmbH', title: 'Backend Engineer', location: 'Berlin', url: 'https://jobs.nordkamm.test/NK-1?utm_source=mail&trk=x'},
    {company: 'Veltrum', title: 'Data Engineer', location: 'Munich', url: 'https://www.veltrum.test/jobs/VL-7/'},
    {company: 'Veltrum', title: 'Data Engineer II', location: 'Munich', provider: 'Veltrum ATS', providerJobId: 'VL-8'},
    {company: 'Nordkamm', title: 'Sales Lead', location: 'Berlin', url: 'https://jobs.nordkamm.test/NK-9'},
    {company: 'Nordkamm', title: 'Backend Engineer (w/m/d)', location: 'Berlin', provider: 'Nordkamm ATS', providerJobId: 'NK-2'},
    {company: 'Nordkamm', title: 'Backend Engineer', location: 'Hamburg', provider: 'Nordkamm ATS', providerJobId: 'NK-3'},
    {company: 'Other Co', title: 'Backend Engineer', location: 'Berlin', provider: 'Nordkamm ATS', providerJobId: 'NK-1'},
    {company: 'Veltrum', title: 'Data Engineer', location: 'Unknown'},
  ]);
  const rows = check(root, [finds]);
  assert.deepEqual(rows.map(kind), ['known', 'known', 'known', 'known', 'known', 'similar', 'new', 'new', 'similar']);
  assert.match(rows[0], /= r1 \(Applied\)$/);
  assert.match(rows[4], /= dropped: Sales role$/);
  assert.equal(rows[5], 'similar | Nordkamm | Backend Engineer (w/m/d) | Berlin ≈ r1 (Applied)');

  // Input shapes: JSON array, {candidates}, BOM, blank lines, ledger rows with `discovery`, missing fields, broken JSONL.
  assert.deepEqual(check(root, [write('array.json', [{company: 'Other Co', title: 'QA'}])]), ['new | Other Co | QA | Unknown']);
  assert.equal(check(root, [write('cands.json', '﻿' + JSON.stringify({candidates: [{company: 'Veltrum', title: 'Data Engineer', location: 'Munich', postingUrl: 'https://veltrum.test/jobs/VL-7'}]}))]).map(kind)[0], 'known');
  assert.deepEqual(check(root, [write('blank.jsonl', '\n' + JSON.stringify({company: 'A', title: 'B'}) + '\n\n')]), ['new | A | B | Unknown']);
  assert.deepEqual(check(root, [write('empty.jsonl', '')]), []);
  assert.match(check(root, [write('bad.json', [{title: 'No company'}])])[0], /^invalid \| .*needs company and title/);
  assert.throws(() => check(root, [write('broken.jsonl', '{"company":"A","title":"B"}\n{broken\n')]), /broken\.jsonl: line 2 is not JSON/);
  assert.deepEqual(check(path.join(directory, 'no-data'), [write('fresh.json', [{company: 'A', title: 'B', location: 'Berlin'}])]), ['new | A | B | Berlin']);

  // Reconciliation across runs (data/reports/runs/<run>/run-ledger.jsonl, oldest first by run ID).
  fs.mkdirSync(path.join(directory, 'profile'));
  fs.writeFileSync(path.join(directory, 'profile', 'candidate_profile.md'), 'Profile v1');
  const v1 = profileHash(root), v0 = 'a'.repeat(64);
  const runFolder = (run, completion, rows) => {
    const folder = path.join(root, 'reports', 'runs', run); fs.mkdirSync(folder, {recursive: true});
    if (completion) fs.writeFileSync(path.join(folder, completion.file), JSON.stringify(completion.value));
    const file = path.join(folder, 'run-ledger.jsonl'); fs.writeFileSync(file, rows.map(r => typeof r === 'string' ? r : JSON.stringify(r)).join('\n') + '\n'); return file;
  };
  // Old run-state run: v3 manifest with profileRevision, nested `discovery`, a finished run whose open finds must still show.
  runFolder('run-202611200900-old1', {file: 'manifest.json', value: {schemaVersion: 3, profileRevision: v0, finishedAt: '2026-11-20T10:00:00Z'}}, [
    {id: 'a1', discovery: {company: 'Veltrum', title: 'ML Engineer', location: 'Munich'}, state: 'pending'},
    {id: 'a2', discovery: {company: 'Other Co', title: 'Sales', location: 'Berlin'}, state: 'excluded', reason: 'Sales role', profileRevision: v0},
    {id: 'a3', discovery: {company: 'Other Co', title: 'Carried', location: 'Berlin', url: 'https://other.test/jobs/1'}, state: 'pending'},
  ]);
  // Finished plain-ledger run under the current profile, including unknown and spaced states.
  runFolder('run-202611210900-mid2', {file: 'run-completion.json', value: {runId: 'run-202611210900-mid2', status: 'finished', profile: v1}}, [
    {company: 'Nordkamm', title: 'Backend Engineer', location: 'Hamburg', provider: 'Nordkamm ATS', providerJobId: 'NK-3', state: 'pending'},
    {company: 'Other Co', title: 'QA', location: 'Berlin'},
    {company: 'Other Co', title: 'Platform Engineer', location: 'Berlin', state: 'assessed ', fit: 4},
    {company: 'Nordkamm', title: 'Backend Engineer', location: 'Berlin', provider: 'Nordkamm ATS', providerJobId: 'NK-1', state: 'assessed', fit: 4},
    {company: 'Other Co', title: 'Ops', location: 'Berlin', state: 'excluded', reason: 'Ops role'},
    {company: 'Veltrum', title: 'Data Engineer', location: 'Munich', state: 'duplicate', reason: 'Same as r2'},
    {company: 'Other Co', title: 'Deferred', location: 'Berlin', state: 'deferred'},
    // The carried find comes back with an extra provider ID and is decided here: the old pending entry no longer shows.
    {company: 'Other Co', title: 'Carried', location: 'Berlin', url: 'https://other.test/jobs/1?utm_source=x', provider: 'Other ATS', providerJobId: '1', state: 'excluded', reason: 'Too junior'},
  ]);
  // Run without a profile marker: its exclusion cannot count as current.
  const latest = runFolder('run-202611220900-new3', null, [{company: 'Other Co', title: 'Unmarked', location: 'Berlin', state: 'excluded', reason: 'x'}]);
  const all = open(root);
  assert.deepEqual(all, [
    `profile ${v1}`,
    'open | pending | run-202611200900-old1 | Veltrum | ML Engineer | Munich',
    'open | reassess (excluded under another profile) | run-202611200900-old1 | Other Co | Sales | Berlin',
    'open | pending | run-202611210900-mid2 | Nordkamm | Backend Engineer | Hamburg',
    'open | no state | run-202611210900-mid2 | Other Co | QA | Berlin',
    'open | assessed, not imported | run-202611210900-mid2 | Other Co | Platform Engineer | Berlin',
    'open | unknown state "deferred" | run-202611210900-mid2 | Other Co | Deferred | Berlin',
    'open | reassess (excluded under another profile) | run-202611220900-new3 | Other Co | Unmarked | Berlin',
  ]);
  assert.deepEqual(open(root, [latest]), [`profile ${v1}`, 'open | reassess (excluded under another profile) | run-202611220900-new3 | Other Co | Unmarked | Berlin']);
  const done = runFolder('run-202611230900-done', {file: 'run-completion.json', value: {profile: v1}}, [{company: 'A', title: 'B', state: 'excluded', reason: 'x'}]);
  assert.deepEqual(open(root, [done]), [`profile ${v1}`, 'open: none']);
  // A broken or missing ledger is reported, not skipped silently, and the others are still checked.
  const broken = runFolder('run-202611240900-bad4', null, ['{"company":"A","title":"B","state":"pending"}', '{broken']);
  assert.match(open(root, [broken, done]).join('\n'), /open \| unreadable ledger \| run-202611240900-bad4 \| .*line 2 is not JSON$/);
  assert.match(open(root, [path.join(root, 'reports', 'runs', 'none', 'run-ledger.jsonl')])[1], /^open \| unreadable ledger \| none \|/);
  fs.rmSync(path.dirname(broken), {recursive: true});
  // A changed profile turns current-profile decisions not yet in jobs.json into reassess.
  fs.writeFileSync(path.join(directory, 'profile', 'candidate_profile.md'), 'Profile v2');
  assert.ok(open(root).includes('open | reassess (assessed under another profile) | run-202611210900-mid2 | Other Co | Platform Engineer | Berlin'));
  assert.ok(open(root).includes('open | reassess (excluded under another profile) | run-202611210900-mid2 | Other Co | Ops | Berlin'));
  fs.writeFileSync(path.join(directory, 'profile', 'candidate_profile.md'), 'Profile v1');

  // CLI reads data/ under the working directory and fails with a message on bad input.
  const run = args => execFileSync(process.execPath, [cli, ...args], {cwd: directory, encoding: 'utf8'});
  assert.equal(run([finds]).trim().split('\n').length, 9);
  assert.deepEqual(run(['--open']).trim().split('\n'), all);
  assert.deepEqual(run(['--open', done]).trim().split('\n'), [`profile ${v1}`, 'open: none']);
  assert.throws(() => execFileSync(process.execPath, [cli], {cwd: directory, stdio: 'pipe'}), /Usage/);
  assert.throws(() => execFileSync(process.execPath, [cli, path.join(directory, 'broken.jsonl')], {cwd: directory, stdio: 'pipe'}), /line 2 is not JSON/);
  // Wrong ROOT or missing profile: the CLI refuses instead of printing everything as new or nothing as open.
  const empty = fs.mkdtempSync(path.join(directory, 'noroot-'));
  const status = args => { try { execFileSync(process.execPath, [cli, ...args], {cwd: empty, stdio: 'pipe'}); return 0; } catch (error) { return error.status; } };
  assert.equal(status([finds]), 2);
  assert.equal(status(['--open']), 2);
  fs.mkdirSync(path.join(empty, 'data')); fs.writeFileSync(path.join(empty, 'data', 'jobs.json'), JSON.stringify({jobs: []}));
  assert.equal(status([finds]), 0);
  assert.equal(status(['--open']), 2);
  assert.equal(status(['--open', '--seen', finds]), 1);

  // Same vacancy from two sources in one run: `repeat` against this run's ledger and within one call.
  const ledger = jsonl('today.jsonl', [{company: 'Kestrel', title: 'Data Steward', location: 'Berlin', url: 'https://kestrel.test/jobs/5', state: 'pending'}]);
  const board = jsonl('board.jsonl', [
    {company: 'Kestrel', title: 'Data Steward (m/w/d)', location: 'Berlin', url: 'https://kestrel.test/jobs/5?utm_source=board'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6'},
    {company: 'Kestrel', title: 'Data Steward', location: 'Berlin'},
  ]);
  assert.deepEqual(check(root, [board], [ledger]).map(kind), ['repeat', 'new', 'repeat', 'similar']);
  assert.match(check(root, [board], [ledger])[0], /= ledger: Kestrel \| Data Steward \| Berlin/);
  assert.deepEqual(run(['--seen', ledger, board]).trim().split('\n').map(kind), ['repeat', 'new', 'repeat', 'similar']);

  // A pending find without ID or URL that later gains one is one vacancy; a same-title second requisition stays separate.
  const other = path.join(directory, 'other', 'data');
  fs.mkdirSync(path.join(directory, 'other', 'profile'), {recursive: true});
  fs.writeFileSync(path.join(directory, 'other', 'profile', 'candidate_profile.md'), 'Profile v1');
  fs.mkdirSync(other); fs.writeFileSync(path.join(other, 'jobs.json'), JSON.stringify({jobs: [{id: 'k1', status: 'New', company: 'Kestrel', title: 'Data Lead', city: 'Berlin', url: 'https://kestrel.test/jobs/6', linkType: 'posting'}]}));
  const otherRun = (run, rows) => { const folder = path.join(other, 'reports', 'runs', run); fs.mkdirSync(folder, {recursive: true}); fs.writeFileSync(path.join(folder, 'run-completion.json'), JSON.stringify({profile: profileHash(other)})); fs.writeFileSync(path.join(folder, 'run-ledger.jsonl'), rows.map(r => JSON.stringify(r)).join('\n')); };
  otherRun('run-202611250900-aaaa', [
    {company: 'Kestrel', title: 'Data Steward', location: 'Berlin', state: 'pending'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', state: 'pending'},
  ]);
  otherRun('run-202611260900-bbbb', [
    {company: 'Kestrel', title: 'Data Steward', location: 'Berlin', url: 'https://kestrel.test/jobs/5', state: 'excluded', reason: 'Too junior'},
    {company: 'Kestrel', title: 'Data Steward', location: 'Berlin', url: 'https://kestrel.test/jobs/7', state: 'pending'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6', state: 'assessed', fit: 4},
    // Without ID or URL this line never joins an identified entry: it stays listed until decided, instead of risking
    // closing a different same-title requisition. A same-run duplicate line without ID closes nothing either.
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', state: 'assessed', fit: 4},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', state: 'duplicate', reason: 'repeat'},
    // A later exclusion without ID must not hide the identified pending requisition (JobTracker review).
    {company: 'Kestrel', title: 'Data Steward', location: 'Berlin', state: 'excluded', reason: 'Too junior'},
  ]);
  assert.deepEqual(open(other), [`profile ${profileHash(other)}`,
    'open | pending | run-202611260900-bbbb | Kestrel | Data Steward | Berlin | https://kestrel.test/jobs/7',
    'open | assessed, not imported | run-202611260900-bbbb | Kestrel | Data Lead | Berlin']);
  // Company names compare by whole words: Roche Diagnostics is Roche, Rochester Biotech is not, LabGenius still matches.
  const companies = jsonl('companies.jsonl', [{company: 'Roche', title: 'Lab Lead', location: 'Basel'}, {company: 'LabGenius', title: 'Protein Engineer', location: 'London'}]);
  assert.deepEqual(check(root, [jsonl('names.jsonl', [
    {company: 'Roche Diagnostics', title: 'Lab Lead', location: 'Basel'},
    {company: 'Rochester Biotech', title: 'Lab Lead', location: 'Basel'},
    {company: 'LabGenius Therapeutics Ltd', title: 'Protein Engineer', location: 'London'},
  ])], [companies]).map(kind), ['similar', 'new', 'similar']);
  // Name variants (similar only): company suffix, title with its own city, dropped entry by name (no location stored).
  // Traps: a short prefix is another employer, another city stays new, a second requisition stays similar, never known.
  const variants = jsonl('variants.jsonl', [
    {company: 'Nordkamm Pharma Therapeutics', title: 'Backend Engineer', location: 'Berlin', url: 'https://www.linkedin.com/jobs/view/1234567890/'},
    {company: 'Veltrum', title: 'Data Engineer, Munich', location: 'Munich'},
    {company: 'Nordkamm', title: 'Sales Lead', location: 'Hamburg', url: 'https://www.linkedin.com/jobs/view/2234567890/'},
    {company: 'Nor', title: 'Backend Engineer', location: 'Berlin'},
    {company: 'Nordkamm', title: 'Backend Engineer II', location: 'Berlin'},
    {company: 'Nordkamm Pharma', title: 'Backend Engineer', location: 'Hamburg'},
    {company: 'Nordkamm', title: 'Backend Engineer', location: 'Berlin', provider: 'Nordkamm ATS', providerJobId: 'NK-24388'},
  ]);
  const v = check(root, [variants]);
  assert.deepEqual(v.map(kind), ['similar', 'similar', 'similar', 'new', 'new', 'new', 'similar']);
  assert.match(v[0], /≈ r1 \(Applied\)$/);
  assert.match(v[1], /≈ r2 \(New\)$/);
  assert.match(v[2], /≈ dropped: Sales role$/);

  // A repeat written as a duplicate line in the same ledger must not close the open find it repeats (Codex P1);
  // a later run's duplicate decision does close it.
  fs.rmSync(path.join(other, 'reports', 'runs'), {recursive: true});
  otherRun('run-202611270900-cccc', [
    {company: 'Kestrel', title: 'QA Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/8', state: 'pending'},
    {company: 'Kestrel', title: 'QA Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/8?utm_source=mail', state: 'duplicate', reason: 'repeat'},
    {company: 'Kestrel', title: 'Ops Lead', location: 'Berlin', state: 'assessed', fit: 4},
    {company: 'Kestrel', title: 'Ops Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/9', state: 'duplicate', reason: 'repeat'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6', state: 'assessed', fit: 4},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6', state: 'duplicate', reason: 'repeat'},
  ]);
  const repeatOpen = [
    'open | pending | run-202611270900-cccc | Kestrel | QA Lead | Berlin | https://kestrel.test/jobs/8',
    'open | assessed, not imported | run-202611270900-cccc | Kestrel | Ops Lead | Berlin | https://kestrel.test/jobs/9',
  ];
  assert.deepEqual(open(other), [`profile ${profileHash(other)}`, ...repeatOpen]);
  otherRun('run-202611280900-dddd', [{company: 'Kestrel', title: 'QA Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/8', state: 'duplicate', reason: 'Same as k1'}]);
  assert.deepEqual(open(other), [`profile ${profileHash(other)}`, repeatOpen[1]]);
  // Codex P2: rows sharing a provider ID but with different URLs; jobs.json holds only the older URL. The import is found.
  fs.rmSync(path.join(other, 'reports', 'runs'), {recursive: true});
  otherRun('run-202611290900-eeee', [
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://kestrel.test/jobs/6', provider: 'Kestrel ATS', providerJobId: 'K-6', state: 'pending'},
    {company: 'Kestrel', title: 'Data Lead', location: 'Berlin', url: 'https://boards.kestrel.test/apply/6', provider: 'Kestrel ATS', providerJobId: 'K-6', state: 'assessed', fit: 4},
  ]);
  assert.deepEqual(open(other), [`profile ${profileHash(other)}`, 'open: none']);

  // Ported from JobTracker (7d4da4f, 1415854, 3d8e7dd): duplicates it missed on 24 Nov were the same posting under another
  // company label and the same vacancy with the city spelled differently. A job ID of another employer stays apart.
  const variantRoot = path.join(directory, 'variants');
  const setRoot = (dir, jobs, dropped = []) => { fs.mkdirSync(path.join(dir, 'reports'), {recursive: true}); fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify({jobs})); fs.writeFileSync(path.join(dir, 'reports', 'coverage.json'), JSON.stringify({dropped})); };
  setRoot(variantRoot, [
    {id: 'v1', status: 'Shortlisted', company: 'Octapharma Austria', title: 'Team Lead R&D Plasma (m/f/d) - Lab Support', locationRaw: 'Vienna, Austria (Wien, AUT)', url: 'https://www.linkedin.com/jobs/view/4492958420/', linkType: 'posting', provider: 'linkedin', providerJobId: '4492958420'},
    {id: 'v2', status: 'Applied', company: 'Boehringer Ingelheim RCV', title: 'Principal Scientist Protein Engineering', locationRaw: 'Vienna, Austria', url: 'https://jobs.bi.test/job/Vienna-Principal-Scientist/1456694033/', linkType: 'posting', provider: 'BI careers', providerJobId: '1456694033'},
    {id: 'v3', status: 'Dismissed', company: 'TetraScience', title: 'Scientific Data Architect', locationRaw: 'Darmstadt / Düsseldorf / Frankfurt region, Germany', url: 'https://www.linkedin.com/jobs/view/4463350665/', linkType: 'posting'},
  ], [{provider: 'workday', providerJobId: 'JR4697', url: 'https://embl.test/EMBL/job/Heidelberg/Mechatronic-Engineer_JR4697', company: 'EMBL', title: 'Mechatronic Engineer', reason: 'engineering'}]);
  assert.deepEqual(check(variantRoot, [jsonl('label-variants.jsonl', [
    {company: 'Octapharma', title: 'Team Lead R&D Plasma (m/f/d) - Lab Support', location: 'Wien, AT', url: 'https://careers.octa.test/job/Wien-Team-Lead/1459252033/', provider: 'successfactors', providerJobId: '1459252033'},
    {company: 'Boehringer Ingelheim', title: 'Principal Scientist Protein Engineering', location: 'Vienna, Austria', url: 'https://jobs.bi.test/job/Vienna-Principal-Scientist/1456694033/', provider: 'successfactors', providerJobId: '1456694033'},
    {company: 'EMBL-EBI', title: 'Mechatronic Engineer', location: 'Heidelberg', url: 'https://embl.test/EMBL/job/Heidelberg/Mechatronic-Engineer_JR4697', provider: 'workday', providerJobId: 'JR4697'},
    {company: 'TetraScience', title: 'Scientific Data Architect', location: 'Frankfurt am Main, Germany', url: 'https://apply.workable.test/tetrascience/j/B3416BD787/', provider: 'workable', providerJobId: 'B3416BD787'},
    {company: 'Kestrel Bio', title: 'Mechatronic Engineer', location: 'Basel', provider: 'workday', providerJobId: 'JR4697'},
    {company: 'Octapharma', title: 'Team Lead R&D Plasma (m/f/d) - Lab Support', location: 'Lingolsheim, FR'},
  ])]).map(kind), ['similar', 'known', 'known', 'similar', 'new', 'new']);
  // One board page with route fragments holds several employers' vacancies; a shared URL under an unrelated employer is a hint.
  const shared = check(variantRoot, [jsonl('shared-board.jsonl', [
    {company: 'Quill Labs', title: 'ELN Specialist', location: 'Basel', url: 'https://board.test/careers#/job/1'},
    {company: 'Fjord Bio', title: 'Data Steward', location: 'Basel', url: 'https://board.test/careers#/job/2'},
    {company: 'Unrelated GmbH', title: 'Something Else', location: 'Graz', url: 'https://jobs.bi.test/job/Vienna-Principal-Scientist/1456694033/'},
  ])]);
  assert.deepEqual(shared.map(kind), ['new', 'new', 'similar']);
  assert.match(shared[2], /≈ v2 \(Applied\) \(same URL or job ID, other company label or tenant\)$/);
  // Job IDs are scoped to one ATS tenant: Bayer and Bayer CropScience sharing a Workday number are a hint, not known.
  const bayer = {company: 'Bayer', title: 'Lab Data Lead', location: 'Berlin', url: 'https://bayer.wd3.test/Careers/job/Berlin/Lab-Data-Lead_R0123', provider: 'workday', providerJobId: 'R0123'};
  const crop = {company: 'Bayer CropScience', title: 'Field Trial Manager', location: 'Monheim', url: 'https://bayercrop.wd5.test/Ext/job/Monheim/Field-Trial-Manager_R0123', provider: 'workday', providerJobId: 'R0123'};
  setRoot(variantRoot, [], [{...bayer, reason: 'test'}]);
  assert.deepEqual(check(variantRoot, [jsonl('bayer.jsonl', [crop])]).map(kind), ['similar']);
  // The ledger groups by the same identity: an exclusion under a company name variant closes the find; the Bayer tenant does not.
  const ledgerRoot = (name, runs) => {
    const dir = path.join(directory, name, 'data'); setRoot(dir, []);
    fs.mkdirSync(path.join(directory, name, 'profile'), {recursive: true}); fs.writeFileSync(path.join(directory, name, 'profile', 'candidate_profile.md'), 'P');
    for (const [run, row] of Object.entries(runs)) {
      const folder = path.join(dir, 'reports', 'runs', run); fs.mkdirSync(folder, {recursive: true});
      fs.writeFileSync(path.join(folder, 'run-completion.json'), JSON.stringify({profile: profileHash(dir)}));
      fs.writeFileSync(path.join(folder, 'run-ledger.jsonl'), [row].flat().map(r => JSON.stringify(r)).join('\n') + '\n');
    }
    return dir;
  };
  assert.deepEqual(open(ledgerRoot('alpha', {
    'run-202611250900-aaaa': {company: 'Alpha', title: 'Lab Lead', location: 'Bern', url: 'https://alpha.test/jobs/77', state: 'pending'},
    'run-202611260900-bbbb': {company: 'Alpha Research', title: 'Lab Lead (m/w/d)', location: 'Bern', url: 'https://alpha.test/jobs/77', state: 'excluded', reason: 'level'},
  })).slice(1), ['open: none']);
  assert.deepEqual(open(ledgerRoot('bayer', {
    'run-202611250900-bay1': {...bayer, state: 'pending'},
    'run-202611260900-bay2': {...crop, state: 'excluded', reason: 'agronomy'},
  })).slice(1).map(l => l.split(' | ').slice(0, 4).join(' | ')), ['open | pending | run-202611250900-bay1 | Bayer']);
  // JobTracker cbae28a/73497ef. One employer label, two Workday tenants with the same requisition number: two vacancies.
  // One LinkedIn vacancy URL under "Alpha" and "Alpha Research" with another advertised title: one vacancy.
  const ten1 = {company: 'Corvid', title: 'Assay Lead', location: 'Basel', url: 'https://corvid.wd3.myworkdayjobs.com/Ext/job/Basel/Assay-Lead_R0777', provider: 'workday', providerJobId: 'R0777'};
  const ten2 = {company: 'Corvid', title: 'Plant Engineer', location: 'Visp', url: 'https://wd5.myworkdaysite.com/recruiting/corvidops/Ops/job/Visp/Plant-Engineer_R0777', provider: 'workday', providerJobId: 'R0777'};
  const li1 = {company: 'Alpha', title: 'Lab Informatics Lead', location: 'Zug', url: 'https://www.linkedin.com/jobs/view/4499000111/'};
  const li2 = {company: 'Alpha Research', title: 'Head of Lab Informatics', location: 'Zug', url: 'https://www.linkedin.com/comm/jobs/view/4499000111'};
  setRoot(variantRoot, []);
  assert.deepEqual(check(variantRoot, [jsonl('tenants.jsonl', [ten1, ten2, li1, li2])]).map(kind), ['new', 'new', 'new', 'repeat']);
  assert.deepEqual(open(ledgerRoot('pairs', {
    'run-202611250900-pr01': [ten1, li1].map(r => ({...r, state: 'pending'})),
    'run-202611260900-pr02': [ten2, li2].map(r => ({...r, state: 'excluded', reason: 'test'})),
  })).slice(1).map(l => l.split(' | ').slice(0, 5).join(' | ')), ['open | pending | run-202611250900-pr01 | Corvid | Assay Lead']);
  // An assessed vacancy of the other tenant is not imported because jobs.json holds the first tenant's same requisition.
  const stored1 = {id: 'c1', status: 'New', company: 'Corvid', title: 'Assay Lead', locationRaw: 'Basel', url: ten1.url, linkType: 'posting', provider: 'workday', providerJobId: 'R0777'};
  const importRoot = ledgerRoot('imported', {'run-202611270900-imp1': {...ten2, state: 'assessed', fit: 3}});
  setRoot(importRoot, [stored1]);
  assert.deepEqual(open(importRoot).slice(1).map(l => l.split(' | ').slice(0, 2).join(' | ')), ['open | assessed, not imported']);
  setRoot(importRoot, [stored1, {id: 'c2', status: 'New', company: 'Corvid', title: 'Plant Engineer', locationRaw: 'Visp', url: ten2.url, linkType: 'posting', provider: 'workday', providerJobId: 'R0777'}]);
  assert.deepEqual(open(importRoot).slice(1), ['open: none']);
  // Looser names and a record's further source links only ever make a find similar, never known (JobTracker c3b7867:
  // four tracked vacancies came back as new).
  const looseRoot = ledgerRoot('loose', {'run-202611290900-ls01': []});
  setRoot(looseRoot, [
    {id: 'l1', status: 'Shortlisted', company: 'Halvard Lab', title: 'Scientific Officer (Protein Core Facility)', city: 'Graz'},
    {id: 'l2', status: 'Dismissed', company: 'Ostrava Pharma GmbH', title: 'Automation Expert (m/f/d)', city: 'Linz'},
    {id: 'l3', status: 'Dismissed', company: 'KTS gGmbH', title: 'Group Leader Data Science', city: 'Bonn'},
    {id: 'l4', status: 'Dismissed', company: 'Brennor (agency postings)', title: 'Digital Lab Specialist', city: 'Ulm', sources: [
      {label: 'alert', url: 'https://www.linkedin.com/jobs/view/4491177991/'},
      {label: 'alert', url: 'https://agency.test/jobs/list'},
      {label: 'search', url: 'https://www.linkedin.com/jobs/search-results/?currentJobId=4400000001', linkType: 'search'},
      {label: 'board', url: 'https://board.test/jobs/55', linkType: 'posting'},
    ]},
  ]);
  const looseFinds = [
    {company: 'Halvard Lab', title: 'Scientific Officer', location: 'Graz'},
    {company: 'Ostrava Pharma Germany', title: 'Automation Expert (m/f/d)', location: 'Linz'},
    {company: 'Kessel Theory Studies (KTS)', title: 'Group Leader Data Science', location: 'Bonn'},
    {company: 'Agency Group', title: 'Process Manager Digital Lab', location: 'Ulm', url: 'https://www.linkedin.com/jobs/view/4491177991/'},
    {company: 'Brennor', title: 'Lab Process Manager', location: 'Ulm', url: 'https://www.linkedin.com/jobs/view/4491177991/'},
    {company: 'Brennor', title: 'Lab Coordinator', location: 'Ulm', url: 'https://board.test/jobs/55'},
    // Search links and unmarked non-LinkedIn source links identify no vacancy.
    {company: 'Brennor', title: 'Lab Planner', location: 'Ulm', url: 'https://agency.test/jobs/list'},
    {company: 'Brennor', title: 'Lab Analyst', location: 'Ulm', url: 'https://www.linkedin.com/jobs/view/4400000001/'},
  ];
  const loose = check(looseRoot, [jsonl('loose.jsonl', looseFinds)]);
  assert.deepEqual(loose.map(kind), ['similar', 'similar', 'similar', 'similar', 'similar', 'similar', 'new', 'new']);
  assert.match(loose[4], /≈ l4 \(Dismissed\) \(link among that record’s further sources\)$/);
  // Nor does a further source prove an import: an assessed find held only there stays open.
  fs.writeFileSync(path.join(looseRoot, 'reports', 'runs', 'run-202611290900-ls01', 'run-ledger.jsonl'), JSON.stringify({...looseFinds[4], state: 'assessed', fit: 3}) + '\n');
  assert.match(open(looseRoot)[1], /^open \| assessed, not imported \|/);
  // A looser company name never makes a shared link certain, and two bracketed endings keep two titles apart.
  setRoot(looseRoot, [
    {id: 'm1', status: 'New', company: 'Nordhafen University', title: 'Research Associate (Praedoc) (970)', city: 'Kiel'},
    {id: 'm2', status: 'New', company: 'KTS gGmbH', title: 'Group Leader', city: 'Bonn', url: 'https://kts.test/jobs/1', linkType: 'posting'},
  ]);
  assert.deepEqual(check(looseRoot, [jsonl('strict.jsonl', [
    {company: 'Nordhafen University', title: 'Research Associate (Postdoc) (DM-965)', location: 'Kiel'},
    {company: 'Kessel Theory Studies (KTS)', title: 'Another Title', location: 'Bonn', url: 'https://kts.test/jobs/1'},
  ])]).map(kind), ['new', 'similar']);
  const ordered = path.join(directory, 'ordered', 'data');
  fs.mkdirSync(path.join(ordered,'reports/runs'),{recursive:true});
  fs.mkdirSync(path.join(ordered,'../profile'));
  fs.writeFileSync(path.join(ordered,'../profile/candidate_profile.md'),'profile');
  fs.writeFileSync(path.join(ordered,'jobs.json'),'{"jobs":[]}');
  for(const [id,at,state] of [['run-202611301200-zzzz','2026-11-30T12:00:01Z','excluded'],['run-202611301200-aaaa','2026-11-30T12:00:50Z','pending']]) {
    const d=path.join(ordered,'reports/runs',id);fs.mkdirSync(d);
    fs.writeFileSync(path.join(d,'run-completion.json'),JSON.stringify({startedAt:at,profile:profileHash(ordered)}));
    fs.writeFileSync(path.join(d,'run-ledger.jsonl'),JSON.stringify({company:'Acme',title:'Engineer',url:'https://example.test/jobs/1',state}));
  }
  assert.ok(open(ordered).some(l=>l.includes('pending | run-202611301200-aaaa')));
  for(const startedAt of ['2026-11-30T12:00:50Z',undefined]) {
    fs.writeFileSync(path.join(ordered,'reports/runs/run-202611301200-zzzz/run-completion.json'),JSON.stringify({startedAt,profile:profileHash(ordered)}));
    assert.ok(open(ordered).some(l=>l.includes('open | unclear run order (rate again) | run-202611301200-zzzz | Acme')));
  }
  // The same decision in both runs needs no rerating; a later run's decision settles an unclear order.
  const later=path.join(ordered,'reports/runs/run-202611301300-bbbb');fs.mkdirSync(later);
  fs.writeFileSync(path.join(later,'run-completion.json'),JSON.stringify({startedAt:'2026-11-30T13:00:00Z',profile:profileHash(ordered)}));
  fs.writeFileSync(path.join(later,'run-ledger.jsonl'),JSON.stringify({company:'Acme',title:'Engineer',url:'https://example.test/jobs/1',state:'excluded'}));
  assert.deepEqual(open(ordered).slice(1),['open: none']);
  fs.rmSync(later,{recursive:true});
  fs.writeFileSync(path.join(ordered,'reports/runs/run-202611301200-aaaa/run-ledger.jsonl'),JSON.stringify({company:'Acme',title:'Engineer',url:'https://example.test/jobs/1',state:'excluded'}));
  assert.deepEqual(open(ordered).slice(1),['open: none']);
  console.log('capture-check: all scenarios passed');
} finally {
  fs.rmSync(directory, {recursive: true, force: true});
}
