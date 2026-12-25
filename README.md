# Drfrostys

I build offline tools for sharing bug reports, comparing spreadsheets and creating multilingual lessons.

## [PixelCover](https://github.com/Drfrostys/pixelcover) · Redact a screenshot before sharing it

[**Try the live demo**](https://drfrostys.github.io/pixelcover/) · [Download the offline app](https://github.com/Drfrostys/pixelcover/releases/latest/download/pixelcover-offline.html) · [Release notes and checksum](https://github.com/Drfrostys/pixelcover/releases/latest)

| Before · sample screenshot | After · exported PNG |
| --- | --- |
| [![Invented diagnostic screenshot with an email, device code and file path](https://raw.githubusercontent.com/Drfrostys/pixelcover/34a8ae9703de0270b6838bcda6098a443fcd02aa/docs/example-before.png)](https://drfrostys.github.io/pixelcover/) | [![The same screenshot with the three sample values covered](https://raw.githubusercontent.com/Drfrostys/pixelcover/34a8ae9703de0270b6838bcda6098a443fcd02aa/docs/example-after.png)](https://drfrostys.github.io/pixelcover/) |

Choose **Before / After** and drag the divider to see which details the covers hide. For your own screenshot, draw the covers yourself and check **Export Preview** before sharing. The app runs in your browser in English, French and Arabic.

[Essayer en français](https://drfrostys.github.io/pixelcover/) · Sélectionnez **FR** pour masquer les informations sensibles d’une capture d’écran.

<p lang="ar" dir="rtl"><a href="https://drfrostys.github.io/pixelcover/">جرّب الأداة بالعربية</a> · اختر «عربي» لإخفاء المعلومات الحساسة في لقطة الشاشة قبل مشاركتها.</p>

## [Explainer Studio](https://github.com/Drfrostys/youtube) · Turn a command or diagram into a short demo

[**Open the studio**](https://drfrostys.github.io/youtube/) · [Download the offline app](https://github.com/Drfrostys/youtube/releases/latest/download/explainer-studio-offline.html) · [Release notes and checksum](https://github.com/Drfrostys/youtube/releases/latest)

Choose from 132 templates, edit the text and scrub the timeline. Try a [terminal walkthrough](https://github.com/Drfrostys/youtube/blob/v1.0.0/docs/showcase-cli.png) or a [3D launch](https://github.com/Drfrostys/youtube/blob/v1.0.0/docs/showcase-3d.png). Export a PNG, save your settings as JSON or record WebM in a supported browser. The interface supports English, French and Arabic.

## Tools for logs and spreadsheets

| [PasteWard](https://github.com/Drfrostys/pasteward) | [SheetPair](https://github.com/Drfrostys/sheetpair) |
| --- | --- |
| **Share an error without the whole terminal session.** Mask common sensitive values, remove individual lines and copy the result as Markdown. | **Compare two CSV files even when the rows move.** Inspect changed cells, find duplicates and match records by a second key. |
| [Download PasteWard](https://github.com/Drfrostys/pasteward/releases/latest/download/pasteward-offline.html) · [Release notes and checksum](https://github.com/Drfrostys/pasteward/releases/latest) | [Download SheetPair](https://github.com/Drfrostys/sheetpair/releases/latest/download/sheetpair-offline.html) · [Release notes and checksum](https://github.com/Drfrostys/sheetpair/releases/latest) |
| [![PasteWard checks](https://github.com/Drfrostys/pasteward/actions/workflows/checks.yml/badge.svg)](https://github.com/Drfrostys/pasteward/actions/workflows/checks.yml) | [![SheetPair checks](https://github.com/Drfrostys/sheetpair/actions/workflows/checks.yml/badge.svg)](https://github.com/Drfrostys/sheetpair/actions/workflows/checks.yml) |

Open either HTML download in a browser to try it offline with invented data. PasteWard recognizes IPv6 addresses with interface names. SheetPair reads spreadsheet files with a `sep=;` line above the column names.

**Français** · Masquez les données sensibles d’un journal ou comparez deux fichiers CSV hors ligne.

<p lang="ar" dir="rtl">أخفِ المعلومات الحساسة قبل مشاركة سجلات الأخطاء، أو قارن ملفَّي CSV حتى لو تغيّر ترتيب الصفوف.</p>

## [Caption Checklist](https://github.com/Drfrostys/Drfrostys/tree/main/caption-checklist)

**[Try the bilingual demo](https://rawcdn.githack.com/Drfrostys/Drfrostys/fef5b6b006de4895614d06a4947ebcf23cb9dba6/caption-checklist/index.html)** · [Download for offline use](https://github.com/Drfrostys/Drfrostys/archive/refs/heads/main.zip) · [CLI and JavaScript guide](https://github.com/Drfrostys/Drfrostys/blob/main/caption-checklist/README.md)

[![Timing preview with the English and Arabic lines for “The moon reflects sunlight”, over a two-track timeline with a 600 ms delay](https://raw.githubusercontent.com/Drfrostys/Drfrostys/fef5b6b006de4895614d06a4947ebcf23cb9dba6/caption-checklist/preview.jpg)](https://rawcdn.githack.com/Drfrostys/Drfrostys/fef5b6b006de4895614d06a4947ebcf23cb9dba6/caption-checklist/index.html)

Try **Shift B by -600 ms**, then move to seven seconds. The timing now matches, but one translation is still missing. **Undo** lets you compare both versions.

The demo uses a public CDN. Select **Open the page** if you see its notice. For private lessons, extract the ZIP and open `caption-checklist/index.html` locally. The app can export a diagnostic report without caption text or filenames.

**Français** · Comparez deux pistes, corrigez le décalage et retrouvez les répliques sans traduction.

<p dir="rtl" lang="ar">قارن توقيت الترجمة العربية بالنص الأصلي، وصحّح التأخير، واكتشف الجمل التي لم تُترجم بعد.</p>

### Check subtitles on every pull request

[Add the GitHub Action](https://github.com/Drfrostys/Drfrostys/tree/main/caption-checklist#github-actions) to catch timing mistakes before a lesson ships. It compares one or two files and reports the track and line number for up to ten findings. [See the example review](https://github.com/Drfrostys/Drfrostys/actions/runs/51814617386) with four late cues and one missing translation.

## Open-source contributions

| Pull request | What it changes | Tests |
| --- | --- | --- |
| [Node CSV #609](https://github.com/adaltas/node-csv/pull/609) | Keep a field after an empty quoted value when the delimiter also marks full-line comments. | [Reproduction](https://github.com/Drfrostys/Drfrostys/tree/main/csv-comments) · [Parser suite](https://github.com/Drfrostys/Drfrostys/actions/runs/51842267783/job/160275535114) |
| [Academic Commercialization Agent #1355](https://github.com/shuxiachai/academic-commercialization-agent/pull/1355) | Show the selected sample’s name above the report on a phone. | [Upstream checks](https://github.com/shuxiachai/academic-commercialization-agent/pull/1355/checks) |
| [Fastfetch #2881](https://github.com/fastfetch-cli/fastfetch/pull/2881) | Count loaded Tiny Core Linux extensions while excluding archives that were only downloaded. | [Linux fixture](https://github.com/Drfrostys/Drfrostys/tree/main/fastfetch-tce) · [Two builds and CTest](https://github.com/Drfrostys/Drfrostys/actions/runs/51822543325) |
| [Shields.io #12389](https://github.com/badges/shields/pull/12389) | Show a package’s declared version range for npm, Bun, Deno or another engine in a badge. | [Service tests](https://github.com/Drfrostys/Drfrostys/tree/main/shields-engine) · [Core and package suites](https://github.com/Drfrostys/Drfrostys/actions/runs/51823034180) |
| [jsdiff #786](https://github.com/kpdecker/jsdiff/pull/786) | Keep filenames intact when a Git rename or copy contains a Unicode line or paragraph separator. | [24 Git cases](https://github.com/Drfrostys/Drfrostys/tree/main/git-paths) · [Full suite](https://github.com/Drfrostys/Drfrostys/actions/runs/51820048177/job/160204647673) |
| [KalkuNet #36](https://github.com/pingtux/kalkunet-core/pull/36) | Parse SRT and WebVTT, shift cue times and measure reading speed. A letter and its combining mark count as one character. | [Types, tests and build](https://github.com/Drfrostys/Drfrostys/actions/runs/51813411718/job/160183435620) |
| [subtitle.js #104](https://github.com/gsantiago/subtitle.js/pull/104) | Preserve elapsed hours so that a 25-hour timestamp formats as `25:00:00,000` and parses back correctly. | [Regression and full suite](https://github.com/Drfrostys/Drfrostys/actions/runs/51813411718/job/160183436127) |
| [node-webvtt #184](https://github.com/osk/node-webvtt/pull/184) | Preserve numeric cue identifiers, including zero, and omit the identifier line for `null`. | [Lint, tests and coverage](https://github.com/Drfrostys/Drfrostys/actions/runs/51813411718/job/160183435958) |

The pull requests link to upstream reviews. The test links include independent runs on patched copies of each project and upstream checks where indicated.

[Reproduce the cases](https://github.com/Drfrostys/Drfrostys/tree/main/subtitle-cases) · [Check the builds](https://github.com/Drfrostys/Drfrostys/actions/workflows/subtitle-cases.yml)

## [Open Study Tools](https://github.com/Hadakanaakhoya/open-study-tools)

Turn a caption into a flashcard and fit a lesson into your weekly schedule. Includes a downloadable offline workspace, a command-line tool and an optional Chromium extension for enabled lesson downloads.

[Download the kit](https://github.com/Hadakanaakhoya/open-study-tools/raw/refs/heads/main/releases/open-study-tools-1.0.0.zip) · [Guide en français](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/fr.md) · [دليل الاستخدام](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/ar.md)

## Share a real use case

[Report a PixelCover issue](https://github.com/Drfrostys/pixelcover/issues) or [share feedback on the other tools](https://github.com/Drfrostys/Drfrostys/issues). Include the steps you tried and what you expected to see. Use invented examples and keep private screenshots, credentials and course materials out of public reports.
