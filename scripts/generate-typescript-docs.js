#!/usr/bin/env node

/**
 * Script: generate-typescript-docs.js
 *
 * Generates TypeScript API documentation from the typescript repo's build output.
 *
 * This script reads the pre-built meta/ JSON files (api.json, examples.json,
 * licenses.json) from each category in typescript/build/ and generates
 * Docusaurus-compatible markdown files.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createSortByStringFn } from 'helpers4/array';
import { escape } from 'helpers4/markdown';
import { capitalize, leadingSentence, slugify, truncate } from 'helpers4/string';
import { compare } from 'helpers4/version';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

const VERSIONS_MANIFEST_PATH = path.join(rootDir, 'src', 'data', 'versions.json');
// Content entries copied into a frozen vN/ slot when archiving a stable release.
// Deliberately a whitelist (not "everything except next/vN") so a future addition to
// the generated tree can't accidentally get swept into an archive by default. Declared here,
// at the top, rather than near the functions that use them — archiveStableIfMajorBump() is
// called near the top of the script's top-level execution (see below), and referencing a
// `const` before its declaration line actually executes throws (temporal dead zone), even
// though the *function* itself is hoisted. Learned this the hard way: it silently broke every
// major-version release archiving from the moment this file was written until now.
/** Sidebar label of a category's overview page: the mark tells it apart from the function pages. */
const OVERVIEW_LABEL = '≡ Overview';

const ARCHIVABLE_ENTRIES = ['categories', 'comparisons', 'legal', 'presets', 'reference', 'getting-started.md', 'index.md'];

// DOCS_TARGET selects which content/docs/<slug> tree to (re)generate — one slot per
// concurrently documented version line (e.g. "typescript" for the current stable line,
// "typescript/next" for the next major line, under the same topic — see
// src/data/versions.json and src/components/VersionSelect.astro). SOURCE_BRANCH
// controls which typescript repo branch "View source on GitHub" links point to.
const DOCS_TARGET = process.env.DOCS_TARGET || 'typescript';
const SOURCE_BRANCH = process.env.SOURCE_BRANCH || 'main';
const typescriptRepoPath = process.env.TYPESCRIPT_REPO_PATH || path.join(rootDir, '..', 'typescript');
const buildPath = path.join(typescriptRepoPath, 'build');
const docsOutputPath = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'categories');

console.log(`📚 Generating TypeScript API documentation → ${DOCS_TARGET}/ (source: ${SOURCE_BRANCH})...\n`);

if (!fs.existsSync(typescriptRepoPath)) {
  console.error('❌ TypeScript repo not found at:', typescriptRepoPath);
  process.exit(1);
}

if (!fs.existsSync(buildPath)) {
  console.error('❌ Build directory not found. Run the typescript build first.');
  process.exit(1);
}

// Read bundle metadata (contains mutationDashboardUrl and runtimes for the current release).
// Read before the wipe below — archiveStableIfMajorBump() needs LIBRARY_VERSION to decide
// whether the outgoing docs/<product>/ content needs to be archived first.
const buildMeta = readJson(path.join(buildPath, 'all', 'meta', 'build.json')) ?? {};
const FALLBACK_MUTATION_DASHBOARD_URL =
  `https://dashboard.stryker-mutator.io/reports/github.com/helpers4/typescript/${SOURCE_BRANCH}`;
const MUTATION_DASHBOARD_URL =
  buildMeta.mutationDashboardUrl ?? FALLBACK_MUTATION_DASHBOARD_URL;
const RUNTIMES = buildMeta.runtimes ?? { node: '>=24.0.0', deno: 'compatible', bun: 'compatible' };
const LIBRARY_VERSION = buildMeta.version
  ?? readJson(path.join(typescriptRepoPath, 'package.json'))?.version
  ?? '0.0.0-snapshot';

// If DOCS_TARGET is the stable root slot (e.g. "typescript", not "typescript/next") and this
// run bumps the major version, freeze the outgoing content under its own vN/ slot before it
// gets overwritten in place — see src/data/versions.json and src/components/VersionSelect.astro.
archiveStableIfMajorBump(DOCS_TARGET, LIBRARY_VERSION);

// Clean and recreate output
if (fs.existsSync(docsOutputPath)) {
  fs.rmSync(docsOutputPath, { recursive: true });
}
fs.mkdirSync(docsOutputPath, { recursive: true });

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return null;
  }
}

// For plain-text table cells (prose: descriptions, param docs) — full Markdown escaping
// so stray `_`/`*`/etc. in a sentence don't get misinterpreted as formatting. Inline code
// spans from the JSDoc are kept as code spans (escaped like a code cell): escaping their
// backticks would show them literally and, worse, let GFM autolink a URL that sits inside one
// (`http://x` became a link to `http://x%5C%60%5C`, which the link check reports as broken).
function escapeMarkdownProse(str) {
  return (str || '')
    .split(/(`[^`\n]+`)/)
    .map((part, i) => (i % 2 ? `\`${escapeMarkdownCodeCell(part.slice(1, -1))}\`` : escape(part, { cell: true })))
    .join('');
}

// For table cells wrapped in `backticks` (code spans: function/type names) — CommonMark
// code spans are verbatim, so backslash-escapes inside them render as literal backslashes.
// Still escape backslashes first: table cell-splitting recognizes `\|` as an escaped pipe
// regardless of code-span context, so a raw `\` already in the input sitting next to a pipe
// we then escape would leave an ambiguous `\\|` — read as an escaped backslash followed by an
// unescaped, cell-breaking pipe. Doubling pre-existing backslashes up front avoids that; pipes
// and newlines (breaks the row) still need neutralizing after.
function escapeMarkdownCodeCell(str) {
  return (str || '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

// For a value going inside a double-quoted YAML frontmatter string (e.g. `description: "..."`).
function escapeYamlDoubleQuoted(str) {
  return (str || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

// First sentence of a description, capped at 120 characters — keeps the category index compact.
function firstSentence(str) {
  return truncate(leadingSentence(str), 120);
}

/**
 * Formats helper @since values for human-readable docs.
 * - semver => v<semver>
 * - next   => next
 * - unknown/empty => null (hidden)
 */
function formatSinceLabel(since) {
  if (!since || since === 'unknown') return null;
  if (since === 'next') return 'next';
  return `v${since}`;
}

/**
 * Formats a native alternative entry for a Markdown table row.
 * name   — "flatten / flat" style name from native-alternatives.json
 * native — "Array.prototype.flat(depth?)" native API
 * since  — "ES2019"
 */
function nativeRow(name, native, since, forLink) {
  const tag = `Use native: \`${native}\`${since ? ` *(${since})*` : ''}`;
  if (forLink) {
    // all-functions page: include category link column
    return { name, tag };
  }
  return `| \`${escapeMarkdownCodeCell(name)}\` | ${tag} |`;
}

try {
  // Discover categories from build/ (skip "all" bundle)
  const categories = fs.readdirSync(buildPath).filter(f =>
    f !== 'all' && fs.statSync(path.join(buildPath, f)).isDirectory()
    && fs.existsSync(path.join(buildPath, f, 'meta', 'api.json'))
  ).sort();

  console.log(`📁 Found ${categories.length} categories:\n`);

  // Build a map of function names that appear in more than one category.
  // Used to add a "name conflict" callout on individual function pages.
  // Map: functionName → string[] (sorted list of category names)
  const nameConflicts = (() => {
    const nameToCategories = {};
    for (const cat of categories) {
      const api = readJson(path.join(buildPath, cat, 'meta', 'api.json'));
      if (!api?.functions) continue;
      for (const fn of api.functions) {
        if (!nameToCategories[fn.name]) nameToCategories[fn.name] = [];
        nameToCategories[fn.name].push(cat);
      }
    }
    return Object.fromEntries(
      Object.entries(nameToCategories).filter(([, cats]) => cats.length > 1)
    );
  })();

  let totalFunctions = 0;
  let processedCategoryCount = 0;

  for (const [index, category] of categories.entries()) {
    const categoryDir = path.join(docsOutputPath, category);
    fs.mkdirSync(categoryDir, { recursive: true });

    const api = readJson(path.join(buildPath, category, 'meta', 'api.json'));
    const examples = readJson(path.join(buildPath, category, 'meta', 'examples.json'));
    const licenses = readJson(path.join(buildPath, category, 'meta', 'licenses.json'));
    const natives = readJson(path.join(buildPath, category, 'meta', 'native-alternatives.json'));

    if (!api) {
      console.warn(`  ⚠ No api.json for ${category}, skipping`);
      continue;
    }

    const functions = (api.functions || []).filter(
      fn => fn.kind === 'function' || fn.kind === 'variable' || fn.kind === 'type' || fn.kind === 'interface'
    );
    totalFunctions += functions.length;
    processedCategoryCount += 1;

    // Build examples lookup: { functionName: examples[] }
    const examplesMap = {};
    if (examples?.functions) {
      for (const fn of examples.functions) {
        examplesMap[fn.name] = fn.examples || [];
      }
    }

    // --- _category_.json ---
    const categoryMeta = {
      label: capitalize(category),
      position: index + 1,
      collapsible: true,
      collapsed: true,
      // Use the generated Markdown index page (table view) as category landing page.
      // This avoids a second generated-index card page that diverges from the table content.
      link: { type: 'doc', id: `categories/${category}/index` },
    };
    fs.writeFileSync(
      path.join(categoryDir, '_category_.json'),
      JSON.stringify(categoryMeta, null, 2) + '\n'
    );

    // --- index.md (category overview) ---
    const depsList = licenses?.dependencies?.length
      ? '\n## Dependencies\n\n| Package | License |\n|---------|:-------:|\n' +
      licenses.dependencies.map(d => `| [${d.name}](${d.homepage || d.repository || '#'}) | ${d.license} |`).join('\n') + '\n'
      : '';

    // Merge implemented helpers and native alternatives, sorted alphabetically by name
    const NATIVE_BADGE = '<span class="badge badge--secondary">native JS</span>';
    const allEntries = [
      ...functions.map(fn => ({
        sortKey: fn.name.toLowerCase(),
        row: `| [\`${fn.name}\`](./${fn.name.toLowerCase()}/) | ${escapeMarkdownProse(firstSentence(fn.description))} |`,
      })),
      ...(natives?.functions || []).map(n => ({
        sortKey: n.name.toLowerCase(),
        row: `| \`${escapeMarkdownCodeCell(n.name)}\` | ${NATIVE_BADGE} \`${escapeMarkdownCodeCell(n.native)}\`${n.since ? ` *(${n.since})*` : ''} |`,
      })),
    ].sort(createSortByStringFn('sortKey'));

    const allFunctionRows = allEntries.map(e => e.row).join('\n');

    const indexMd = `---
title: "${capitalize(category)} Helpers"
sidebar:
  label: "${OVERVIEW_LABEL}"
  order: 0
---

Utility functions for working with ${category} operations.

## Functions

| Function | Description |
|----------|-------------|
${allFunctionRows}
${depsList}
`;
    fs.writeFileSync(path.join(categoryDir, 'index.md'), indexMd);

    // --- individual function docs ---
    for (const fn of functions) {
      const fnExamples = examplesMap[fn.name] || fn.examples || [];
      const sig = fn.signatures?.[0];
      const pageDescription = escapeYamlDoubleQuoted(firstSentence(fn.description));

      let content = `---
title: "${fn.name}"
sidebar:
  label: "${fn.name}"${pageDescription ? `\ndescription: "${pageDescription}"` : ''}
version: "${LIBRARY_VERSION}"
---

${fn.description || ''}
`;

      const sinceLabel = formatSinceLabel(fn.since);
      if (sinceLabel) {
        content += `\n> Available since ${sinceLabel}\n`;
      }

      const isType = fn.kind === 'type' || fn.kind === 'interface';

      content += `
## Import

\`\`\`ts
import ${isType ? 'type ' : ''}{ ${fn.name} } from '@helpers4/${category}';
// or, from the all-in-one package (same code, one install):
import ${isType ? 'type ' : ''}{ ${fn.name} } from 'helpers4/${category}';
\`\`\`
`;

      if (isType && fn.typeDefinition) {
        content += `
## Type Definition

\`\`\`ts
${fn.typeDefinition}
\`\`\`
`;
      } else if (sig) {
        content += `
## Signature


\`\`\`ts
${sig.signature}
\`\`\`
`;

        if (sig.params?.length) {
          content += `
## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
${sig.params.map(p => `| \`${p.name}\` | \`${escapeMarkdownCodeCell(p.type)}\` | ${escapeMarkdownProse(p.description)}${p.optional ? ' *(optional)*' : ''} |`).join('\n')}
`;
        }

        if (sig.returns) {
          content += `
## Returns

\`${sig.returns.type}\` — ${sig.returns.description || ''}
`;
        }
      }

      if (fnExamples.length) {
        content += `
## Examples
`;
        for (const ex of fnExamples) {
          const exCode = (ex.code || '').replace(/^```\w*\n?/, '').replace(/\n?```$/, '').trim();
          content += `
### ${ex.title}

${ex.description || ''}

\`\`\`ts
${exCode}
\`\`\`
`;
        }
      }

      if (fn.relatedTypes?.length) {
        content += `
## Related Types
`;
        for (const rt of fn.relatedTypes) {
          content += `
### \`${rt.name}\`

${rt.description || ''}

\`\`\`ts
${rt.typeDefinition}
\`\`\`
`;
        }
      }

      // Name conflict callout — placed just before Source for discoverability
      const conflictCategories = nameConflicts[fn.name];
      if (conflictCategories) {
        const otherCategories = conflictCategories.filter(c => c !== category);
        const othersFormatted = otherCategories
          .map(c => `[\`@helpers4/${c}\`](../${c}/${fn.name.toLowerCase()}/)`)
          .join(', ');
        content += `
:::caution[Name conflict]
A helper named \`${fn.name}\` also exists in ${othersFormatted}. If you need both in the same file, rename at import with \`as\`:

\`\`\`ts
import { ${fn.name} as ${fn.name}4${category} } from '@helpers4/${category}';
${otherCategories.map(c => `import { ${fn.name} as ${fn.name}4${c} } from '@helpers4/${c}';`).join('\n')}
\`\`\`

See [Name Conflicts](../../reference/naming-conflicts/) for the full resolution guide.
:::
`;
      }

      content += `
## Source

[View source on GitHub](https://github.com/helpers4/typescript/blob/${SOURCE_BRANCH}/helpers/${category}/${fn.sourceFile || fn.name + '.ts'})
`;

      fs.writeFileSync(path.join(categoryDir, `${fn.name}.md`), content);
    }

    console.log(`  ✓ ${category} (${functions.length} functions)`);
  }

  // --- legal docs from licenses ---
  generateLegalDocs(categories);

  // --- all-functions reference page ---
  generateAllFunctionsPage(categories);

  // --- changelog page (helpers grouped by @since version) ---
  generateChangelogPage(categories);

  // --- naming conflicts reference page (generated from nameConflicts map) ---
  generateNamingConflictsPage(nameConflicts);

  // --- presets pages (@helpers4/presets README, one page per tool) ---
  generatePresetsDocs();

  // --- contributing page (synced from typescript repo) ---
  syncContributingPage();

  // --- patch version sentinel in manually-written pages ---
  syncVersion();

  // --- patch mutation dashboard URL in manually-written pages ---
  syncMutationDashboardUrl();

  // --- fix broken internal links (remove .md extension) ---
  fixBrokenLinks();

  // --- patch runtime compatibility in getting-started ---
  syncRuntimeCompatibility();

  // --- patch helper count in intro and comparison pages ---
  // Use processedCategoryCount (not categories.length) so the patched docs
  // reflect what was actually generated when an api.json is missing.
  syncHelperCount(totalFunctions, processedCategoryCount);

  // --- patch the same counts into the hand-authored root public/llms.txt ---
  syncRootLlmsTxtCounts(DOCS_TARGET, totalFunctions, processedCategoryCount);

  // --- publish the full llms.txt reference for this version slot ---
  copyLlmsFullText();

  // --- record this run's version in the per-product version manifest ---
  syncVersionsManifest(DOCS_TARGET, LIBRARY_VERSION);

  console.log(`\n✅ Generated documentation for ${categories.length} categories (${totalFunctions} functions)`);
  console.log(`📁 Output: ${docsOutputPath}\n`);

} catch (error) {
  console.error('❌ Error generating documentation:', error.message);
  process.exit(1);
}

/**
 * Generate the presets/ pages from the @helpers4/presets README (build/presets/README.md).
 *
 * Presets are not a category: no functions, no api.json — the build/ discovery above skips
 * them. The README is split on its H2 headings: the intro and the "Versions" section make the
 * overview page, every other H2 (one per tool) becomes its own page, in README order. When the
 * build has no presets (a release before 3.1.10), the existing pages are left untouched.
 */
function generatePresetsDocs() {
  const readmePath = path.join(buildPath, 'presets', 'README.md');
  if (!fs.existsSync(readmePath)) {
    console.warn('  ⚠ build/presets/README.md not found, presets pages left as they are');
    return;
  }

  const presetsDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'presets');
  fs.rmSync(presetsDir, { recursive: true, force: true });
  fs.mkdirSync(presetsDir, { recursive: true });

  const readme = fs.readFileSync(readmePath, 'utf-8').replace(/^# .+\n+/m, '');
  const [intro, ...chunks] = readme.split(/^## /m);
  const sections = chunks.map((chunk) => {
    const newline = chunk.indexOf('\n');
    return { heading: chunk.slice(0, newline).trim(), body: chunk.slice(newline + 1).trim() };
  });
  const overviewSections = sections.filter((s) => s.heading === 'Versions');
  const toolSections = sections.filter((s) => s.heading !== 'Versions');
  const sourceLink = `[View source on GitHub](https://github.com/helpers4/typescript/tree/${SOURCE_BRANCH}/presets)`;

  for (const [index, section] of toolSections.entries()) {
    const content = `---
title: "${escapeYamlDoubleQuoted(section.heading)} preset"
sidebar:
  label: "${escapeYamlDoubleQuoted(section.heading)}"
  order: ${index + 1}
version: "${LIBRARY_VERSION}"
---

${section.body}

## Source

${sourceLink}
`;
    fs.writeFileSync(path.join(presetsDir, `${slugify(section.heading)}.md`), content);
  }

  const toolList = toolSections.map((s) => `- [${s.heading}](./${slugify(s.heading)}/)`).join('\n');
  const index = `---
title: "Presets"
description: "Shared tool configurations of the helpers4 projects: tsconfig, oxlint, oxfmt, Vitest, Stryker, cspell, EditorConfig and git-cliff."
sidebar:
  label: "${OVERVIEW_LABEL}"
  order: 0
---

:::note[Not a category]
\`@helpers4/presets\` holds no functions: it ships configuration files that your tools extend.
:::

${intro.trim()}

## Tools

${toolList}

${overviewSections.map((s) => `## ${s.heading}\n\n${s.body}`).join('\n\n')}

## Source

${sourceLink}
`;
  fs.writeFileSync(path.join(presetsDir, 'index.md'), index);
  console.log(`  ✓ presets (${toolSections.length} tools)`);
}

/**
 * Generate the open-source-libraries legal page from all categories' licenses.json
 */
function generateLegalDocs(categories) {
  const legalDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'legal');

  // Collect deps with their categories
  const depMap = new Map(); // name → { dep, categories: string[] }

  for (const category of categories) {
    const licenses = readJson(path.join(buildPath, category, 'meta', 'licenses.json'));
    if (licenses?.dependencies) {
      for (const dep of licenses.dependencies) {
        if (!depMap.has(dep.name)) {
          depMap.set(dep.name, { dep, categories: [category] });
        } else {
          depMap.get(dep.name).categories.push(category);
        }
      }
    }
  }

  if (depMap.size === 0) return;

  const rows = [...depMap.values()]
    .sort((a, b) => a.dep.name.localeCompare(b.dep.name))
    .map(({ dep, categories: cats }) =>
      `| ${cats.map(c => `\`${c}\``).join(', ')} | [${dep.name}](${dep.homepage || dep.repository || '#'}) | ${dep.license} |`
    )
    .join('\n');

  const content = `---
title: "Library Dependencies"
sidebar:
  label: "Library Dependencies"
  order: 2
---

# Library Dependencies

Third-party packages used by \`@helpers4/*\` TypeScript helpers at runtime:

| Used by | Package | License |
|---------|---------|:-------:|
${rows}
`;

  fs.writeFileSync(path.join(legalDir, 'open-source-libraries.md'), content);
  console.log('  ✓ legal/open-source-libraries (auto-generated)');
}

/**
 * Generate a single page listing all functions across all categories.
 * Lives in categories/ so it appears first in the Categories sidebar section.
 * Includes native alternatives (no link, "native JS" badge).
 */
function generateAllFunctionsPage(categories) {
  const catDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'categories');
  fs.mkdirSync(catDir, { recursive: true });

  const NATIVE_BADGE = '<span class="badge badge--secondary">native JS</span>';
  let rows = [];
  let nativeCount = 0;

  for (const category of categories) {
    const api = readJson(path.join(buildPath, category, 'meta', 'api.json'));
    if (!api?.functions) continue;

    for (const fn of (api.functions || []).filter(fn => fn.kind === 'function' || fn.kind === 'variable' || fn.kind === 'type' || fn.kind === 'interface')) {
      rows.push({
        sortKey: fn.name.toLowerCase(),
        row: `| [\`${fn.name}\`](../${category}/${fn.name.toLowerCase()}/) | [${category}](../${category}/) | ${escapeMarkdownProse(firstSentence(fn.description))} |`,
      });
    }

    const natives = readJson(path.join(buildPath, category, 'meta', 'native-alternatives.json'));
    for (const n of (natives?.functions || [])) {
      rows.push({
        sortKey: n.name.toLowerCase(),
        row: `| \`${escapeMarkdownCodeCell(n.name)}\` | [${category}](../${category}/) | ${NATIVE_BADGE} \`${escapeMarkdownCodeCell(n.native)}\`${n.since ? ` *(${n.since})*` : ''} |`,
      });
      nativeCount++;
    }
  }

  rows.sort(createSortByStringFn('sortKey'));

  const implementedCount = rows.length - nativeCount;

  // Delete old location if it exists
  const oldPath = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'reference', 'all-functions.md');
  if (fs.existsSync(oldPath)) fs.rmSync(oldPath);

  const content = `---
title: "All Functions"
description: "Complete list of all @helpers4 TypeScript utility functions and native alternatives, by category."
sidebar:
  label: "${OVERVIEW_LABEL}"
  order: 0
---

# All Functions

**${implementedCount}** implemented helpers + **${nativeCount}** covered by native JavaScript APIs, sorted alphabetically.

| Function | Category | Description |
|----------|----------|-------------|
${rows.map(r => r.row).join('\n')}
`;

  fs.writeFileSync(path.join(catDir, 'all-functions.md'), content);
  console.log('  ✓ categories/all-functions (auto-generated)');
}

/**
 * Compare two semver strings, returning a negative value if a < b (i.e. a is older).
 * Newest version first (descending). Stable > pre-release of same base.
 * Special values:
 * - next: always first (new unreleased/pre-release helpers)
 * - unknown: always last
 */
function compareSemverDesc(a, b) {
  if (a === b) return 0;
  if (a === 'next' && b !== 'next') return -1;
  if (b === 'next' && a !== 'next') return 1;
  if (a === 'unknown') return 1;
  if (b === 'unknown') return -1;

  // Both are real semver strings at this point ('next'/'unknown' handled above) —
  // delegate to the library's own spec-compliant comparator (b vs a for descending order).
  return compare(b, a);
}

/**
 * Generate reference/naming-conflicts.md from the nameConflicts map.
 * nameConflicts: { [functionName]: string[] } — only names with 2+ categories.
 */
function generateNamingConflictsPage(nameConflicts) {
  const refDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'reference');
  fs.mkdirSync(refDir, { recursive: true });

  const sortedNames = Object.keys(nameConflicts).sort();

  // Table rows
  const tableRows = sortedNames.map(name => {
    const cats = nameConflicts[name].sort();
    const catLinks = cats.map(c => `[\`${c}\`](../categories/${c}/${name.toLowerCase()}/)`).join(', ');
    return `| \`${name}\` | ${catLinks} |`;
  }).join('\n');

  // Resolution examples
  let examples = '';
  for (const name of sortedNames) {
    const cats = nameConflicts[name].sort();
    const imports = cats.map(c => `import { ${name} as ${name}4${c} } from '@helpers4/${c}';`).join('\n');
    examples += `
### \`${name}\`

\`\`\`ts
${imports}
\`\`\`
`;
  }

  const content = `---
title: "Name Conflicts Between Categories"
description: "Some helpers share the same name across multiple categories. This page explains how to resolve import conflicts."
sidebar:
  label: "Name Conflicts"
  order: 4
---

# Name Conflicts Between Categories

helpers4 is split into independent npm packages — one per category. Each package can be installed and tree-shaken independently. A deliberate consequence of this design is that **the same function name can exist in multiple categories** when the operation makes sense for different data types.

This is not a bug. \`compact\` for arrays and \`compact\` for objects are genuinely different operations, and merging them into a single overloaded function would break tree-shaking and make the types less precise.

## Known Conflicts

*Auto-generated from the current build — always reflects the documented version.*

| Function | Categories |
|----------|------------|
${tableRows}

## Resolving Conflicts

When you need **two helpers with the same name** in the same file, rename one (or both) at the import site using the \`as\` keyword.

### Recommended naming convention

Suffix with \`4{category}\` — consistent with the helpers4 naming identity:

\`\`\`ts
import { compact as compact4array } from '@helpers4/array';
import { compact as compact4object } from '@helpers4/object';

const numbers = compact4array([0, 1, null, 2, undefined]);
// => [1, 2]

const user = compact4object({ id: 1, name: null, role: undefined });
// => { id: 1 }
\`\`\`

### All conflicts — resolution examples
${examples}
### Alternative: namespace import

If you use many helpers from both conflicting categories, a namespace import is more concise — but check that your bundler handles namespace tree-shaking (esbuild, Rollup, and Vite all do):

\`\`\`ts
import * as A from '@helpers4/array';
import * as O from '@helpers4/object';

A.compact([0, 1, null]);
O.compact({ a: 1, b: null });
\`\`\`

:::note
Prefer named \`as\` imports for maximum tree-shaking compatibility with all bundlers, including older Webpack 4 configurations.
:::

## What about a single unified package?

Two "install everything" options exist, and neither reintroduces the naming collision:

- **\`@helpers4/all\`** is a documentation-only bundle: it lists every category as a \`peerDependency\` but ships no code of its own, so there is no flat module where two same-named exports could collide — you still install and import each \`@helpers4/<category>\` package directly.
- **\`helpers4\`** (added in v3.1.0) installs every category as a real dependency in one \`npm install helpers4\`, but keeps the per-category split at the import site: each category is reachable only at its own subpath (\`helpers4/array\`, \`helpers4/object\`, …). There is no top-level \`import ... from 'helpers4'\` — since only the subpaths resolve, \`compact\` from \`array\` and \`compact\` from \`object\` never share a module and can never collide.

Both forms are equivalent — \`helpers4/<category>\` re-exports \`@helpers4/<category>\` verbatim, so the same \`as\` rename above works no matter which one you installed:

\`\`\`ts
import { compact as compact4array } from 'helpers4/array';
import { compact as compact4object } from 'helpers4/object';
\`\`\`

## Design rationale

See [Philosophy — Category independence](./philosophy#category-independence) for a deeper explanation of why cross-category deduplication is intentionally avoided.
`;

  fs.writeFileSync(path.join(refDir, 'naming-conflicts.md'), content);
  console.log(`  ✓ reference/naming-conflicts (${sortedNames.length} conflicts, auto-generated)`);
}

/**
 * Generate reference/changelog.md — helpers grouped by their @since version.
 */
function generateChangelogPage(categories) {
  const refDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'reference');
  fs.mkdirSync(refDir, { recursive: true });

  // Aggregate functions by @since version
  const byVersion = {};

  for (const category of categories) {
    const api = readJson(path.join(buildPath, category, 'meta', 'api.json'));
    if (!api?.functions) continue;

    for (const fn of (api.functions || []).filter(fn => fn.kind === 'function' || fn.kind === 'variable' || fn.kind === 'type' || fn.kind === 'interface')) {
      const version = fn.since || 'unknown';
      if (!byVersion[version]) byVersion[version] = [];
      byVersion[version].push({ name: fn.name, category, description: fn.description || '' });
    }
  }

  const sortedVersions = Object.keys(byVersion).sort(compareSemverDesc);

  let content = `---
title: "Changelog — Helpers by version"
description: "All helpers listed by the version in which they were introduced, from newest to oldest."
sidebar:
  label: "Changelog"
  order: 2
---

Current published version: **v${LIBRARY_VERSION}**. This page groups helpers by the version that
*first introduced* them — a release with no new helpers (bug fixes, docs, internal changes only)
gets no section of its own here. For the full release-by-release history, see
[CHANGELOG.md](https://github.com/helpers4/typescript/blob/main/CHANGELOG.md) on GitHub.

`;

  // Skip 'next' section if the current version is a stable release (no prerelease marker)
  const isStableRelease = !LIBRARY_VERSION.includes('-');
  const currentMajor = LIBRARY_VERSION.split('.')[0];
  // Each version's changelog only covers its own major line — older majors get their own
  // frozen archive (see typescript/v1/reference/changelog.md), linked below instead of
  // repeated here. 'next' and 'unknown' are since-tag placeholders, not real majors.
  const displayVersions = sortedVersions.filter(
    (v) => (!isStableRelease || v !== 'next') && (v === 'next' || v === 'unknown' || v.split('.')[0] === currentMajor)
  );

  for (const [idx, version] of displayVersions.entries()) {
    const fns = byVersion[version].sort(createSortByStringFn('name'));
    const isLatestStable = idx === 0 && isStableRelease && version !== 'unknown' && version !== 'next';
    const label = version === 'unknown'
      ? '*(version unknown)*'
      : version === 'next'
        ? '*(coming in next release)*'
        : isLatestStable
          ? `v${version} *(latest with new helpers)*`
          : `v${version}`;
    content += `## ${label}\n\n`;
    content += `| Function | Category | Description |\n`;
    content += `|----------|----------|-------------|\n`;
    for (const fn of fns) {
      content += `| [\`${fn.name}\`](../categories/${fn.category}/${fn.name.toLowerCase()}/) | [${fn.category}](../categories/${fn.category}/) | ${escapeMarkdownProse(fn.description)} |\n`;
    }
    content += '\n';
  }

  const previousMajorLink = findPreviousMajorChangelogLink(DOCS_TARGET, currentMajor);
  if (previousMajorLink) {
    content += `---\n\nLooking for older releases? See the [v${Number(currentMajor) - 1} changelog](${previousMajorLink}).\n`;
  }

  fs.writeFileSync(path.join(refDir, 'changelog.md'), content);
  console.log('  ✓ reference/changelog (auto-generated)');
}

/**
 * Resolves the link to the previous major version's own changelog page, by looking up
 * versions.json for an entry (archived or, before it's archived, still "latest") whose
 * recorded version starts with the previous major — wherever that version currently lives.
 */
function findPreviousMajorChangelogLink(docsTarget, currentMajor) {
  const previousMajor = Number(currentMajor) - 1;
  if (previousMajor < 1) return undefined;

  const { product } = parseDocsTarget(docsTarget);
  const manifest = readVersionsManifest();
  const matches = (manifest[product] ?? []).filter((v) => v.version?.split('.')[0] === String(previousMajor));
  // On the exact run that promotes a new major, archiveStableIfMajorBump() has already added
  // the "archive" entry for the outgoing major, but syncVersionsManifest() hasn't yet updated
  // "latest"'s version away from it — so both a fresh archive entry and a stale latest/next
  // entry can match the same major here. Prefer the archive entry: it's the frozen, authoritative
  // answer; a latest/next match only means "not archived yet", which is what falling back to it
  // is for outside of a bump run (e.g. typescript/next still linking to typescript/ before v2
  // has ever been archived).
  const match = matches.find((v) => v.role === 'archive') ?? matches[0];
  return match ? `/${match.slug}/reference/changelog/` : undefined;
}

/**
 * Sync reference/contributing.md from the typescript repo's CONTRIBUTING.md.
 */
function syncContributingPage() {
  const refDir = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'reference');
  fs.mkdirSync(refDir, { recursive: true });

  const contributingSource = path.join(typescriptRepoPath, 'CONTRIBUTING.md');

  if (!fs.existsSync(contributingSource)) {
    console.warn('  ⚠ CONTRIBUTING.md not found in typescript repo, skipping');
    return;
  }

  const sourceContent = fs.readFileSync(contributingSource, 'utf-8');

  // Derive title from first H1 in CONTRIBUTING.md, fallback to default
  const h1Match = sourceContent.match(/^#\s+(.+)$/m);
  const derivedTitle = h1Match ? h1Match[1].trim() : 'Contributing to helpers4';

  // Strip the H1 from the body since frontmatter title: already renders it
  const bodyContent = sourceContent.replace(/^# .+\n+/m, '');

  const content = `---
title: "${derivedTitle}"
sidebar:
  label: Contributing
  order: 3
---

${bodyContent}`;

  fs.writeFileSync(path.join(refDir, 'contributing.md'), content);
  console.log('  ✓ reference/contributing (synced from typescript repo)');
}

/**
 * Patch version references in manually-written documentation pages.
 * Replaces both the legacy sentinel (0.0.0-snapshot) and any existing version string
 * in the known URL/link patterns so the page stays in sync across releases without
 * relying on the sentinel being present in the committed file.
 */
function syncVersion() {
  const SEM_VER_RE = /[\d]+\.[\d]+\.[\d]+[\w.-]*/;

  const pages = [
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'getting-started.md'),
  ];

  for (const page of pages) {
    if (!fs.existsSync(page)) continue;
    const original = fs.readFileSync(page, 'utf-8');
    let patched = original;

    // 1. Legacy sentinel placeholder
    patched = patched.replace(/0\.0\.0-snapshot/g, LIBRARY_VERSION);

    // 2. Version badge: [vX.Y.Z](…/releases/tag/vX.Y.Z)
    patched = patched.replace(
      new RegExp(`\\[v${SEM_VER_RE.source}\\]\\(https://github\\.com/helpers4/typescript/releases/tag/v${SEM_VER_RE.source}\\)`, 'g'),
      `[v${LIBRARY_VERSION}](https://github.com/helpers4/typescript/releases/tag/v${LIBRARY_VERSION})`
    );

    // 3. npm link: [npm](…/@helpers4/all/v/X.Y.Z)
    patched = patched.replace(
      new RegExp(`\\[npm\\]\\(https://www\\.npmjs\\.com/package/@helpers4/all/v/${SEM_VER_RE.source}\\)`, 'g'),
      `[npm](https://www.npmjs.com/package/@helpers4/all/v/${LIBRARY_VERSION})`
    );

    // 4. pnpm version pin comment: # pnpm add @helpers4/all@X.Y.Z
    patched = patched.replace(
      new RegExp(`(# pnpm add @helpers4/all@)${SEM_VER_RE.source}`, 'g'),
      `$1${LIBRARY_VERSION}`
    );

    // 5. pnpm version pin comment: # pnpm add helpers4@X.Y.Z (unified package, since v3.1.0)
    patched = patched.replace(
      new RegExp(`(# pnpm add helpers4@)${SEM_VER_RE.source}`, 'g'),
      `$1${LIBRARY_VERSION}`
    );

    if (patched !== original) {
      fs.writeFileSync(page, patched);
      console.log(`  ✓ patched version (${LIBRARY_VERSION}) → ${path.basename(page)}`);
    }
  }
}

/**
 * Patch the Stryker mutation dashboard URL in manually-written documentation pages.
 * Replaces any existing dashboard.stryker-mutator.io URL for this project with
 * the URL stored in build/all/meta/build.json (version-specific) so that docs
 * always link to the report for the currently documented release.
 */
function syncMutationDashboardUrl() {
  const STRYKER_URL_RE =
    /https:\/\/dashboard\.stryker-mutator\.io\/reports\/github\.com\/helpers4\/typescript\/[^\s)\]"]+/g;

  const pages = [
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'index.md'),
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'getting-started.md'),
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'reference', 'philosophy.md'),
  ];

  for (const page of pages) {
    if (!fs.existsSync(page)) continue;
    const original = fs.readFileSync(page, 'utf-8');
    const patched = original.replace(STRYKER_URL_RE, MUTATION_DASHBOARD_URL);
    if (patched !== original) {
      fs.writeFileSync(page, patched);
      console.log(`  ✓ patched mutation dashboard URL → ${path.basename(page)}`);
    }
  }
}

/**
 * Patch the "Runtime Compatibility" section in getting-started.md with values
 * from build/all/meta/build.json (runtimes.node is read from engines.node in
 * package.json at build time, so it always reflects the declared minimum).
 */
function syncRuntimeCompatibility() {
  const page = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'getting-started.md');
  if (!fs.existsSync(page)) return;

  const SECTION_RE = /## Runtime Compatibility\n[\s\S]*?(?=\n##|$)/;

  const browserSupport = typeof RUNTIMES.browser === 'string' ? RUNTIMES.browser : RUNTIMES.browser?.es ?? 'ES2022+';
  const newSection = `## Runtime Compatibility

| Runtime | Support | Notes |
|---------|:-------:|-------|
| Browser | \`${browserSupport}\` | Chrome 93+, Firefox 90+, Safari 15+, Edge 93+ |
| Frameworks | ✅ | React, Vue, Svelte, Angular, and more |
| Node.js | \`${RUNTIMES.node}\` | |
| Deno | ✅ | |
| Bun | ✅ | |`;

  const original = fs.readFileSync(page, 'utf-8');
  const patched = SECTION_RE.test(original)
    ? original.replace(SECTION_RE, newSection)
    : original.replace(
      '## Browser Support',
      newSection + '\n\n## Browser Support'
    );

  if (patched !== original) {
    fs.writeFileSync(page, patched);
    console.log(`  ✓ patched runtime compatibility (Node.js ${RUNTIMES.node}, Browser ${browserSupport}) → getting-started.md`);
  }
}

/**
 * Fix internal links by removing .md extensions from Astro doc links.
 * Astro documentation links should not include .md extension.
 */
function fixBrokenLinks() {
  // Negative lookahead excludes absolute http(s) URLs (e.g. a GitHub blob link to
  // MIGRATION.md) — those need to *keep* their .md extension to resolve; only Astro's own
  // internal relative doc links need it stripped.
  const INTERNAL_MD_LINK_RE = /\]\((?!https?:\/\/)([^)]*\/[^)]*\.md)\)/g;

  const pages = [
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'index.md'),
    path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'getting-started.md'),
  ];

  for (const page of pages) {
    if (!fs.existsSync(page)) continue;
    const original = fs.readFileSync(page, 'utf-8');
    const patched = original.replace(INTERNAL_MD_LINK_RE, (match, url) => {
      const fixedUrl = url.replace(/\.md$/, '');
      return `](${fixedUrl})`;
    });
    if (patched !== original) {
      fs.writeFileSync(page, patched);
      console.log(`  ✓ fixed broken internal links → ${path.basename(page)}`);
    }
  }
}


function syncHelperCount(totalFunctions, categoryCount) {
  // intro.md — "Browse Categories" line
  const introPage = path.join(rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'index.md');
  if (fs.existsSync(introPage)) {
    const BROWSE_RE = /(\*\*\[Browse Categories\]\([^)]+\)\*\* — )\d+ helpers across \d+ categories/;
    const original = fs.readFileSync(introPage, 'utf-8');
    const patched = original.replace(
      BROWSE_RE,
      `$1${totalFunctions} helpers across ${categoryCount} categories`
    );
    if (patched !== original) {
      fs.writeFileSync(introPage, patched);
      console.log(`  ✓ patched helper count (${totalFunctions} / ${categoryCount} categories) → intro.md`);
    }
  }

  // comparisons/alternatives.md — "**helpers4** | <N>" cell in the Overview table
  const comparisonPage = path.join(
    rootDir, 'src', 'content', 'docs', DOCS_TARGET, 'comparisons', 'alternatives.md'
  );
  if (fs.existsSync(comparisonPage)) {
    const HELPERS4_ROW_RE = /(\|\s*\*\*helpers4\*\*\s*\|\s*)\d+(\s*\|)/;
    const original = fs.readFileSync(comparisonPage, 'utf-8');
    const patched = original.replace(HELPERS4_ROW_RE, `$1${totalFunctions}$2`);
    if (patched !== original) {
      fs.writeFileSync(comparisonPage, patched);
      console.log(`  ✓ patched helper count (${totalFunctions}) → comparisons/alternatives.md`);
    }
  }
}

/**
 * Patches the TypeScript function/category counts inside the hand-authored root
 * public/llms.txt (the one file describing all three products) — only for the "latest" role,
 * since that file always describes the current stable product, never a prerelease slot, and
 * its URLs (e.g. /typescript/categories/array/) never point at a /next/ or archived /vN/ slot.
 * Scoped to the "## TypeScript" section only, so a similarly-worded sentence ever added under
 * "## DevContainer Features" or "## GitHub Actions" can't get patched by accident.
 */
function syncRootLlmsTxtCounts(docsTarget, totalFunctions, categoryCount) {
  const { role } = parseDocsTarget(docsTarget);
  if (role !== 'latest') return;

  const rootLlmsPath = path.join(rootDir, 'public', 'llms.txt');
  if (!fs.existsSync(rootLlmsPath)) return;

  const original = fs.readFileSync(rootLlmsPath, 'utf-8');
  const SECTION_RE = /(## TypeScript\n\n[\s\S]*?)(?=\n## |$)/;
  const patched = original.replace(SECTION_RE, (section) =>
    section
      .replace(/~\d+ functions across \d+ categories/, `~${totalFunctions} functions across ${categoryCount} categories`)
      .replace(/browse all \d+ categories/, `browse all ${categoryCount} categories`),
  );
  if (patched !== original) {
    fs.writeFileSync(rootLlmsPath, patched);
    console.log(`  ✓ patched TypeScript counts (${totalFunctions} functions / ${categoryCount} categories) → public/llms.txt`);
  }
}

/**
 * Publishes the pre-built `@helpers4/all` llms.txt (full signatures/params/examples for every
 * function, generated by scripts/build/build-llms-txt.ts in the typescript repo) as a static
 * file under this DOCS_TARGET's own site path — e.g. /typescript/llms-full.txt for the "latest"
 * slot, /typescript/next/llms-full.txt for the next-preview slot. This is the deep-dive TS
 * reference the site-level /llms.txt (public/llms.txt, hand-authored, not generated) links to
 * instead of duplicating its content.
 */
function copyLlmsFullText() {
  const source = path.join(buildPath, 'all', 'llms.txt');
  if (!fs.existsSync(source)) {
    console.warn(`  ⚠️  ${source} not found — skipping llms-full.txt (run \`pnpm build\` in typescript first)`);
    return;
  }
  const destDir = path.join(rootDir, 'public', DOCS_TARGET);
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(source, path.join(destDir, 'llms-full.txt'));
  console.log(`  ✓ published llms-full.txt → public/${DOCS_TARGET}/llms-full.txt`);
}

function readVersionsManifest() {
  return readJson(VERSIONS_MANIFEST_PATH) ?? {};
}

function writeVersionsManifest(manifest) {
  fs.writeFileSync(VERSIONS_MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
}

function findManifestEntry(manifest, product, role) {
  return (manifest[product] ?? []).find((v) => v.role === role);
}

/**
 * Parses a DOCS_TARGET value ("typescript" or "typescript/next") into its product and version
 * slot role. Throws on anything else instead of letting callers silently no-op on a malformed
 * value — a bad DOCS_TARGET should fail the release loudly, not skip archiving/manifest updates
 * with no diagnostic.
 */
function parseDocsTarget(docsTarget) {
  const [product, ...rest] = docsTarget.split('/');
  if (rest.length === 0) return { product, role: 'latest' };
  if (rest.length === 1 && rest[0] === 'next') return { product, role: 'next' };
  throw new Error(`Unrecognized DOCS_TARGET "${docsTarget}" (expected "<product>" or "<product>/next")`);
}

/**
 * Freezes the outgoing content of a product's stable root (e.g. src/content/docs/typescript/)
 * into its own vN/ slot before it gets overwritten in place, but only when this run's version
 * is a new major relative to the currently recorded "latest" — a minor/patch release just
 * updates the root, it doesn't get its own archive. No-ops for non-root targets (e.g.
 * "typescript/next") and when the target archive slot already exists.
 */
function archiveStableIfMajorBump(docsTarget, libraryVersion) {
  const { product, role } = parseDocsTarget(docsTarget);
  if (role !== 'latest') return;

  const manifest = readVersionsManifest();
  const latest = findManifestEntry(manifest, product, 'latest');
  const previousMajor = latest?.version?.split('.')[0];
  const newMajor = libraryVersion.split('.')[0];
  if (!previousMajor || previousMajor === newMajor) return;

  const archiveSlug = `${product}/v${previousMajor}`;
  // versions.json (not the directory) is the source of truth for "already archived" — the
  // directory alone isn't a safe idempotency check: if a prior run died after copying files but
  // before writing the manifest, checking the directory would skip forever and leave the
  // archive permanently unrecorded. Re-running with the directory already present is safe
  // (cpSync overwrites, the manifest rebuild below dedupes by slug), so this only skips once
  // the manifest actually confirms the archive was recorded.
  if (manifest[product]?.some((v) => v.slug === archiveSlug)) return;

  const productDir = path.join(rootDir, 'src', 'content', 'docs', product);
  const archiveDir = path.join(productDir, `v${previousMajor}`);

  console.log(`📦 Archiving ${product} v${previousMajor} before promoting v${newMajor}...`);
  fs.mkdirSync(archiveDir, { recursive: true });
  for (const entry of ARCHIVABLE_ENTRIES) {
    const source = path.join(productDir, entry);
    if (fs.existsSync(source)) {
      fs.cpSync(source, path.join(archiveDir, entry), { recursive: true });
    }
  }
  rewriteArchivedSourceLinks(archiveDir, previousMajor);
  markArchivedPages(archiveDir, product, previousMajor);

  // Archive this major's llms-full.txt snapshot too, before the "latest" copy gets
  // overwritten by the new major version's build (same reasoning as ARCHIVABLE_ENTRIES above).
  const llmsFullSource = path.join(rootDir, 'public', product, 'llms-full.txt');
  if (fs.existsSync(llmsFullSource)) {
    const llmsFullArchiveDir = path.join(rootDir, 'public', archiveSlug);
    fs.mkdirSync(llmsFullArchiveDir, { recursive: true });
    fs.copyFileSync(llmsFullSource, path.join(llmsFullArchiveDir, 'llms-full.txt'));
  }

  manifest[product] = [
    ...manifest[product].filter((v) => v.role !== 'archive' && v.slug !== archiveSlug),
    { slug: archiveSlug, label: `v${previousMajor} (${new Date().getFullYear()})`, role: 'archive', version: latest.version },
    ...manifest[product].filter((v) => v.role === 'archive' && v.slug !== archiveSlug),
  ];
  writeVersionsManifest(manifest);
  console.log(`  ✓ recorded ${archiveSlug} in versions.json`);
}

/**
 * Archived pages were generated with SOURCE_BRANCH="main" (the stable root always is — see
 * on-typescript-release.yml), so their "View source on GitHub" links point at main forever even
 * after main moves past this version. Rewrite them to the frozen vN branch once, at archive time.
 */
function rewriteArchivedSourceLinks(archiveDir, previousMajor) {
  const oldBlobPrefix = 'https://github.com/helpers4/typescript/blob/main/';
  const newBlobPrefix = `https://github.com/helpers4/typescript/blob/v${previousMajor}/`;

  for (const entry of fs.readdirSync(archiveDir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const filePath = path.join(entry.parentPath ?? entry.path, entry.name);
    const original = fs.readFileSync(filePath, 'utf-8');
    const patched = original.split(oldBlobPrefix).join(newBlobPrefix);
    if (patched !== original) fs.writeFileSync(filePath, patched);
  }
}

/**
 * Freshly-copied archive pages are otherwise byte-identical to what "latest" looked like the
 * moment before it was promoted — nothing in the content itself says "this is an old, frozen
 * version". Adds a caution banner to index.md/getting-started.md pointing back to latest, and
 * suffixes the sidebar label with "vN" so the nav tree itself shows which archived line you're
 * in (consistent with how the version selector labels it — see src/data/versions.json).
 */
function markArchivedPages(archiveDir, product, previousMajor) {
  const banner = `\n:::caution[Archived version]\nThis is the v${previousMajor} release, kept for reference. Looking for the current library? → **[TypeScript (latest)](/${product}/)**\n:::\n`;

  for (const filename of ['index.md', 'getting-started.md']) {
    const filePath = path.join(archiveDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const original = fs.readFileSync(filePath, 'utf-8');
    const patched = original.replace(/^(---\n[\s\S]*?\n---\n)/, `$1${banner}`);
    if (patched !== original) fs.writeFileSync(filePath, patched);
  }

  const indexPath = path.join(archiveDir, 'index.md');
  if (fs.existsSync(indexPath)) {
    const original = fs.readFileSync(indexPath, 'utf-8');
    const patched = original.replace(/^(\s*label:\s*)TypeScript\s*$/m, `$1TypeScript v${previousMajor}`);
    if (patched !== original) fs.writeFileSync(indexPath, patched);
  }
}

/**
 * Updates this product's "latest" (docsTarget === product root) or "next"
 * (docsTarget === "<product>/next") entry in the version manifest with the version this run
 * just generated. Archived (role: "archive") entries are frozen once written and never
 * touched again here — see archiveStableIfMajorBump().
 */
function syncVersionsManifest(docsTarget, libraryVersion) {
  const { product, role } = parseDocsTarget(docsTarget);

  const manifest = readVersionsManifest();
  const entry = findManifestEntry(manifest, product, role);
  if (!entry) return;

  const majorVersion = libraryVersion.split('.')[0];
  // "next"'s label deliberately doesn't include a version number: unlike "latest", it can't
  // reliably know whether its content is still actually upcoming or has since shipped stable
  // (this script only re-runs "next" when a new prerelease fires — there's no signal here that
  // e.g. v3 has since become "latest") — a version-numbered label previously went stale and sat
  // right next to an identically-numbered "Latest (v3)" the moment v3 shipped.
  entry.label = role === 'next' ? 'Next (unreleased)' : `Latest (v${majorVersion})`;
  if (role === 'latest') entry.version = libraryVersion;

  writeVersionsManifest(manifest);
  console.log(`  ✓ recorded ${docsTarget} → v${libraryVersion} in versions.json`);
}
