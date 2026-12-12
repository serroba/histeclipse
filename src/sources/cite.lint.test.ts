/**
 * A study named in the site's prose links to it (#1620). Every `[label](id)` must name a source
 * the registry knows; and the studies still named without the markup, "(Allen & Etienne)", are
 * counted, a count that may only come down as each feature's prose is moved to the markup.
 *
 * What is read: the strings in `src`'s code (not its comments or tests) and its JSON, except the
 * registry's own files, whose names and references are the citations themselves. Run it alone
 * with `pnpm lint:cite`.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { bareCitations, citedIds } from './cite';
import { SOURCES } from './registry';

/**
 * Studies named without a link, across `src`, when the lint came in (#1620): it may only come
 * down. Lower it when the test asks, once it is SLACK below, not in every PR (#479).
 */
const BARE_CITATIONS = 643;
const SLACK = 50;

const SRC = join(import.meta.dirname, '..');
/** The registry's own files: their names and references are what the links lead to. */
const REGISTRY = new Set(['sources/sources.json', 'sources/citations.json', 'sources/noDoi.json']);

/** The prose files in `src`: code and JSON, tests aside. */
function proseFiles(): string[] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .map((file) => file.split('\\').join('/'))
    .filter(
      (file) =>
        (file.endsWith('.json') || (file.endsWith('.ts') && !file.endsWith('.d.ts'))) &&
        !/\.test\.ts$|\.unit\.ts$/.test(file) &&
        !REGISTRY.has(file),
    )
    .sort();
}

/** The strings a code file holds, comments aside. */
function codeStrings(text: string): string[] {
  const source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, false);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      found.push(node.text);
    }
    node.forEachChild(visit);
  };
  visit(source);
  return found;
}

/** Every string value in a JSON document. */
function jsonStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(jsonStrings);
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(jsonStrings);
  return [];
}

function stringsOf(file: string): string[] {
  const text = readFileSync(join(SRC, file), 'utf8');
  return file.endsWith('.json') ? jsonStrings(JSON.parse(text)) : codeStrings(text);
}

const FILES = proseFiles().map((file) => ({ file, strings: stringsOf(file) }));

describe('citations in the site’s prose (#1620)', () => {
  it('Given a [label](id) in the prose, Then the registry knows its source', () => {
    const unknown = FILES.flatMap(({ file, strings }) =>
      strings
        .flatMap(citedIds)
        .filter((id) => !Object.hasOwn(SOURCES, id))
        .map((id) => `src/${file}: ${id}`),
    );
    expect(unknown, 'cite a source by its id in sources.json').toEqual([]);
  });

  it('Given the studies named without a link, Then there are no more than when the lint came in', () => {
    const counts = FILES.map(({ file, strings }) => ({
      file,
      bare: strings.flatMap(bareCitations).length,
    })).filter((each) => each.bare > 0);
    const total = counts.reduce((sum, each) => sum + each.bare, 0);
    const worst = counts
      .sort((a, b) => b.bare - a.bare)
      .slice(0, 10)
      .map((each) => `src/${each.file}: ${String(each.bare)}`)
      .join('\n');
    expect(
      total,
      `write a study's name as [Allen & Etienne](allenEtienne2008), a link to its DOI. Most named without:\n${worst}`,
    ).toBeLessThanOrEqual(BARE_CITATIONS);
    expect(
      BARE_CITATIONS - total,
      `${String(total)} named without a link now: lower BARE_CITATIONS to ${String(total)}`,
    ).toBeLessThan(SLACK);
  });
});
