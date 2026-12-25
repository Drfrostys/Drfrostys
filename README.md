# Hi, I’m Drfrostys

I build small tools for studying in more than one language. I’m especially interested in the places where Arabic, French and English share a screen, from a mixed-direction subtitle to a flashcard that still makes sense when it’s exported.

## [Caption Checklist](./caption-checklist)

Review two subtitle tracks side by side, spot missing cues and timing drift, and export a report without the lesson text. It runs offline and has a JavaScript API and CLI for automated checks.

[Download the ZIP](https://github.com/Drfrostys/Drfrostys/archive/refs/heads/main.zip) · [How to run it](./caption-checklist/README.md) · [Test results](https://github.com/Drfrostys/Drfrostys/actions/workflows/captions.yml)

After extraction, open `caption-checklist/index.html`. Try the built-in English and Arabic example, then choose **Alignment** to find the missing translation.

## Open Study Tools

[Explore the project](https://github.com/Hadakanaakhoya/open-study-tools) · [Download the offline kit](https://github.com/Hadakanaakhoya/open-study-tools/raw/refs/heads/main/releases/open-study-tools-1.0.0.zip) · [العربية](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/ar.md) · [Français](https://github.com/Hadakanaakhoya/open-study-tools/blob/main/docs/fr.md)

A browser workspace for turning SRT and WebVTT captions into notes and flashcards, then fitting the lessons into a calendar. It includes a Node.js CLI for batch work. You can run the HTML edition offline.

**Try it in Arabic.** Open the example transcript and use **+ Card** on the line below. Hide the final word, then reveal it in the Flashcards tab.

<p dir="rtl" lang="ar">للإلكترون شحنة سالبة.</p>

## [Subtitle regression cases](./subtitle-cases)

Two reproducible bugs and proposed patches for open-source JavaScript subtitle libraries. One covers elapsed times after 24 hours. The other checks how numeric and missing WebVTT identifiers are saved. The [automated comparisons](https://github.com/Drfrostys/Drfrostys/actions/workflows/subtitle-cases.yml) run against pinned upstream revisions.

## What I’m working on

- Keeping subtitle timing accurate across long recordings and format conversions.
- Making text exports work well when a line contains both Arabic and Latin scripts.
- Writing regression tests with small, original examples that anyone can run.

If you’ve found a file that behaves differently across players, [share a minimal example](https://github.com/Hadakanaakhoya/open-study-tools/issues) with made-up text, the player name, and what you expected to see. Please leave out private course files and signed links.
