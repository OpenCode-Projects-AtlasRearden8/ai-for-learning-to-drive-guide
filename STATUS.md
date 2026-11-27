# STATUS

## What was built

A complete beginner manual and static website for teen and adult learner drivers and their practice partners.

- **Four Markdown chapters** in `docs/`:
  - `01-permit-study-plan.md` — 4,312 words: four-week study plan, active recall, error log, readiness check, and five AI study prompts with verification rules.
  - `02-behind-the-wheel-practice.md` — 3,754 words: coaching roles, session structure, 12-session progression, night and highway practice, log instructions, and a skills checklist.
  - `03-mock-test-and-test-day.md` — 3,903 words: 30 original mock questions with explanations, scoring and review method, calm test-day checklist, and anxiety reset.
  - `04-insurance-and-dmv-verification.md` — 3,175 words: coverage basics, teen-driver insurance questions, claims and privacy, five-step DMV verification workflow, and official source starters.
- **Static HTML site** in `site/`:
  - a hand-written home page with a start-here path and chapter cards;
  - four generated chapter pages in `site/docs/`;
  - a printable supervised driving log in `site/printables/practice-log.html`;
  - a printable calm test-day checklist in `site/printables/test-day-checklist.html`;
  - responsive shared styling and dedicated print CSS in `site/assets/styles.css`.
- **Dependency-free build** in `scripts/build.mjs` that converts the Markdown chapters into site pages, adds navigation, a table of contents, and rewrites local links.
- **Offline automated tests** in `test/site.test.mjs` using Node's built-in test runner.
- **README, MIT LICENSE, package scripts, and product rationale** (`idea.md`).
- No accounts, analytics, API keys, remote services, or personal data.

## How to run

From this folder:

```bash
npm test
npm run build
python3 -m http.server 8080 --directory site
```

Open <http://localhost:8080>. `npm start` runs the same preview server. To print, open either printable page and use the browser's Print command.

## Verification results

- `npm test` passes all 13 tests offline.
- Build output: 4 chapter pages generated successfully.
- Word count: 15,144 words across the four chapters; each chapter is above 3,000 words.
- Local links and anchors resolve in both the Markdown sources and the generated HTML.
- Printable pages contain print-specific styling and no orphaned print footer after the latest layout pass.
- Headless Chrome rendered the practice log and test-day checklist to PDF successfully.
- Required official external links used for the Indiana, California, Texas, Florida, New York, NAIC, IIHS, and USA.gov sources returned successful responses during manual checks.
- LICENSE contains exactly `Copyright (c) 2026 Asdale Dynamics, LLC`.
- README credits Asdale Dynamics, LLC and includes a Usage section with copy-paste commands.
- No `.github/workflows` files, secrets, API keys, or obvious personal data were added.

## Known gaps

- The guide is general education, not legal, insurance, or medical advice. State rules, fees, documents, and forms can change; users must verify with the current official BMV or DMV page.
- Mock questions are original practice questions, not official test questions. Passing a mock set does not guarantee a passing score.
- The printable log is a planning aid. Where a state requires an official form, the official form must be used for submission.
- The site build uses a small purpose-built Markdown renderer. It covers the syntax used in these chapters, not every Markdown feature.
- External official links were checked manually, but automated tests remain offline by design and do not re-check the network.
- There is no automated visual regression test, full accessibility audit, or screen-reader test suite. The HTML uses semantic headings, landmarks, skip links, and high-contrast colors.
- Content is English-only and US-focused. Insurance explanations are conceptual and do not compare specific policies or companies.
