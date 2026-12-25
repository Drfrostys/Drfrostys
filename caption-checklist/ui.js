'use strict';
const examples={
  "a": "WEBVTT\n\n00:01.000 --> 00:04.500\nLight follows a straight path in a uniform medium.\n\n00:04.300 --> 00:06.800\nA mirror reflects light.\n\n00:07.000 --> 00:08.700\nWhat changes?\n",
  "b": "1\n00:00:01,050 --> 00:00:03,900\nينتقل الضوء في خط مستقيم في وسط متجانس.\n\n2\n00:00:07,000 --> 00:00:08,700\nما الذي يتغير؟\n"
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
    }
  } catch (e) { $('alerts').textContent=e.message; }
  filter();
}
function load(isExample) {
  for(const id of ['a','b']) $(id).value=isExample?examples[id]:'';
  for(const key of settings) $(key).value=CaptionChecklist.defaults[key];
  $('filter').value='all'; run();
}
for (const id of ['a','b',...settings]) {
  $(id).oninput=event=>{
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
      $(id).value=text;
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
load(true);
