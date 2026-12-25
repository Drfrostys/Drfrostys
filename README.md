# Drfrostys

I make tools for studying across languages. My current focus is on Arabic, English and French subtitles, especially the small timing and text problems that make a lesson hard to follow.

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

| Project | Work |
| --- | --- |
| [KalkuNet #36](https://github.com/pingtux/kalkunet-core/pull/36) | Proposed a TypeScript parser, a time shift function and reading speed checks for SRT and WebVTT. |
| [subtitle.js #103](https://github.com/gsantiago/subtitle.js/issues/103) | [Patch and tests](https://github.com/Drfrostys/Drfrostys/blob/main/subtitle-cases/subtitle.js.patch) for elapsed hours beyond 24. |
| [node-webvtt #183](https://github.com/osk/node-webvtt/issues/183) | [Patch and tests](https://github.com/Drfrostys/Drfrostys/blob/main/subtitle-cases/node-webvtt.patch) for numeric and null cue identifiers. |

[Reproduce the cases](https://github.com/Drfrostys/Drfrostys/tree/main/subtitle-cases) · [Check the builds](https://github.com/Drfrostys/Drfrostys/actions/workflows/subtitle-cases.yml)

## [Open Study Tools](https://github.com/Hadakanaakhoya/open-study-tools)

Turn a caption into a flashcard and fit a lesson into your weekly schedule. Includes a downloadable offline workspace, a command-line tool and an optional Chromium extension for enabled lesson downloads.

[Download the kit](https://github.com/Hadakanaakhoya/open-study-tools/raw/refs/heads/main/releases/open-study-tools-1.0.0.zip) · [Guide en français](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/fr.md) · [دليل الاستخدام](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/ar.md)

## Share a real use case

If you use the checker in a course, translation workflow or open-source project, [share what worked or where it failed](https://github.com/Drfrostys/Drfrostys/issues). Small, invented examples are easiest to reproduce. Keep course materials, credentials and private links out of public reports.
