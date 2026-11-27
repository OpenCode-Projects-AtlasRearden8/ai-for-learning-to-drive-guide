import { before, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSite, slugify } from "../scripts/build.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "docs");
const siteDir = path.join(root, "site");
const printablesDir = path.join(siteDir, "printables");

function read(file) {
  return fs.readFileSync(file, "utf8");
}

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function countWords(text) {
  const withoutFences = text.replace(/```[\s\S]*?```/g, " ");
  return withoutFences.split(/\s+/).filter(Boolean).length;
}

function markdownHeadingIds(markdown) {
  return new Set(
    markdown
      .split("\n")
      .filter((line) => /^#{1,4}\s+/.test(line))
      .map((line) => slugify(line.replace(/^#{1,4}\s+/, "")))
  );
}

function htmlIds(html) {
  return new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
}

function localLinksFromMarkdown(file) {
  const markdown = read(file);
  const links = [];
  for (const match of markdown.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const href = match[1].trim();
    if (/^(https?:|mailto:|tel:)/i.test(href)) {
      continue;
    }
    links.push(href);
  }
  return links;
}

function checkMarkdownAnchor(file, href, markdownByFile) {
  const [targetPath, anchor] = href.split("#");
  const target = targetPath ? path.resolve(path.dirname(file), targetPath) : file;
  assert.ok(fs.existsSync(target), `Missing link target in ${path.relative(root, file)}: ${href}`);
  if (!anchor) {
    return;
  }
  const markdown = markdownByFile.get(target);
  assert.ok(markdown, `Cannot check anchor in non-Markdown target: ${href}`);
  assert.ok(
    markdownHeadingIds(markdown).has(anchor),
    `Missing Markdown anchor in ${path.relative(root, file)}: ${href}`
  );
}

function checkHtmlAnchor(file, href, htmlByFile) {
  const [targetPath, anchor] = href.split("#");
  const target = targetPath ? path.resolve(path.dirname(file), targetPath) : file;
  assert.ok(fs.existsSync(target), `Missing link target in ${path.relative(root, file)}: ${href}`);
  if (!anchor) {
    return;
  }
  const html = htmlByFile.get(target);
  assert.ok(html, `Cannot check anchor in non-HTML target: ${href}`);
  assert.ok(htmlIds(html).has(anchor), `Missing HTML anchor in ${path.relative(root, file)}: ${href}`);
}

before(() => {
  buildSite();
});

test("required project files exist", () => {
  const required = [
    "README.md",
    "LICENSE",
    "STATUS.md",
    "package.json",
    "idea.md",
    "docs/01-permit-study-plan.md",
    "docs/02-behind-the-wheel-practice.md",
    "docs/03-mock-test-and-test-day.md",
    "docs/04-insurance-and-dmv-verification.md",
    "site/index.html",
    "site/assets/styles.css",
    "site/printables/practice-log.html",
    "site/printables/test-day-checklist.html",
    "scripts/build.mjs"
  ];
  for (const relative of required) {
    assert.ok(fs.existsSync(path.join(root, relative)), `Missing required file: ${relative}`);
  }
});

test("four substantial chapters each exceed 3,000 words", () => {
  const docs = fs.readdirSync(docsDir).filter((name) => name.endsWith(".md"));
  assert.ok(docs.length >= 4, `Expected at least 4 chapters, found ${docs.length}`);
  let total = 0;
  for (const name of docs) {
    const words = countWords(read(path.join(docsDir, name)));
    total += words;
    assert.ok(words >= 3000, `${name} has only ${words} words`);
  }
  assert.ok(total >= 12000, `Combined chapters have only ${total} words`);
});

test("Markdown local links and anchors resolve", () => {
  const markdownByFile = new Map(
    fs
      .readdirSync(docsDir)
      .filter((name) => name.endsWith(".md"))
      .map((name) => {
        const file = path.join(docsDir, name);
        return [file, read(file)];
      })
  );

  for (const [file] of markdownByFile) {
    for (const href of localLinksFromMarkdown(file)) {
      checkMarkdownAnchor(file, href, markdownByFile);
    }
  }
});

test("generated site local links and anchors resolve", () => {
  const htmlFiles = walk(siteDir).filter((file) => file.endsWith(".html"));
  assert.ok(htmlFiles.length >= 7, `Expected at least 7 HTML pages, found ${htmlFiles.length}`);
  const htmlByFile = new Map(htmlFiles.map((file) => [file, read(file)]));

  for (const [file, html] of htmlByFile) {
    for (const match of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const href = match[1];
      if (
        href === "" ||
        href.startsWith("#") ||
        /^(https?:|mailto:|tel:|data:|javascript:)/i.test(href)
      ) {
        if (href.startsWith("#")) {
          assert.ok(htmlIds(html).has(href.slice(1)), `Missing same-page anchor in ${path.relative(root, file)}: ${href}`);
        }
        continue;
      }
      checkHtmlAnchor(file, href, htmlByFile);
    }
  }
});

test("static pages have a title, heading, and shared stylesheet", () => {
  for (const file of walk(siteDir).filter((name) => name.endsWith(".html"))) {
    const html = read(file);
    assert.match(html, /<title>[^<]+<\/title>/, `Missing title: ${path.relative(root, file)}`);
    assert.match(html, /<h1[^>]*>/, `Missing h1: ${path.relative(root, file)}`);
    assert.match(html, /assets\/styles\.css/, `Missing stylesheet: ${path.relative(root, file)}`);
  }
});

test("printable pages and print styles are present", () => {
  const practice = read(path.join(printablesDir, "practice-log.html"));
  const checklist = read(path.join(printablesDir, "test-day-checklist.html"));
  const css = read(path.join(siteDir, "assets", "styles.css"));
  assert.match(practice, /Supervised Driving Practice Log/);
  assert.match(practice, /Night-hours tracker/);
  assert.match(checklist, /Calm Test-Day Checklist/);
  assert.match(checklist, /60-second calm reset/);
  assert.match(css, /@media print/);
  assert.match(css, /page-break/);
});

test("README includes a Usage section with runnable commands and credit", () => {
  const readme = read(path.join(root, "README.md"));
  assert.match(readme, /^## Usage$/m);
  assert.match(readme, /```bash[\s\S]*npm test[\s\S]*npm run build[\s\S]*python3 -m http\.server 8080 --directory site[\s\S]*```/);
  assert.match(readme, /Asdale Dynamics, LLC/);
});

test("LICENSE is MIT with the required copyright line", () => {
  const license = read(path.join(root, "LICENSE"));
  assert.match(license, /^MIT License$/m);
  assert.match(license, /^Copyright \(c\) 2026 Asdale Dynamics, LLC$/m);
});

test("STATUS.md documents build, run, verification, and gaps", () => {
  const status = read(path.join(root, "STATUS.md"));
  assert.match(status, /^## What was built$/m);
  assert.match(status, /^## How to run$/m);
  assert.match(status, /^## Verification results$/m);
  assert.match(status, /^## Known gaps$/m);
  assert.match(status, /npm test/);
});

test("package scripts are dependency-free and offline", () => {
  const pkg = JSON.parse(read(path.join(root, "package.json")));
  assert.equal(pkg.scripts.build, "node scripts/build.mjs");
  assert.equal(pkg.scripts.test, "node scripts/build.mjs && node --test");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test("no unfinished markers or placeholder content", () => {
  const textFiles = [
    ...walk(docsDir).filter((file) => file.endsWith(".md")),
    ...walk(siteDir).filter((file) => /\.(html|css)$/.test(file)),
    path.join(root, "README.md"),
    path.join(root, "STATUS.md"),
    path.join(root, "idea.md")
  ];
  for (const file of textFiles) {
    const text = read(file);
    assert.doesNotMatch(
      text,
      /\b(TODO|FIXME|TBD|XXX|lorem ipsum|placeholder)\b/i,
      `Unfinished marker in ${path.relative(root, file)}`
    );
  }
});

test("no secrets, credentials, or obvious personal data", () => {
  const textFiles = walk(root).filter((file) => !file.includes(`${path.sep}.git${path.sep}`));
  for (const file of textFiles) {
    const text = read(file);
    assert.doesNotMatch(text, /sk-[A-Za-z0-9]{12,}/, `Possible API key in ${path.relative(root, file)}`);
    assert.doesNotMatch(text, /ghp_[A-Za-z0-9]{12,}/, `Possible GitHub token in ${path.relative(root, file)}`);
    assert.doesNotMatch(text, /AIza[0-9A-Za-z_-]{20,}/, `Possible Google key in ${path.relative(root, file)}`);
    assert.doesNotMatch(text, /BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY/, `Private key in ${path.relative(root, file)}`);
    assert.doesNotMatch(text, /\b\d{3}-\d{2}-\d{4}\b/, `Possible SSN in ${path.relative(root, file)}`);
  }
});

test("no GitHub workflow files are present", () => {
  assert.equal(fs.existsSync(path.join(root, ".github", "workflows")), false);
});
