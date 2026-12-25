# Git filenames with Unicode separators

A Git rename from `notes\u2028draft.md` to `notes\u2029final.md` can appear to be a rename from `a/notes` to `b/notes`. The escapes here represent single characters. When `core.quotePath=false`, Git can write them directly into an extended patch header. The JavaScript regular expression `.` stops at either character.

[The patch](unicode-paths.patch) keeps the separators in rename and copy paths while excluding CR and LF. [The independent check](verify.mjs) asks Git to create the patches in disposable directories. It tests both orders of the separators, an ordinary space and accent as a control, both Git quoting settings, and LF and CRLF line endings. It checks the exact paths and the operation for every case.

## Reproduce on Linux with Git and Node.js 24

Run these commands from this directory. The first check expects eight path pairs to be truncated on the pinned revision. The second expects all 24 pairs to survive intact.

```sh
git clone https://github.com/kpdecker/jsdiff.git upstream
git -C upstream checkout --detach 96bd4f241cb43408913d5000b2d591c499fccad9
node verify.mjs upstream original
git -C upstream apply ../unicode-paths.patch
node verify.mjs upstream patched
```

To run the full suite, use the version of Yarn declared in the upstream package.

```sh
cd upstream
corepack enable
yarn install --immutable
MOCHA_OPTIONS=--timeout=60000 yarn test
```

[View the verification runs](https://github.com/Drfrostys/Drfrostys/actions/workflows/jsdiff.yml) · [Upstream parser](https://github.com/kpdecker/jsdiff/blob/96bd4f241cb43408913d5000b2d591c499fccad9/src/patch/parse.ts) · [Upstream license](LICENSE)

The patch and regression checks were prepared with assistance from Codex.
