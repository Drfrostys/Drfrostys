'use strict';

const {readFileSync} = require('node:fs');
const {check,defaults} = require('./check.js');

function main(args) {
  if (!args.length || args.includes('--help')) {
    console.log('Usage: node cli.js TRACK [TRANSLATION] [--json] [--strict]');
    console.log('Set limits with --maxCps 20 --minDuration 700 --maxWidth 42 --tolerance 300');
    console.log('Read stdin with -. Exit codes are 0 for success, 1 for findings and 2 for usage or file errors.');
    return 0;
  }
  const files=[], settings={};
  let json=false, strict=false, positional=false;
  for(let i=0;i<args.length;i++) {
    const value=args[i];
    if (positional) files.push(value);
    else if (value==='--') positional=true;
    else if (value==='--json') json=true;
    else if (value==='--strict') strict=true;
    else if (value.startsWith('--') && Object.hasOwn(defaults,value.slice(2))) settings[value.slice(2)] = Number(args[++i]);
    else if (value.startsWith('-') && value!=='-') throw Error('Unknown option. Use --help.');
    else files.push(value);
  }
  if(!files.length || files.length>2 || files.filter(p=>p==='-').length>1) throw Error('Pass one or two tracks. Stdin can only be read once.');
  const data=files.map((path,index)=>{
    try { return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path==='-'?0:path)); }
    catch { throw Error('Unable to read track '+(index?'B':'A')+' as UTF-8.'); }
  });
  const report=check(data[0],data[1],settings);
  const {errors,warnings}=report.summary;
  if(json) console.log(JSON.stringify(report,null,2));
  else {
    for (const issue of report.issues) {
      console.log(issue.track+':'+issue.line+' '+issue.severity+' ['+issue.code+'] '+issue.detail);
    }
    console.log(errors+' errors, '+warnings+' warnings.');
  }
  return errors || (strict && warnings) ? 1 : 0;
}
try { process.exitCode = main(process.argv.slice(2)); }
catch(error) { console.error(error.message); process.exitCode = 2; }
