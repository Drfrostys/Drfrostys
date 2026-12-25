import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [root, mode] = process.argv.slice(2);
assert.ok(mode === "original" || mode === "patched");
const lib = pathToFileURL(resolve(root, "packages/csv-parse/lib") + "/");
const { parse } = await import(new URL("sync.js", lib));
const { Parser } = await import(new URL("index.js", lib));
const infixOff = { comment: "#", comment_no_infix: true };
const strict = "CSV_INVALID_CLOSING_QUOTE";
const tests = [
  ['# skip\n""#second', { ...infixOff, delimiter: "#" }, [["", "second"]], [[""]]],
  ['"value"#tail', infixOff, strict, [["value#tail"]]],
  ['""#tail', infixOff, strict, [[""]]],
  ['"" #tail', { ...infixOff, rtrim: true }, "CSV_NON_TRIMABLE_CHAR_AFTER_CLOSING_QUOTE", [[""]]],
  ['"a"#x', { ...infixOff, relax_quotes: true }, [['"a"#x']], [["a#x"]]],
  ['""##café', { ...infixOff, delimiter: "##" }, [["", "café"]], [[""]]],
  ['# skip\r\n""#مرحبا\r\nx#y', { ...infixOff, delimiter: "#" }, [["", "مرحبا"], ["x", "y"]], "CSV_RECORD_INCONSISTENT_FIELDS_LENGTH"],
  ['#skip\n"#",b#c', infixOff, [["#", "b#c"]]],
  ['#skip\n#skip again\n"",#abc', infixOff, [["", "#abc"]]],
  ['"quoted"# comment', { comment: "#" }, [["quoted"]]],
  ['""# comment', { comment: "#" }, [[""]]],
  ['"#"# comment', { comment: "#", comment_no_infix: false }, [["#"]]],
  ['"value"#tail', {}, strict],
  ['"a"z', infixOff, strict],
];

async function streamed(parts, options) {
  const parser = new Parser(options);
  const rows = [];
  return new Promise((done, reject) => {
    parser.on("data", row => rows.push(row));
    parser.on("end", () => done(rows));
    parser.on("error", reject);
    for (const chunk of parts) parser.write(chunk);
    parser.end();
  });
}

let checks = 0;
for (const [text, options, fixed, before = fixed] of tests) {
  const expected = mode === "original" ? before : fixed;
  const buf = Buffer.from(text);
  async function check(run, label) {
    let result;
    try {
      result = await run();
    } catch (err) {
      if (!err.code) throw err;
      result = err.code;
    }
    assert.deepEqual(result, expected, JSON.stringify({text, options, label, result, expected}));
    checks++;
  }
  await check(() => parse(buf, options), "sync");
  await check(() => streamed(Array.from(buf, b => Buffer.from([b])), options), "bytewise");
  for (let i = 1; i < buf.length; i++) {
    await check(() => streamed([buf.subarray(0, i), buf.subarray(i)], options), i);
  }
}
console.log(mode, tests.length, "cases,", checks, "checks passed");
