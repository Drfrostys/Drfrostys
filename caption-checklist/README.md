# Caption Checklist

Inspect subtitle timing and readability, compare two language tracks, and save the findings as JSON. The browser version runs locally and has no upload service or analytics. The command line and JavaScript API use the same rules.

**[Try the 14-second demo](https://rawcdn.githack.com/Drfrostys/Drfrostys/fef5b6b006de4895614d06a4947ebcf23cb9dba6/caption-checklist/index.html)** · [Download](https://github.com/Drfrostys/Drfrostys/archive/refs/heads/main.zip) · [Automated checks](https://github.com/Drfrostys/Drfrostys/actions/workflows/captions.yml)

[![English and Arabic captions on a shared clock](preview.jpg)](https://rawcdn.githack.com/Drfrostys/Drfrostys/fef5b6b006de4895614d06a4947ebcf23cb9dba6/caption-checklist/index.html)

The sample runs on a public CDN. Select **Open the page** if its notice appears. Use the local copy for private files.

## Open it

Extract the [repository ZIP](https://github.com/Drfrostys/Drfrostys/archive/refs/heads/main.zip). Open `caption-checklist/index.html` in a modern browser. Keep `check.js` and `ui.js` next to it. No installation needed. For the CLI use Node.js 20 or newer.

Press **Play** to preview the English and Arabic tracks. The four translated cues each begin 600 ms late. Choose **Shift B by -600 ms** and drag the playhead to seven seconds. One English sentence still needs a translation. **Undo** restores the previous edit, and **Save** beside B saves the edited translation.

The example CLI files below use a separate fixture with four warnings. A long line exceeds the configured width, two cues overlap by 200 ms, one translation ends 600 ms early, and one English cue has no partner. Choose **Alignment** to isolate the last two. Selecting a line number takes you to the timing entry.

**Français.** Ouvrez `index.html` après extraction. Chargez les sous-titres dans A et la traduction dans B. Cliquez sur un numéro pour retrouver la ligne concernée. Enregistrez chaque piste modifiée séparément.

**العربية.** بعد فك الضغط افتح ملف `index.html`. ضع النص الأصلي في الخانة A والترجمة في الخانة B. اضغط على رقم السطر للانتقال إليه واحفظ كل ملف بعد التعديل. التقرير لا يتضمن نصوص الدرس.

## How synchronization works

The preview matches cues in time order. A suggested shift needs at least three pairs and agreement within 80 ms of the median for at least 75% of the pairs. A suggested correction is an estimate. Review it before saving, especially if translations split one caption into several or the offset changes over the course of a video.

The shift field accepts signed whole milliseconds. Only B changes. A shift that crosses zero or touches mapped or inline timestamps is refused. A new text edit or file load clears the previous undo state. Use the original file as a backup.

**Français.** Le bouton **Shift B** décale toute la traduction du nombre de millisecondes indiqué. Une valeur négative la fait apparaître plus tôt. **Undo** annule le dernier décalage.

بالعربية، يغيّر زر **Shift B** توقيت الترجمة الثانية فقط. القيمة السالبة تُظهر النص أبكر. للتراجع عن آخر تعديل اضغط على **Undo**، ولحفظ الترجمة اضغط على **Save** بجانب B.

## Command line

Run these commands from the caption-checklist directory.

```sh
node cli.js examples/lesson.vtt examples/translation.srt
node cli.js examples/lesson.vtt --json > report.json
node cli.js --maxCps 16 --maxWidth 38 --minDuration 800 --tolerance 250 examples/lesson.vtt
node cli.js - --strict < examples/translation.srt
npm test
```

Exit 0 means the input passed. Exit 1 means errors were found, or warnings were found with `--strict`. Exit 2 indicates a file or argument problem. A single dash reads stdin. Use `--` before a filename that begins with a dash.

## GitHub Actions

Use [the JavaScript action](action.yml) after checking out a repository containing captions. It uses the runner's Node.js 24 runtime and requires no package installation. The [example job](../.github/workflows/captions.yml) runs against the two bundled demo tracks and checks the output counts.

Copy [the example workflow](examples/captions.yml) to `.github/workflows/captions.yml`. Replace the two paths with files in your project. Remove the `translation` line to check a single track. Both actions below are pinned to specific commits.

```yaml
name: Check captions
on: pull_request
permissions:
  contents: read
jobs:
  captions:
    runs-on: ubuntu-24.04
    timeout-minutes: 3
    steps:
      - uses: actions/checkout@d23441a48e516b6c34aea4fa41551a30e30af803 # v6.1.0
        with:
          persist-credentials: false
      - uses: Drfrostys/Drfrostys/caption-checklist@7fbbe5ce670c4fa1f68f634ddf4df40a91b0066e
        with:
          track: captions/lesson.en.vtt
          translation: captions/lesson.ar.srt
```

For a [worked example](https://github.com/Drfrostys/Drfrostys/actions/runs/51814617386), the English and Arabic samples produce four timing warnings and one missing cue. The workflow succeeds so a reviewer can decide which differences are intentional. For a hard limit, put `strict: 'true'` beside `track`.

| Input | Meaning |
| --- | --- |
| `track` | Required path to an SRT or VTT file relative to the workspace root |
| `translation` | Optional path to track B for comparison |
| `tolerance` | Maximum timing difference in milliseconds, default 300 |
| `cps` | Maximum visible characters per second, default 20 |
| `strict` | Set to `'true'` to fail on warnings. Errors always fail the job. |

The action reads UTF-8 files up to 4 MB each. It rejects paths that resolve outside the workspace. It publishes numeric `errors`, `warnings` and `paired` outputs and a job summary with up to ten findings. A single track produces zero pairs. Each annotation uses track A or B and the source line number. Caption text stays out of diagnostics. GitHub can display input paths in the workflow log. Use invented examples in public workflows and run private lessons locally.

## Reuse the checker

```js
const {check} = require('./check.js')
const track = '00:00.000 --> 00:00.500\nBonjour'
const {issues, summary} = check(track, null, {minDuration: 800})
console.log(summary, issues.map(i => [i.track, i.line, i.code]))
```

The report gives track labels, one-based source lines, start times in milliseconds where available, and diagnostic details. It omits filenames, IDs and caption text. Timing and line counts can still be sensitive. Inspect the report before sharing it.

## How to read the results

| Check | Default or behavior |
| --- | --- |
| Timing | Invalid timestamps, end before start, out-of-order cues, overlaps |
| Pace | Warn under 700 ms or above 20 visible characters per second |
| Layout | Warn above 42 characters on one line or over two nonempty lines |
| Pairing | Greedy, one-to-one comparison in time order. Pair intervals that overlap or start within 300 ms |
| Offset | Flag a matched pair if either endpoint differs by more than 300 ms |
| Text | Count grapheme clusters with Intl.Segmenter. Ignore simple inline tags and directional marks |

The defaults are adjustable heuristics. A speaker change or a split translation can produce an intentional warning. The tool cannot assess translation accuracy. It accepts common UTF-8 WebVTT and SubRip blocks separated by blank lines. Each timestamp needs three fractional digits. Positioning and styling are outside the checks. A malformed block may yield more than one finding. Use the original subtitle file to verify any proposed edit.

The browser accepts files up to 4 MB. The library limits each track to 4 million characters and individual payload lines to 8192 characters. Saving a track writes the editor contents in UTF-8 with normalized line endings. Always keep the original.

## Development

Add an invented example and a regression test before changing a rule. Do not include real course files, credentials or private URLs. The project is MIT licensed. Initial implementation and tests were developed with Codex assistance.
