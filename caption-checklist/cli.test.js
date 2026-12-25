'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {join} = require('node:path');
function run(args, input='') {
  return spawnSync(process.execPath,[join(__dirname,'cli.js'),...args],{cwd:__dirname,input,encoding:'utf8'});
}
test('exact sample report and normal warning exit',()=>{
  const result=run(['examples/lesson.vtt','examples/translation.srt','--json']);
  assert.equal(result.status,0,result.stderr);
  const report=JSON.parse(result.stdout);
  assert.deepEqual(report.summary,{primary:3,secondary:2,paired:2,errors:0,warnings:4});
  assert.deepEqual(report.issues.map(x=>x.code),['width','overlap','offset','unpaired']);
});
test('strict mode, invalid timing and clean input',()=>{
  assert.equal(run(['--strict','examples/lesson.vtt']).status,1);
  assert.equal(run(['-'],'missing timing').status,1);
  assert.equal(run(['-'],'00:00.000 --> 00:01.000\nHello\n').status,0);
});
test('bad file path and invalid options do not leak private input',()=>{
  const result=run(['private-classroom-name.vtt']);
  assert.equal(result.status,2);
  assert.ok(!result.stderr.includes('private-classroom-name'));
  assert.equal(run(['--bad-option']).status,2);
  assert.equal(run(['-','-']).status,2);
});
