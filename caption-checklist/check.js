'use strict';

// The public API returns locations and numbers only. Never copy caption text into a report.
const CaptionChecklist = (() => {
  const defaults = Object.freeze({minDuration:700, maxCps:20, maxWidth:42, tolerance:300});
  const segmenter = new Intl.Segmenter('und', {granularity:'grapheme'});
  const length = s => {
    let n = 0;
    for (const _ of segmenter.segment(s)) n++;
    return n;
  };

  function parseTime(stamp) {
    const m = /^(?:(\d{2,6}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/.exec(stamp);
    if (!m) return null;
    return (Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000 + Number(m[4]);
  }

  function blocks(text) {
    if (typeof text !== 'string' || text.length > 4000000) throw Error('Use at most 4 million characters per track.');
    const rows = text.replace(/^\ufeff/, '').split(/\r\n?|\n/);
    const result = [];
    for (let i=0; i<rows.length; i++) {
      if (!rows[i].trim()) continue;
      const start = i;
      while (i < rows.length && rows[i].trim()) i++;
      result.push({line:start+1, lines:rows.slice(start,i)});
    }
    return result;
  }

  function parse(text, track, options, report) {
    const cues = [];
    const identifiers = new Set();
    let furthest = null;
    function inspect(line, severity, code, detail, start = null) {
      report.push({track, line, severity, code, detail, start});
    }
    for (const {line,lines} of blocks(text)) {
      if (/^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) {
        if (/^WEBVTT(?:\s|$)/.test(lines[0]) && lines.some(item => item.includes('-->'))) {
          inspect(line,'error','header','Separate the header and first cue with a blank line.');
        }
        continue;
      }
      const k = lines[0].includes('-->') ? 0 : 1;
      const match = lines[k]?.trim().match(/^(\S+)[ \t]+-->[ \t]+(\S+)(?:[ \t]+.*)?$/);
      const start = match ? parseTime(match[1]) : null;
      const end = match ? parseTime(match[2]) : null;
      if (start === null || end === null) {
        inspect(line,'error','timestamp','Expected a cue timing line with two valid timestamps.');
        continue;
      }
      const at = line+k;
      if (end <= start) {
        inspect(at,'error','duration','The end must follow the start.',start);
        continue;
      }
      if (k && identifiers.has(lines[0])) inspect(line,'warning','duplicate-id','Check this repeated identifier.',start);
      if (k) identifiers.add(lines[0]);
      const rows = lines.slice(k+1);
      if (rows.some(row=>/^\s*\d+:[\d.,:]+\s+-->/.test(row))) {
        inspect(at,'error','separator','Add a blank line between cues.',start);
        continue;
      }
      if (rows.some(row=>row.length>8192)) throw Error('A caption line exceeds 8192 characters.');
      const plain = rows.map(row=>row.replace(/<[^<>\n]+>/g,'').replace(/&(?:amp|lt|gt|nbsp|quot|apos);/g,'x')
        .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()).filter(Boolean);
      if (!plain.length) inspect(at,'error','empty','The cue has no visible text.',start);
      const previous = cues.at(-1);
      if (previous && start < previous.start) {
        inspect(at,'warning','order','This cue starts before the preceding cue.',start);
      } else if (furthest && start < furthest.end && end > furthest.start) {
        inspect(at,'warning','overlap','Overlaps line '+furthest.line+' by '+(Math.min(end,furthest.end)-Math.max(start,furthest.start))+' ms.',start);
      }
      const cue = {line:at,start,end};
      if (!furthest || furthest.end < end) furthest = cue;
      cues.push(cue);
      const duration = end-start;
      if (duration < options.minDuration) inspect(at,'warning','short',duration+' ms on screen.',start);
      const widths = plain.map(length);
      const count = widths.reduce((a,b)=>a+b,0);
      if (count * 1000 > options.maxCps * duration) inspect(at,'warning','speed',(1000*count/duration).toFixed(1)+' characters per second.',start);
      if (plain.length>2) inspect(at,'warning','lines',plain.length+' nonempty lines.',start);
      if (widths.some(w=>w>options.maxWidth)) inspect(at,'warning','width','Line exceeds '+options.maxWidth+' characters.',start);
    }
    if (!cues.length) inspect(1,'error','no-cues','No valid timed cues found.');
    return cues;
  }

  // Compare by time, not index. Skipping a cue must not shift all subsequent matches.
  function compare(left, right, tolerance, report, onPair) {
    const sorted = cues => [...cues].sort((a,b)=>a.start-b.start || a.end-b.end);
    const a=sorted(left), b=sorted(right);
    let i=0, j=0, paired=0;
    function unmatched(track,cue) {
      report.push({track,line:cue.line,severity:'warning',code:'unpaired',
        detail:'No corresponding timing in the other track.',start:cue.start});
    }
    while (i<a.length && j<b.length) {
      const x=a[i], y=b[j];
      const near = Math.abs(x.start-y.start)<=tolerance;
      if (!near && x.end<=y.start) { unmatched('A',x); i++; continue; }
      if (!near && y.end<=x.start) { unmatched('B',y); j++; continue; }
      if (!near || Math.abs(x.end-y.end)>tolerance) {
        report.push({track:'B',line:y.line,severity:'warning',code:'offset',
          detail:'Compared with A line '+x.line+', start '+(y.start-x.start)+' ms, end '+(y.end-x.end)+' ms.',start:y.start});
      }
      if (onPair) onPair(x,y);
      paired++;i++;j++;
    }
    while (i<a.length) unmatched('A',a[i++]);
    while (j<b.length) unmatched('B',b[j++]);
    return paired;
  }

  function check(primary, secondary=null, settings={}) {
    const options = {...defaults,...settings};
    for (const key of Object.keys(defaults)) {
      const value = options[key];
      const min = key==='minDuration' || key==='tolerance' ? 0 : 1;
      if (!Number.isSafeInteger(value) || value<min || value>100000) throw Error('Invalid setting '+key+'.');
    }
    const issues=[];
    const a=parse(primary,'A',options,issues);
    const b=secondary===null ? null : parse(secondary,'B',options,issues);
    const paired=b===null ? null : compare(a,b,options.tolerance,issues);
    const errors=issues.filter(i=>i.severity==='error').length;
    const summary={primary:a.length,secondary:b?.length??null,paired,errors,warnings:issues.length-errors};
    const rules=Object.fromEntries(Object.keys(defaults).map(key=>[key,options[key]]));
    return {summary,rules,issues};
  }

  // Separate from check() so a downloadable report never contains the source.
  function timeline(primary,secondary,tolerance=defaults.tolerance) {
    const issues=[];
    const a=parse(primary,'A',defaults,issues);
    const b=secondary.trim() ? parse(secondary,'B',defaults,issues) : [];
    const offsets=[];
    const paired=compare(a,b,tolerance,[],(x,y)=>offsets.push(x.start-y.start));
    offsets.sort((x,y)=>x-y);
    const median=offsets[Math.floor(paired/2)] || 0;
    // A single overlap is weak evidence. Only suggest consistent offsets.
    const consistent=offsets.filter(n=>Math.abs(n-median)<=80).length;
    const suggested=paired>=3 && consistent>=Math.ceil(paired*0.75) && median!==0 &&
      b.every(c=>c.start+median>=0) && !issues.some(i=>i.severity==='error') ? median : null;
    const end=[a,b].reduce((max,track)=>track.reduce((m,c)=>Math.max(m,c.end),max),0);
    return {a,b,end,suggested,paired,consistent};
  }

  function adjustedTime(original,offset) {
    const ms=parseTime(original)+offset;
    if (!Number.isSafeInteger(ms) || ms<0 || ms>=3600000000000) {
      throw Error('This shift would put a cue outside the supported range. No changes applied.');
    }
    const hours=Math.floor(ms/3600000);
    const two=n=>String(n).padStart(2,'0');
    const places=original.split(':').length===3 ? original.indexOf(':') : 0;
    const prefix=places || hours ? String(hours).padStart(Math.max(places,2),'0')+':' : '';
    return prefix+two(Math.floor(ms/60000)%60)+':'+two(Math.floor(ms/1000)%60)+
      (original.includes(',')?',':'.')+String(ms%1000).padStart(3,'0');
  }

  function shiftTrack(text,offset) {
    if (!Number.isSafeInteger(offset)) throw Error('Use whole milliseconds.');
    const issues=[];
    const cues=parse(text,'B',defaults,issues);
    if (issues.some(i=>i.severity==='error')) throw Error('Fix the translation errors before shifting.');
    if (/<(?:\d+:)?\d{2}:\d{2}\.\d{3}>|^X-TIMESTAMP-MAP[ \t]*=/m.test(text)) {
      throw Error('Inline timestamps and mapped media tracks need manual timing edits.');
    }
    const parts=text.split(/(\r\n?|\n)/);
    for(const cue of cues) {
      const position=2*(cue.line-1);
      parts[position]=parts[position].replace(/^(\s*)(\S+)([ \t]+-->[ \t]+)(\S+)/,
        (_,padding,start,arrow,end)=>padding+adjustedTime(start,offset)+arrow+adjustedTime(end,offset));
    }
    return parts.join('');
  }

  return {check,parseTime,defaults,timeline,shiftTrack};
})();
if (typeof module!=='undefined') module.exports=CaptionChecklist;
