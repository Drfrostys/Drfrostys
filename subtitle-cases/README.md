# Subtitle regression cases

This directory contains two bug reproductions and a proposed subtitle module for [KalkuNet](#kalkunet-media-utilities). Each patch includes tests in the target project's own framework. [Our workflow](https://github.com/Drfrostys/Drfrostys/actions/runs/51813411718) applies the patches to specific upstream revisions. Follow the pull request links for maintainer reviews and merge status.

| Case | Reproduction | Proposed change | Review |
| --- | --- | --- | --- |
| [subtitle.js #103](https://github.com/gsantiago/subtitle.js/issues/103) | Formatting 24 hours wraps to midnight and produces a millisecond field eight digits long. | [Compute elapsed time directly](./subtitle.js.patch) | [PR #104](https://github.com/gsantiago/subtitle.js/pull/104) |
| [node-webvtt #183](https://github.com/osk/node-webvtt/issues/183) | Rendering a null identifier throws. Numeric IDs, including zero, disappear. | [Skip only null or empty identifiers](./node-webvtt.patch) | [PR #184](https://github.com/osk/node-webvtt/pull/184) |

## Run locally

Use Node.js 24 and Git. Start in this directory with a fresh, disposable checkout. These commands load code from the named project. Inspect the source before running it.

```sh
git clone https://github.com/gsantiago/subtitle.js.git ../demo-subtitle
git -C ../demo-subtitle checkout --detach e4c7ad0427dd102619a09378e69cfdcd831a7582
node verify.mjs subtitle.js ../demo-subtitle original
git -C ../demo-subtitle apply --check "$PWD/subtitle.js.patch"
git -C ../demo-subtitle apply "$PWD/subtitle.js.patch"
node verify.mjs subtitle.js ../demo-subtitle patched
```

```sh
git clone https://github.com/osk/node-webvtt.git ../demo-webvtt
git -C ../demo-webvtt checkout --detach af2dbb541ae29f9ccada05db9b9250111cb4848c
node verify.mjs node-webvtt ../demo-webvtt original
git -C ../demo-webvtt apply --check "$PWD/node-webvtt.patch"
git -C ../demo-webvtt apply "$PWD/node-webvtt.patch"
node verify.mjs node-webvtt ../demo-webvtt patched
```

The original checks assert the exact failure so a broken reproduction is visible. The patched checks exercise 508 durations in two timestamp formats and numeric, null, empty, Arabic and other string identifiers. Each project has its own CI job. The timestamp test extracts the standalone formatter, parser and padding function, strips TypeScript annotations and skips unrelated stream imports. The WebVTT test loads the compiler module directly. The [workflow](../.github/workflows/subtitle-cases.yml) follows these focused checks with each project's full test suite in its own temporary checkout. To reproduce this part, enter the patched `demo-subtitle` or `demo-webvtt` directory from the steps above and run the following commands on Node.js 24.

```sh
npm ci --ignore-scripts --legacy-peer-deps --no-fund --no-audit
CI=true npm test
```

The WebVTT suite includes the project's ESLint and coverage checks. The subtitle.js suite loads the TypeScript entry point and exercises the stream API as well as standalone formatters.

## KalkuNet media utilities

[Issue 23](https://github.com/pingtux/kalkunet-core/issues/23) requests a standalone TypeScript implementation. The [proposed patch](kalkunet-core.patch) in [pull request #36](https://github.com/pingtux/kalkunet-core/pull/36) adds four exported functions and their tests. It preserves elapsed hours and string IDs, clips shifted cues at zero, and counts grapheme clusters for reading speed. An offset that moves a cue entirely before the origin removes that cue. The parser handles common text cues. It skips WebVTT styling and positioning.

To test from this directory, use an isolated checkout with Node 22 installed.

```sh
git clone https://github.com/pingtux/kalkunet-core.git ../demo-kalkunet
git -C ../demo-kalkunet checkout --detach 816bec83267b54d616ac5ccde31a2574e3365bf3
git -C ../demo-kalkunet apply --check "$PWD/kalkunet-core.patch"
git -C ../demo-kalkunet apply "$PWD/kalkunet-core.patch"
cd ../demo-kalkunet
npm install --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run build
```

## Attribution

The original bug reports belong to the authors linked above. The code context in each patch is covered by the respective upstream MIT license in [licenses](./licenses). The verification code and patches were prepared with Codex assistance.

