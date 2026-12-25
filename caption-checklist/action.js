'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { check } = require('./check.js');

function readTrack(root, file, label) {
  try {
    if (!file || path.isAbsolute(file) || !/\.(srt|vtt)$/i.test(file)) throw Error();
    const full = fs.realpathSync(path.resolve(root, file));
    const rel = path.relative(root, full);
    if (rel === '..' || rel.startsWith('..' + path.sep) || path.isAbsolute(rel)) throw Error();
    const stat = fs.statSync(full);
    if (!stat.isFile() || stat.size > 4000000) throw Error();
    return new TextDecoder('utf-8', { fatal: true }).decode(fs.readFileSync(full));
  } catch {
    throw Error('Track ' + label + ' must be a UTF-8 .srt or .vtt file inside the workspace, up to 4 MB.');
  }
}

function limit(input, fallback) {
  if (input === undefined) return fallback;
  if (!/^\d+$/.test(input)) throw Error('Use whole numbers for tolerance and cps.');
  return Number(input);
}

function run(env) {
  const root = fs.realpathSync(env.GITHUB_WORKSPACE);
  const strict = (env.INPUT_STRICT ?? 'false').toLowerCase();
  if (strict !== 'true' && strict !== 'false') throw Error('Set strict to true or false.');
  const a = readTrack(root, env.INPUT_TRACK, 'A');
  const b = env.INPUT_TRANSLATION ? readTrack(root, env.INPUT_TRANSLATION, 'B') : null;
  const report = check(a, b, {
    tolerance: limit(env.INPUT_TOLERANCE, 300),
    maxCps: limit(env.INPUT_CPS, 20)
  });
  const { primary, secondary, paired, errors, warnings } = report.summary;
  const outputs = { errors, warnings, paired: paired ?? 0 };
  for (const [key, value] of Object.entries(outputs)) {
    fs.appendFileSync(env.GITHUB_OUTPUT, key + '=' + value + '\n');
  }

  const overview = [
    '### Caption Checklist', '',
    '| Cues A | Cues B | Paired | Errors | Warnings |',
    '| ---: | ---: | ---: | ---: | ---: |',
    '| ' + [primary, secondary ?? '–', paired ?? '–', errors, warnings].join(' | ') + ' |', ''
  ];
  // Limit annotations on noisy tracks and show errors before warnings.
  const shown = [];
  for (const severity of ['error', 'warning']) {
    for (const item of report.issues) {
      if (shown.length === 10) break;
      if (item.severity !== severity) continue;
      const note = item.track + ' line ' + item.line + ' [' + item.code + '] ' + item.detail;
      console.log('::' + severity + '::' + note);
      shown.push('- ' + note);
    }
  }
  if (report.issues.length > shown.length) {
    shown.push('', 'Showing 10 of ' + report.issues.length + ' findings. Run the CLI locally for all locations.');
  }
  fs.appendFileSync(env.GITHUB_STEP_SUMMARY, [...overview, ...shown, ''].join('\n'));
  console.log(errors + ' errors, ' + warnings + ' warnings.');
  return (errors > 0 || (strict === 'true' && warnings > 0)) ? 1 : 0;
}

try {
  process.exitCode = run(process.env);
} catch (error) {
  // Never forward filesystem messages or caption content into workflow commands.
  const message = error.code ? 'Cannot read the workspace or write the job report.' : error.message;
  console.error('::error::' + message);
  process.exitCode = 2;
}
