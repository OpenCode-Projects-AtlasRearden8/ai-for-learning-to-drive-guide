# Drive Ready Guide

A free, local-first beginner manual for teen and adult learner drivers and the parent, guardian, or friend who supervises their practice. It combines a four-week permit study plan, behind-the-wheel coaching, a printable practice log, mock questions, insurance basics, and a repeatable way to verify rules with an official state DMV or BMV source.

No account, no tracking, no API keys, and no network connection are required to read, build, or test the guide.

## What is inside

- `docs/01-permit-study-plan.md` — a four-week active-recall plan, error log, readiness check, and five safe AI study prompts.
- `docs/02-behind-the-wheel-practice.md` — session structure, a 12-session skill progression, coaching scripts, night and highway practice, and accurate hour logging.
- `docs/03-mock-test-and-test-day.md` — 30 original mock questions with explanations, a scoring method, and a calm test-day checklist.
- `docs/04-insurance-and-dmv-verification.md` — plain-English coverage basics, teen-driver insurance questions, a five-step DMV verification workflow, and AI privacy rules.
- `site/` — a static HTML site generated from the Markdown chapters, plus printable practice and test-day pages.
- `test/` — offline Node tests for word counts, local links, required files, and safe content.

## Usage

Requirements: Node.js 20 or newer. Python 3 is only used for the optional local preview server.

Run these commands from this folder:

```bash
npm test
npm run build
python3 -m http.server 8080 --directory site
```

Then open <http://localhost:8080> in a browser. `npm start` runs the same preview server if you prefer npm. To use the printable pages, open the practice log or test-day checklist and use your browser's Print command. To stop the local server, press `Ctrl+C`.

`npm test` rebuilds the static pages and runs the checks offline. It uses Node's built-in test runner and has no package dependencies. `npm run build` regenerates `site/docs/` from the Markdown chapters without touching the hand-written home page or printables.

## What it covers

- **Permit study:** a four-week schedule, 25-minute study sessions, active recall, an error log, and a readiness check.
- **AI study plans:** five prompts for planning, quizzing, explaining misses, reviewing, and scenario drills, with explicit verify-with-the-DMV rules.
- **Behind the wheel:** a 12-session progression, pre-drive checklist, coaching scripts, night and highway practice, and honest hour logging.
- **Mock questions:** 30 original questions with answer explanations, scoring guidance, and a review method that targets weak topics.
- **Insurance basics:** liability, collision, comprehensive, deductibles, limits, teen-driver questions, claims, and privacy.
- **Rule verification:** a five-step workflow and official source starters for Indiana, California, Texas, Florida, New York, and other states.
- **Printables:** a supervised driving log and a calm test-day checklist designed for black-and-white printing.

## Printables

- [Supervised driving practice log](site/printables/practice-log.html)
- [Calm test-day checklist](site/printables/test-day-checklist.html)

## Project layout

```text
docs/               Markdown chapters (source of truth)
site/               Static HTML site and printable pages
scripts/build.mjs   Dependency-free Markdown-to-site builder
test/               Offline Node tests
idea.md             Product rationale and build decision
STATUS.md           Build, verification, and known-gap notes
```

## Who it is for

Teen learners preparing for a permit, adult learners starting later, and the practice partner who wants to coach calmly instead of guessing. The guide is education, not legal, insurance, or medical advice. Always verify current rules, forms, fees, and documents with your state's official agency.

## Privacy and safety

The guide does not collect data, use analytics, or call an AI service. The AI prompts are templates for a tool you choose. Never paste a permit number, Social Security number, address, insurance policy number, VIN, or appointment details into an AI chat. For rules, use the official state manual; for insurance, use a licensed professional or your state insurance department.

## Verification

The automated tests check that:

- all four Markdown chapters exist and each is at least 3,000 words;
- every local link in the Markdown source and the generated HTML resolves to a real file or anchor;
- the static site builds from the Markdown sources;
- the printable pages exist and include print styling;
- the README has a Usage section with runnable commands;
- the LICENSE has the required copyright line; and
- no unfinished-content markers or empty sections are present.

## License

MIT License. Copyright (c) 2026 Asdale Dynamics, LLC.

Built and maintained by [Asdale Dynamics, LLC](https://dylanasdale.github.io/). The guide is designed to be useful on its own, but it does not replace your state's official manual, a licensed driving instructor, an insurance professional, or emergency services.
