// Run with Node.js 24 and Git. No installed jsdiff dependencies are needed.
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , checkout, mode] = process.argv;
assert.ok(checkout && ['original', 'patched'].includes(mode), 'Usage: node verify.mjs CHECKOUT original|patched');
const { parsePatch } = await import(pathToFileURL(resolve(checkout, 'src/patch/parse.ts')).href);

let cases = 0;
let truncated = 0;
for (const kind of ['rename', 'copy']) {
  for (const [a, b] of [['\u2028', '\u2029'], ['\u2029', '\u2028'], [' ', 'é']]) {
    const from = 'notes' + a + 'draft.md';
    const to = 'notes' + b + 'final.md';
    const cwd = mkdtempSync(join(tmpdir(), 'jsdiff-'));
    function git(...args) {
      return execFileSync('git', args, { cwd, encoding: 'utf8' });
    }
    try {
      git('init', '--quiet');
      writeFileSync(join(cwd, from), 'unchanged\n');
      git('add', '--', from);
      const base = git('write-tree').trim();
      const move = kind === 'copy' ? copyFileSync : renameSync;
      move(join(cwd, from), join(cwd, to));
      git('add', '-A');
      for (const quote of [false, true]) {
        const diff = git('-c', 'core.quotePath=' + quote, 'diff', '--cached',
          '--no-color', '--no-ext-diff', '--no-textconv', '--src-prefix=a/', '--dst-prefix=b/',
          '--find-renames', '--find-copies-harder', '--find-copies', base, '--');
        assert.ok(diff.includes('\n' + kind + ' from '), 'Git should detect a ' + kind);
        if (!quote) assert.ok(diff.includes(kind + ' from ' + from + '\n' + kind + ' to ' + to + '\n'));
        for (const eol of ['\n', '\r\n']) {
          const files = parsePatch(diff.replaceAll('\n', eol));
          assert.equal(files.length, 1);
          const [file] = files;
          assert.equal(kind === 'copy' ? file.isCopy : file.isRename, true);
          const broken = mode === 'original' && !quote && a !== ' ';
          assert.equal(file.oldFileName, 'a/' + (broken ? 'notes' : from));
          assert.equal(file.newFileName, 'b/' + (broken ? 'notes' : to));
          if (broken) truncated++;
          cases++;
        }
      }
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  }
}
console.log(mode + ' | ' + cases + ' cases checked | ' + truncated + ' pairs truncated');
