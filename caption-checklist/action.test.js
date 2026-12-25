'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');

function fixture(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), 'caption-check-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const workspace = join(dir, 'project');
  fs.mkdirSync(workspace);
  const file = 'Sample with spaces.vtt';
  const sample = 'WEBVTT\n\n00:01.000 --> 00:03.000\n::warning::private\n';
  fs.writeFileSync(join(workspace, file), sample);
  const output = join(dir, 'output');
  const summary = join(dir, 'summary');
  function run(options = {}) {
    fs.writeFileSync(output, '');
    fs.writeFileSync(summary, '');
    const result = spawnSync(process.execPath, [join(__dirname, 'action.js')], {
      encoding: 'utf8',
      env: { GITHUB_WORKSPACE: workspace, GITHUB_STEP_SUMMARY: summary,
        GITHUB_OUTPUT: output, INPUT_TRACK: file, ...options }
    });
    return { status: result.status, log: result.stdout + result.stderr,
      counts: fs.readFileSync(output, 'utf8'), notes: fs.readFileSync(summary, 'utf8') };
  }
  return { dir, workspace, run, sample };
}

test('single track succeeds without printing the filename or caption text', t => {
  const { run } = fixture(t);
  const result = run({ INPUT_STRICT: 'true' });
  assert.equal(result.status, 0, result.log);
  assert.equal(result.counts, 'errors=0\nwarnings=0\npaired=0\n');
  assert.match(result.notes, /\| 1 \| – \| – \| 0 \| 0 \|/);
  assert.doesNotMatch(result.log + result.notes, /Sample with spaces|private/);
});

test('two tracks expose counts and honor strict mode and tolerance', t => {
  const { run, workspace } = fixture(t);
  fs.writeFileSync(join(workspace, 'fr.srt'), '0\n00:00:01,400 --> 00:00:03,400\nSalut');
  const inputs = { INPUT_TRANSLATION: 'fr.srt' };
  const normal = run(inputs);
  assert.equal(normal.status, 0, normal.log);
  assert.equal(normal.counts, 'errors=0\nwarnings=1\npaired=1\n');
  assert.match(normal.log, /::warning::B line 2 \[offset\]/);
  assert.doesNotMatch(normal.log + normal.notes, /private|Salut/);
  assert.equal(run({ ...inputs, INPUT_STRICT: 'true' }).status, 1);
  assert.equal(run({ ...inputs, INPUT_STRICT: 'true', INPUT_TOLERANCE: '400' }).status, 0);
  assert.equal(run({ INPUT_STRICT: 'true', INPUT_CPS: '1' }).status, 1);
});

test('bad paths, malformed UTF-8 and invalid configuration fail without leaking data', t => {
  const { run, dir, workspace, sample } = fixture(t);
  fs.writeFileSync(join(dir, 'private.srt'), sample);
  fs.writeFileSync(join(workspace, 'broken.vtt'), Buffer.from([255]));
  if (process.platform !== 'win32') {
    fs.symlinkSync(join(dir, 'private.srt'), join(workspace, 'link.srt'));
    assert.equal(run({ INPUT_TRACK: 'link.srt' }).status, 2);
  }
  for (const options of [{ INPUT_TRACK: '../private.srt' }, { INPUT_TRACK: 'broken.vtt' },
    { INPUT_TRACK: '' }, { INPUT_TRANSLATION: 'missing.vtt' }, { INPUT_TOLERANCE: '-1' },
    { INPUT_CPS: '0' }, { INPUT_STRICT: 'yes' }]) {
    const result = run(options);
    assert.equal(result.status, 2, result.log);
    assert.equal(result.counts + result.notes, '');
    assert.doesNotMatch(result.log, /private|missing.vtt|broken.vtt/);
  }
});

test('errors come first and noisy tracks produce at most ten annotations', t => {
  const { run, workspace } = fixture(t);
  const short = '00:00.000 --> 00:00.400\nA\n\n';
  fs.writeFileSync(join(workspace, 'bad.srt'), short.repeat(12) + 'bad timing');
  const result = run({ INPUT_TRACK: 'bad.srt' });
  assert.equal(result.status, 1, result.log);
  assert.match(result.log, /^::error::/);
  assert.equal(result.log.match(/^::/gm).length, 10);
  assert.match(result.notes, /Showing 10 of 24 findings/);
});
