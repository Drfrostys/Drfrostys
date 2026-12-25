'use strict';
const {check,parseTime}=require('./check.js');
const test=require('node:test');
const assert=require('node:assert/strict');
const cue=(from,to,text='Text')=>from+' --> '+to+'\n'+text;
const first=cue('00:01.000','00:02.000');
const later=cue('00:03.000','00:04.000');
const codes=r=>r.issues.map(i=>i.code);

test('elapsed hours do not wrap',()=>{
  assert.equal(parseTime('100:00:01.500'),360001500);
  assert.equal(parseTime('1201:51:58,219'),4326718219);
});
test('bad minutes and short fractions are rejected',()=>{
  for (const t of ['12:60:00.000','00:10.2','-04:21.234','02:10.000z'])assert.equal(parseTime(t),null);
});
test('ignore notes, BOM, header and styles',()=>{
  const input='\uFEFFWEBVTT\r\n\r\nSTYLE\r\n::cue { color: white }\r\n\r\nNOTE ok\r\nx\r\n\r\n'+first;
  assert.deepEqual(codes(check(input)),[]);
});
test('CRLF indexed cue diagnostics have correct line numbers',()=>{
  const r=check('1\r\n00:00:00,000 --> 00:00:00,100\r\nHi');
  assert.equal(r.issues[0].line,2);
  assert.equal(r.issues[0].code,'short');
});
test('accept tabs and WebVTT cue settings',()=>{
  assert.equal(check('00:00.000\t-->\t00:02.000 line:0%\nHello').summary.errors,0);
});
test('reversed time',()=>assert.ok(codes(check(cue('00:02.000','00:01.000'))).includes('duration')));
test('empty file',()=>assert.deepEqual(codes(check('')),['no-cues']));
test('empty payload',()=>assert.deepEqual(codes(check(cue('00:00.000','00:01.000','<i></i>'))),['empty']));
test('header separator',()=>assert.ok(codes(check('WEBVTT\n'+first)).includes('header')));
test('missing cue separator',()=>assert.ok(codes(check(first+'\n'+later)).includes('separator')));
test('zero is a valid identifier and duplicates are flagged',()=>{
  assert.deepEqual(codes(check('0\n'+first+'\n\n0\n'+later)),['duplicate-id']);
});
test('touching endpoints do not overlap',()=>{
  assert.deepEqual(codes(check(first+'\n\n'+cue('00:02.000','00:03.000'))),[]);
});
test('nested overlaps use the latest ending cue',()=>{
  const r=check([cue('00:00.000','00:10.000'), first, later].join('\n\n'));
  assert.deepEqual(codes(r),['overlap','overlap']);
});
test('out of order captions',()=>assert.ok(codes(check(later+'\n\n'+first)).includes('order')));
test('grapheme counting handles Arabic marks and family emoji',()=>{
  const r=check(cue('00:00.000','00:01.000','<i>بَ👩‍👩‍👦</i>'),null,{maxCps:2,maxWidth:2});
  assert.deepEqual(codes(r),[]);
});
test('speed, width, lines',()=>{
  assert.deepEqual(codes(check(cue('00:00.000','00:01.000','ab\nc\nd'),null,
    {maxCps:3,maxWidth:1})),['speed','lines','width']);
});
test('a missing cue is skipped without a cascade',()=>{
  const end=cue('00:05.000','00:06.000');
  const r=check([first,later,end].join('\n\n'),first+'\n\n'+end);
  assert.equal(r.summary.paired,2);
  assert.deepEqual(codes(r),['unpaired']);
  assert.equal(r.issues[0].track,'A');
});
test('offset limit inclusive',()=>{
  assert.deepEqual(codes(check(first,cue('00:01.300','00:02.300'))),[]);
  assert.deepEqual(codes(check(first,cue('00:01.301','00:02.301'))),['offset']);
});
test('trailing unmatched translation cue',()=>{
  const r=check(first,first+'\n\n'+later);
  assert.equal(r.issues[0].track,'B');
  assert.equal(r.summary.paired,1);
});
test('no text leaks into report',()=>{
  const sentinel='private-course-lesson-'.repeat(4);
  const result=check(cue('00:00.000','00:01.000',sentinel),null,{extra:sentinel});
  assert.ok(!JSON.stringify(result).includes(sentinel));
  assert.ok(result.summary.warnings>0);
});
test('bad thresholds',()=>{
  for(const maxCps of [-1,0,NaN,Infinity,1.5])assert.throws(()=>check(first,null,{maxCps}));
  assert.throws(()=>check(first,null,{tolerance:-1}));
});
test('large payload limit',()=>{
  assert.throws(()=>check(cue('00:00.000','00:01.000','m'.repeat(8193))));
  assert.throws(()=>check('m'.repeat(4000001)));
});

const {timeline,shiftTrack}=require('./check.js');
test('shift preserves BOM, note text, line endings, settings, tabs and markup',()=>{
  const input='\ufeffWEBVTT\r\n\r\nNOTE text\r\n00:00.000 --> 00:01.200\r\n\r\n7\r\n00:01.200\t-->\t00:03.000 align:start\r\n<i>بَ</i>\r\n';
  assert.equal(shiftTrack(input,-1200),input.replace('01.200\t-->\t00:03.000','00.000\t-->\t00:01.800'));
});
test('shift preserves SRT formatting and expands WebVTT hours at rollover',()=>{
  assert.equal(shiftTrack('1\n00:00:00,005 --> 00:00:02,000\nHi',1000),'1\n00:00:01,005 --> 00:00:03,000\nHi');
  assert.equal(shiftTrack('59:59.900 --> 01:00:02.000\nHi',100),'01:00:00.000 --> 01:00:02.100\nHi');
});
test('negative times, invalid cues and inline timestamps block the edit',()=>{
  assert.throws(()=>shiftTrack(first,-1001));
  assert.throws(()=>shiftTrack(first,1.2));
  assert.throws(()=>shiftTrack(first+'\n\nnot a cue',200));
  assert.throws(()=>shiftTrack(first+'<00:01.500>',200));
  assert.throws(()=>shiftTrack('WEBVTT\nX-TIMESTAMP-MAP=MPEGTS:0\n\n'+first,200));
});
test('suggestions require enough pairs and consistent differences',()=>{
  const a=[first,later,cue('00:05.000','00:06.000')].join('\n\n');
  assert.equal(timeline(a,shiftTrack(a,600)).suggested,-600);
  assert.equal(timeline(first,shiftTrack(first,600)).suggested,null);
  assert.equal(timeline(a,[first,later,shiftTrack(cue('00:05.000','00:06.000'),600)].join('\n\n')).suggested,null);
});
test('missing translation in the example remains visible after alignment',()=>{
  const fs=require('node:fs');
  const a=fs.readFileSync('examples/sync-a.vtt','utf8');
  const b=fs.readFileSync('examples/sync-b.srt','utf8');
  const data=timeline(a,b);
  assert.equal(data.suggested,-600);
  assert.equal(data.paired,4);
  assert.deepEqual(codes(check(a,shiftTrack(b,data.suggested))),['unpaired']);
});
