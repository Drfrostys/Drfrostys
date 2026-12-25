// Node 24. This runner loads code from a local checkout. Use a trusted revision.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire, stripTypeScriptTypes} from 'node:module';
import {resolve} from 'node:path';

const [name, root, mode] = process.argv.slice(2);
if (!['subtitle.js','node-webvtt'].includes(name) || !root || !['original','patched'].includes(mode)) {
  throw Error('Usage: node verify.mjs subtitle.js|node-webvtt PATH original|patched');
}

if (name==='subtitle.js') {
  // Use the actual pure functions, without installing the unrelated stream dependencies.
  const source=file=>readFileSync(resolve(root,'src',file+'.ts'),'utf8');
  const pad=source('utils').split('export const createDuplex')[0];
  const ts=[pad,source('formatTimestamp'),source('parseTimestamp')].join('\n').replace(/^import .*$/gm,'');
  const js=stripTypeScriptTypes(ts);
  const {formatTimestamp,parseTimestamp}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
  const day=86400000;
  assert.equal(formatTimestamp(day-1),'23:59:59,999');
  if(mode==='original') {
    assert.equal(formatTimestamp(day),'00:00:00,86400000');
    assert.throws(()=>parseTimestamp(formatTimestamp(day)));
    console.log('Reproduced the elapsed-time rollover.');
  } else {
    assert.equal(formatTimestamp(day),'24:00:00,000');
    assert.equal(formatTimestamp(360001500,{format:'WebVTT'}),'100:00:01.500');
    const durations=[0,999,60000,day-1,day,90000000,360001500,4326718219,
      ...Array.from({length:500},(_,i)=>i*17657291)];
    for(const format of ['SRT','WebVTT']) {
      for(const ms of durations) assert.equal(parseTimestamp(formatTimestamp(ms,{format})),ms);
    }
    console.log('Passed '+durations.length*2+' nonnegative timestamp round trips.');
  }
} else {
  const {compile}=createRequire(import.meta.url)(resolve(root,'lib/compiler.js'));
  const render=identifier=>compile({valid:true,cues:[{identifier,start:0,end:1,styles:'',text:'A'}]});
  const expected=id=>'WEBVTT\n\n'+(id===null||id===''?'':id+'\n')+'00:00:00.000 --> 00:00:01.000\nA\n';
  assert.equal(render(''),expected(''));
  assert.throws(()=>render({}),/identifier value/);
  if(mode==='original') {
    assert.throws(()=>render(null),TypeError);
    for(const id of [0,12]) assert.equal(render(id),expected(''));
    console.log('Reproduced the null exception and numeric ID loss.');
  } else {
    for(const id of [null,0,12,'','0','12','a-1','العربية']) assert.equal(render(id),expected(id));
    console.log('Passed numeric, null and string ID serialization checks.');
  }
}