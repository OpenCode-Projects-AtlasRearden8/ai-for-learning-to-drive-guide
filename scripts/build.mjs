import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const docsDir = path.join(root, "docs");
const siteDir = path.join(root, "site");
const outDir = path.join(siteDir, "docs");

const docLabels = {
  "01-permit-study-plan": "Permit study plan",
  "02-behind-the-wheel-practice": "Behind-the-wheel practice",
  "03-mock-test-and-test-day": "Mock test and test day",
  "04-insurance-and-dmv-verification": "Insurance and DMV verification"
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function stripInline(value) {
  return String(value)
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/&amp;/g, "&")
    .trim();
}

export function slugify(value) {
  return stripInline(value)
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

function rewriteLink(href) {
  if (/^(https?:|mailto:|tel:)/i.test(href) || href.startsWith("#")) {
    return href;
  }

  return href
    .replace(/^\.\.\/site\/printables\//, "../printables/")
    .replace(/^\.\.\/site\/index\.html/, "../index.html")
    .replace(/^\.\.\/site\/docs\//, "../docs/")
    .replace(/\.md(#.*)?$/, ".html$1");
}

function renderInline(text) {
  const tokens = [];
  const stash = (html) => {
    const key = `\u0000${tokens.length}\u0000`;
    tokens.push(html);
    return key;
  };

  let value = String(text);
  value = value.replace(/`([^`]+)`/g, (_, code) => {
    return stash(`<code>${escapeHtml(code)}</code>`);
  });

  value = value.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
    const url = rewriteLink(href.trim());
    return stash(`<a href="${escapeHtml(url)}">${escapeHtml(stripInline(label))}</a>`);
  });

  value = escapeHtml(value);
  value = value.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  value = value.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  value = value.replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);

  return value;
}

function splitRow(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line) {
  if (!line || !line.includes("|")) {
    return false;
  }
  const cells = splitRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isListStart(line) {
  return /^\s*(?:[-*]|\d+\.)\s+/.test(line);
}

function isBlockStart(lines, index) {
  const line = lines[index];
  if (line === undefined) {
    return false;
  }
  return (
    /^#{1,4}\s+/.test(line) ||
    /^```/.test(line) ||
    /^\s*---\s*$/.test(line) ||
    /^>\s?/.test(line) ||
    isListStart(line) ||
    (line.includes("|") && isTableSeparator(lines[index + 1] || ""))
  );
}

function renderMarkdown(markdown) {
  const lines = String(markdown).replace(/\r\n/g, "\n").split("\n");
  const html = [];
  const headings = [];
  const headingIds = new Map();
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const language = line.slice(3).trim();
      const codeLines = [];
      index += 1;
      while (index < lines.length && !/^```/.test(lines[index])) {
        codeLines.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      const languageClass = language ? ` class="language-${escapeHtml(language)}"` : "";
      html.push(`<pre><code${languageClass}>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const text = heading[2].trim();
      const baseId = slugify(text);
      const count = headingIds.get(baseId) || 0;
      headingIds.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
      headings.push({ level, text: stripInline(text), id });
      html.push(`<h${level} id="${escapeHtml(id)}">${renderInline(text)}</h${level}>`);
      index += 1;
      continue;
    }

    if (/^\s*---\s*$/.test(line)) {
      html.push("<hr>");
      index += 1;
      continue;
    }

    if (line.includes("|") && isTableSeparator(lines[index + 1] || "")) {
      const header = splitRow(line);
      const alignments = splitRow(lines[index + 1]).map((cell) => {
        if (/^:.*:$/.test(cell)) return "center";
        if (/^:/.test(cell)) return "left";
        if (/:$/.test(cell)) return "right";
        return "";
      });
      index += 2;
      const rows = [];
      while (
        index < lines.length &&
        lines[index].trim() !== "" &&
        lines[index].includes("|") &&
        !isTableSeparator(lines[index])
      ) {
        rows.push(splitRow(lines[index]));
        index += 1;
      }
      const headHtml = header
        .map((cell, cellIndex) => {
          const align = alignments[cellIndex] ? ` style="text-align:${alignments[cellIndex]}"` : "";
          return `<th${align}>${renderInline(cell)}</th>`;
        })
        .join("");
      const bodyHtml = rows
        .map((row) => {
          const cells = header
            .map((_, cellIndex) => {
              const align = alignments[cellIndex] ? ` style="text-align:${alignments[cellIndex]}"` : "";
              return `<td${align}>${renderInline(row[cellIndex] || "")}</td>`;
            })
            .join("");
          return `<tr>${cells}</tr>`;
        })
        .join("");
      html.push(`<div class="table-wrap"><table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table></div>`);
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoteLines = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      const quoteHtml = quoteLines
        .map((quoteLine) => `<p>${renderInline(quoteLine)}</p>`)
        .join("");
      html.push(`<blockquote>${quoteHtml}</blockquote>`);
      continue;
    }

    if (isListStart(line)) {
      const ordered = /^\s*\d+\.\s+/.test(line);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (index < lines.length && isListStart(lines[index])) {
        const item = lines[index].match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/);
        items.push(`<li>${renderInline(item[1])}</li>`);
        index += 1;
      }
      html.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() !== "" &&
      !isBlockStart(lines, index)
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    html.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  }

  return { html: html.join("\n"), headings };
}

function getDocMeta(markdown) {
  const lines = String(markdown).replace(/\r\n/g, "\n").split("\n");
  const titleIndex = lines.findIndex((line) => /^#\s+/.test(line));
  const title = titleIndex >= 0 ? stripInline(lines[titleIndex].replace(/^#\s+/, "")) : "Untitled chapter";

  let description = "";
  for (let index = titleIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "" || isBlockStart(lines, index)) {
      continue;
    }
    description = stripInline(line);
    break;
  }

  if (description.length > 155) {
    description = `${description.slice(0, 152).trimEnd()}...`;
  }

  return { title, description };
}

function readDocs() {
  return fs
    .readdirSync(docsDir)
    .filter((name) => name.endsWith(".md"))
    .sort()
    .map((filename) => {
      const slug = filename.replace(/\.md$/, "");
      const markdown = fs.readFileSync(path.join(docsDir, filename), "utf8");
      const meta = getDocMeta(markdown);
      return {
        slug,
        filename,
        label: docLabels[slug] || meta.title,
        markdown,
        ...meta
      };
    });
}

function navHtml(docs, currentSlug, prefix) {
  return docs
    .map((doc) => {
      const current = doc.slug === currentSlug ? ' aria-current="page"' : "";
      return `<li><a href="${prefix}${doc.slug}.html"${current}>${escapeHtml(doc.label)}</a></li>`;
    })
    .join("\n");
}

function docPage({ doc, docs, html, headings }) {
  const toc = headings
    .filter((heading) => heading.level === 2)
    .map((heading) => `<li><a href="#${escapeHtml(heading.id)}">${escapeHtml(heading.text)}</a></li>`)
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(doc.title)} | Drive Ready Guide</title>
  <meta name="description" content="${escapeHtml(doc.description)}">
  <link rel="stylesheet" href="../assets/styles.css">
</head>
<body class="doc-page">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="../index.html"><span class="brand-mark">DR</span><span>Drive Ready Guide</span></a>
      <nav class="site-nav" aria-label="Main navigation">
        <a href="../index.html">Home</a>
        <a href="../docs/01-permit-study-plan.html">Study plan</a>
        <a href="../docs/02-behind-the-wheel-practice.html">Practice</a>
        <a href="../docs/03-mock-test-and-test-day.html">Test day</a>
        <a href="../docs/04-insurance-and-dmv-verification.html">Insurance</a>
        <a class="nav-cta" href="../printables/practice-log.html">Printables</a>
      </nav>
    </div>
  </header>

  <div class="doc-shell">
    <aside class="doc-sidebar">
      <p class="sidebar-label">Manual chapters</p>
      <nav aria-label="Chapter navigation">
        <ul>
          ${navHtml(docs, doc.slug, "./")}
        </ul>
      </nav>
      ${toc ? `<div class="toc"><p class="sidebar-label">On this page</p><ul>${toc}</ul></div>` : ""}
    </aside>

    <main id="main" class="doc-main prose">
      <p class="doc-kicker">Beginner manual</p>
      ${html}
      <div class="doc-end no-print">
        <strong>Keep the official source close.</strong> Rules, forms, and fees change. Verify your state's current requirements with your BMV or DMV before you act.
        <a href="../printables/practice-log.html">Open the printable practice log</a> or
        <a href="../printables/test-day-checklist.html">print the test-day checklist</a>.
      </div>
    </main>
  </div>

  <footer class="site-footer">
    <div class="footer-inner">
      <p>Drive Ready Guide is a free, local-first beginner manual. It is education, not legal, insurance, or medical advice.</p>
      <p>Copyright (c) 2026 Asdale Dynamics, LLC. Licensed under the MIT License.</p>
    </div>
  </footer>
</body>
</html>
`;
}

export function buildSite() {
  const docs = readDocs();
  fs.mkdirSync(outDir, { recursive: true });

  for (const doc of docs) {
    const rendered = renderMarkdown(doc.markdown);
    const page = docPage({
      doc,
      docs,
      html: rendered.html,
      headings: rendered.headings
    });
    fs.writeFileSync(path.join(outDir, `${doc.slug}.html`), page, "utf8");
  }

  return docs.map((doc) => ({
    slug: doc.slug,
    title: doc.title,
    description: doc.description
  }));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const docs = buildSite();
  console.log(`Built ${docs.length} chapter pages in site/docs.`);
}
