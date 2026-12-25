'use strict';
const examples={
  "a": "WEBVTT\n\n00:01.000 --> 00:03.000\nThe moon reflects sunlight.\n\n00:03.300 --> 00:05.600\nWe see its bright side.\n\n00:06.000 --> 00:08.300\nIts shape seems to change.\n\n00:08.700 --> 00:10.900\nLook again tomorrow.\n\n00:11.500 --> 00:13.800\nWhat do you notice?\n",
  "b": "1\n00:00:01,600 --> 00:00:03,600\nيعكس القمر ضوء الشمس.\n\n2\n00:00:03,900 --> 00:00:06,200\nنرى جانبه المضيء.\n\n3\n00:00:09,300 --> 00:00:11,500\nألقِ نظرة أخرى غدًا.\n\n4\n00:00:12,100 --> 00:00:14,400\nماذا تلاحظ؟\n"
};
const $ = id=>document.getElementById(id);
let report, cursor=0, items=[], timer;
const settings=Object.keys(CaptionChecklist.defaults);

function jump(item) {
  const editor=$(item.track.toLowerCase());
  const lines=editor.value.split('\n');
  const start=lines.slice(0,item.line-1).reduce((n,s)=>n+s.length+1,0);
  editor.focus();
  editor.setSelectionRange(start,start+lines[item.line-1].length);
  editor.scrollTop=Math.max(0,(item.line-3)*parseFloat(getComputedStyle(editor).lineHeight));
}

function nextPage() {
  for (const issue of items.slice(cursor,cursor+75)) {
    const line=document.createElement('li');
    const badge=document.createElement('span');
    badge.className='pill '+issue.severity;
    badge.textContent=issue.code;
    badge.setAttribute('aria-label',issue.severity+' '+issue.code);
    const button=document.createElement('button');
    button.textContent=issue.track+' · '+issue.line;
    button.setAttribute('aria-label','Go to '+issue.track+' line '+issue.line);
    button.onclick=()=>jump(issue);
    const text=document.createElement('span');
    text.textContent=issue.detail;
    line.append(button,badge,text);
    $('results').append(line);
  }
  cursor+=75;
  $('more').hidden=cursor>=items.length;
}
function filter() {
  cursor=0;
  const value=$('filter').value;
  $('results').replaceChildren();
  $('results').scrollTop=0;
  items=(report?.issues??[]).filter(i=>value==='all' || value===i.severity ||
    (value==='alignment' && ['unpaired','offset'].includes(i.code)));
  if (report && !items.length) {
    const row=document.createElement('li');
    row.style.display='block';
    row.textContent=report.issues.length?'No findings for this filter.':'No findings at these thresholds.';
    $('results').append(row);
  }
  nextPage();
}
function run() {
  pause();
  $('sync').hidden=true;
  clearTimeout(timer);
  $('alerts').textContent='';
  $('export').disabled=true;
  for(const id of ['a','b']) $('save-'+id).disabled=!$(id).value.trim();
  $('totals').textContent='';
  report=null;
  try {
    if (!$('a').value.trim()) {
      $('totals').textContent='Open or paste the original track to begin.';
    } else {
      const opts=Object.fromEntries(settings.map(id=>[id,$(id).valueAsNumber]));
      report=CaptionChecklist.check($('a').value,$('b').value.trim()?$('b').value:null,opts);
      const s=report.summary;
      const count=(n,noun)=>n+' '+noun+(n===1?'':'s');
      $('totals').textContent='A · '+count(s.primary,'cue')+(s.secondary===null?'':' / B · '+count(s.secondary,'cue')+
        ' / '+s.paired+' paired')+' / '+count(s.errors,'error')+' / '+count(s.warnings,'warning');
      $('export').disabled=false;
      showTimeline(opts.tolerance);
    }
  } catch (e) { $('alerts').textContent=e.message; }
  filter();
}
function load(isExample) {
  discardHistory(); $('scrub').value='1850';
  for(const id of ['a','b']) $(id).value=isExample?examples[id]:'';
  for(const key of settings) $(key).value=CaptionChecklist.defaults[key];
  $('filter').value='all'; run();
}
for (const id of ['a','b',...settings]) {
  $(id).oninput=event=>{
    pause(); $('sync').hidden=true;
    if(id==='a'||id==='b') discardHistory();
    if (id==='a' && $('b').value===examples.b && (!$(id).value.trim() || event.inputType==='insertFromPaste')) $('b').value='';
    clearTimeout(timer);
    report=null;filter();
    $('totals').textContent='Checking…';
    $('export').disabled=true;
    timer=setTimeout(run,180);
  };
}
for (const id of ['a','b']) {
  const field=$('file-'+id);
  $('open-'+id).onclick=()=>field.click();
  $('save-'+id).onclick=()=>{
    const text=$(id).value;
    if(!text.trim())return;
    const ext=/^WEBVTT(?:\s|$)/.test(text.trimStart())?'vtt':'srt';
    download('track-'+id+'.'+ext,text,'text/plain;charset=utf-8');
  };
  field.onchange=async()=>{
    const file=field.files[0];
    field.value='';
    if(!file)return;
    try {
      if(file.size>4000000)throw Error();
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if ($(id).value && $(id).value!==examples[id] && !confirm('Replace this track?'))return;
      if(id==='a' && $('b').value===examples.b)$('b').value='';
      discardHistory(); $(id).value=text;
      run();
    }catch{ $('alerts').textContent='Open a UTF-8 subtitle file smaller than 4 MB.'; }
  };
}
$('filter').onchange=filter;
$('more').onclick=nextPage;
$('reset').onclick=()=>{if(confirm('Replace both tracks with the example?')) load(true);};
$('clear').onclick=()=>{if(confirm('Clear both tracks and review settings?')) load(false);};
function download(name,text,type){
  const a=document.createElement('a');
  a.download=name;
  a.href=URL.createObjectURL(new Blob([text],{type}));
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
$('export').onclick=()=>{
  if(report)download('report.json',JSON.stringify(report,null,2)+'\n','application/json');
};

let tracks=null, undo=null, animation=0, origin=0, startAt=0;
function discardHistory() {
  pause();
  undo=null;
  tracks=null;
  for (const id of ['a','b']) {
    $('caption-'+id).textContent='';
    const canvas=$('rail-'+id);
    canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  }
  $('applied').textContent='';
  $('shift').value='0';
  $('undo').hidden=true;
}
function pause() {
  cancelAnimationFrame(animation);
  animation=0;
  $('play').textContent='Play';
}
function frame(stamp) {
  const position=Math.min(tracks.end,Math.round(startAt+stamp-origin));
  $('scrub').value=String(position);
  renderTime();
  if (position>=tracks.end) pause();
  else animation=requestAnimationFrame(frame);
}
function clock(ms) {
  const two=n=>String(n).padStart(2,'0');
  const hours=Math.floor(ms/3600000);
  return (hours?two(hours)+':':'')+two(Math.floor(ms/60000)%60)+':'+two(Math.floor(ms/1000)%60)+'.'+String(ms%1000).padStart(3,'0');
}

function makePreview(cues,value,id,color) {
  const lines=value.split('\n');
  const image=document.createElement('canvas');
  image.width=1800; image.height=38;
  const ctx=image.getContext('2d');
  ctx.fillStyle=color;
  const intervals=cues.map(cue=>{
    const words=[];
    for(let i=cue.line;i<lines.length&&lines[i].trim();i++)words.push(lines[i]);
    const text=words.join(' ').replace(/<[^<>]*>/g,'').replace(/&amp;/g,'&')
      .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ');
    const x=cue.start*image.width/tracks.end;
    const w=Math.max(2,(cue.end-cue.start)*image.width/tracks.end-2);
    ctx.beginPath();ctx.roundRect(x,3,w,32,Math.min(7,w/2));ctx.fill();
    return {...cue,text};
  }).sort((x,y)=>x.start-y.start);
  // Prefix maxima let a backward scan stop after the last possible overlap.
  let end=0;
  for(const item of intervals) {
    end=Math.max(end,item.end);
    item.latest=end;
  }
  const canvas=$('rail-'+id), display=$('caption-'+id);
  const draw=canvas.getContext('2d');
  return ms=>{
    let lo=0,hi=intervals.length;
    while(lo<hi){
      const m=(lo+hi)>>>1;
      if(intervals[m].start<=ms)lo=m+1;
      else hi=m;
    }
    const active=[];
    for(let i=lo-1;i>=0 && intervals[i].latest>ms && active.length<4;i--) {
      if(intervals[i].end>ms)active.push(intervals[i].text);
    }
    const text=active.reverse().join('  /  ') || '—';
    if(display.textContent!==text)display.textContent=text;
    draw.clearRect(0,0,canvas.width,canvas.height);
    draw.drawImage(image,0,0);
    const x=ms*canvas.width/tracks.end;
    draw.fillStyle='#17213f';draw.fillRect(x-5,0,10,canvas.height);
    draw.fillStyle='#fff';draw.fillRect(x-2,0,4,canvas.height);
  };
}
function renderTime(){
  const ms=$('scrub').valueAsNumber;
  $('stamp').textContent=clock(ms);
  $('scrub').setAttribute('aria-valuetext',clock(ms));
  tracks.renderA(ms); tracks.renderB(ms);
}
function showTimeline(tolerance) {
  tracks=CaptionChecklist.timeline($('a').value,$('b').value,tolerance);
  if(!tracks.end || !tracks.a.length)return;
  $('sync').hidden=false;
  const current=$('scrub').valueAsNumber;
  $('scrub').max=tracks.end;
  $('scrub').value=current<tracks.end?current:tracks.a[0].start;
  tracks.renderA=makePreview(tracks.a,$('a').value,'a','#94abff');
  tracks.renderB=makePreview(tracks.b,$('b').value,'b','#ffc47c');
  const choice=tracks.suggested;
  $('suggestion').hidden=choice===null;
  $('suggestion').textContent='Shift B by '+(choice>0?'+':'')+choice+' ms';
  $('offset-hint').textContent=choice!==null ?
    tracks.consistent+' matching starts suggest B is '+Math.abs(choice)+' ms '+(choice<0?'late.':'early.') :
    tracks.b.length?tracks.paired+' paired cues. Drag the playhead to compare.':'Add track B to compare timing.';
  $('apply').disabled=$('shift').disabled=!tracks.b.length;
  $('undo').hidden=!undo;
  renderTime();
}
function applyOffset(offset) {
  try {
    if (!offset) throw Error('Enter a nonzero shift in whole milliseconds.');
    const previous=$('b').value;
    const next=CaptionChecklist.shiftTrack(previous,offset);
    if(next.length>$('b').maxLength)throw Error('This track would exceed the editor limit.');
    undo=previous;
    $('b').value=next;
    $('shift').value='0';
    $('applied').textContent='Shifted B by '+offset+' ms. Save B to keep it.';
    run();
  } catch(e) {
    $('applied').textContent=e.message;
  }
}
$('undo').onclick=()=>{
  if(!undo)return;
  $('b').value=undo;discardHistory();run();
};
$('apply').onclick=()=>applyOffset($('shift').valueAsNumber);
$('suggestion').onclick=()=>applyOffset(tracks.suggested);
$('play').onclick=()=>{
  if(animation){pause();return;}
  startAt=$('scrub').valueAsNumber;
  if(startAt>=tracks.end)startAt=0;
  origin=performance.now();
  $('play').textContent='Pause';
  animation=requestAnimationFrame(frame);
};
$('scrub').oninput=()=>{pause();renderTime();};
for (const id of ['a','b']) {
  $('rail-'+id).onclick=event=>{
    pause();
    const rect=event.currentTarget.getBoundingClientRect();
    $('scrub').value=String(Math.round(tracks.end*(event.clientX-rect.left)/rect.width));
    renderTime();
  };
}
$('cdn-note').hidden=!location.hostname.endsWith('.githack.com');
load(true);
