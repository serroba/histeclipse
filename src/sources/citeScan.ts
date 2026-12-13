/**
 * What the citation lint reads in each file of the project (#1643): the words a reader can meet,
 * by the file's kind, and the area each file is counted in. cite.lint.test.ts walks the files
 * and holds each area's count of studies named without a link to its baseline
 * (citeBaseline.json); files left out on purpose are in citeExclusions.json, each with why.
 *
 * - TypeScript: its strings, not its comments, except those that name a study beside its DOI: a
 *   link's `{ label, href: 'https://doi.org/…' }`; and a test's `getByRole('link', { name })`,
 *   which finds the study as a link, so checks that it is one (#1710).
 * - JSON: its strings, except those that name a study beside its DOI: `{ citation, doi }`.
 * - Python: its strings, not its comments or docstrings. Its strings become the served files'
 *   words (credits, notes, labels); a docstring is read only by whoever reads the pipeline.
 * - Markdown, HTML and the rest: all of the text, a Markdown link to doi.org counted as linked.
 *
 * Pure.
 */

import ts from 'typescript';

/** The areas the counts are kept for, the first whose test a path passes. */
export const AREAS = [
  { area: 'src-tests', test: (path: string) => /^src\/.*\.test\.ts$/.test(path) },
  { area: 'src', test: (path: string) => path.startsWith('src/') },
  { area: 'e2e', test: (path: string) => path.startsWith('e2e/') },
  { area: 'public-humans', test: (path: string) => path.startsWith('public/data/humans/') },
  {
    area: 'public-volcanoes',
    test: (path: string) => path === 'public/data/volcano-details.json',
  },
  { area: 'public', test: (path: string) => path.startsWith('public/') },
  { area: 'data-pipeline', test: (path: string) => path.startsWith('data-pipeline/') },
  {
    area: 'docs',
    test: (path: string) => path.startsWith('docs/') || /^[^/]+\.md$/.test(path),
  },
  { area: 'other', test: () => true },
] as const;

export type Area = (typeof AREAS)[number]['area'];

export function areaOf(path: string): Area {
  // The last area takes every path, so one is always found.
  return AREAS.find((each) => each.test(path))?.area ?? 'other';
}

/** Whether a path is left out: under an excluded folder (ending in "/"), or an excluded file. */
export function isExcluded(path: string, exclusions: readonly string[]): boolean {
  return exclusions.some((each) => (each.endsWith('/') ? path.startsWith(each) : path === each));
}

/** The kinds of file read, by extension; anything else (images, binaries, lockfiles) is not. */
const KINDS = {
  ts: 'code',
  mts: 'code',
  mjs: 'code',
  js: 'code',
  json: 'json',
  py: 'python',
  md: 'text',
  html: 'text',
  yml: 'text',
  yaml: 'text',
  cff: 'text',
  txt: 'text',
} as const;

type Kind = (typeof KINDS)[keyof typeof KINDS];

export function kindOf(path: string): Kind | null {
  if (path.endsWith('.d.ts') || path.endsWith('.lock.json')) return null;
  const extension = /\.([a-z]+)$/.exec(path)?.[1] ?? '';
  return Object.hasOwn(KINDS, extension) ? KINDS[extension as keyof typeof KINDS] : null;
}

/** The words of a file of that kind, as the lint reads them. */
export function wordsOf(kind: Kind, text: string): string[] {
  switch (kind) {
    case 'code':
      return codeStrings(text);
    case 'json':
      return jsonOrText(text);
    case 'python':
      return pythonStrings(text);
    case 'text':
      return [withoutDoiLinks(text)];
  }
}

/** A JSON file's strings; a JSON-with-comments file (tsconfig) is read as text. */
function jsonOrText(text: string): string[] {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return [text];
  }
  return jsonStrings(value);
}

/** The strings a code file holds, comments aside, and a study's name given beside its DOI. */
export function codeStrings(text: string): string[] {
  // With its nodes' parents, to see a label's sibling link.
  const source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (namesALinkedStudy(node)) return;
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

/**
 * A string that names a study in an object literal that also links its DOI, as a link's
 * `{ label: 'Kasen et al. 2017', href: 'https://doi.org/…' }`: the label is the link.
 */
function namesALinkedStudy(node: ts.Node): boolean {
  if (!ts.isPropertyAssignment(node) || !ts.isObjectLiteralExpression(node.parent)) return false;
  if (findsALink(node)) return true;
  if (!ts.isStringLiteralLike(node.initializer) || !NAMES_A_STUDY.has(keyOf(node) ?? '')) {
    return false;
  }
  const fields: Record<string, unknown> = {};
  for (const property of node.parent.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const key = keyOf(property);
    if (key !== null && ts.isStringLiteralLike(property.initializer)) {
      fields[key] = property.initializer.text;
    }
  }
  return hasDoi(fields);
}

/**
 * A link's name as a test looks it up, `getByRole('link', { name: 'Lemen et al. 2012' })`: the
 * test finds the study only as a link, so it checks the study is linked where it is named.
 */
function findsALink(property: ts.PropertyAssignment): boolean {
  const call = property.parent.parent;
  return (
    keyOf(property) === 'name' &&
    ts.isStringLiteralLike(property.initializer) &&
    ts.isCallExpression(call) &&
    ts.isPropertyAccessExpression(call.expression) &&
    call.expression.name.text === 'getByRole' &&
    call.arguments[0] !== undefined &&
    ts.isStringLiteralLike(call.arguments[0]) &&
    call.arguments[0].text === 'link'
  );
}

function keyOf(property: ts.PropertyAssignment): string | null {
  const { name } = property;
  return ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : null;
}

/** The fields that name a study, when the same object gives its DOI. */
const NAMES_A_STUDY = new Set([
  'citation',
  'cite',
  'reference',
  'source',
  'paper',
  'name',
  'label',
  'title',
  'author',
  'authors',
  'credit',
  'text',
]);

function hasDoi(object: Readonly<Record<string, unknown>>): boolean {
  const { doi, url, href } = object;
  return (
    typeof doi === 'string' ||
    [url, href].some((link) => typeof link === 'string' && link.includes('doi.org/'))
  );
}

/** The fields that credit a picture's maker, a photographer or an artist, not a study. */
const CREDITS_A_PICTURE = new Set(['artist', 'photographer']);

/**
 * Every string in a JSON document, except a study's name given beside its DOI and a picture's
 * maker.
 */
export function jsonStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(jsonStrings);
  if (typeof value === 'object' && value !== null) {
    const object = value as Readonly<Record<string, unknown>>;
    const linked = hasDoi(object);
    return Object.entries(object).flatMap(([key, each]) =>
      typeof each === 'string' && (CREDITS_A_PICTURE.has(key) || (linked && NAMES_A_STUDY.has(key)))
        ? []
        : jsonStrings(each),
    );
  }
  return [];
}

/**
 * A Python string literal: an optional prefix, then triple or single quotes. A comment runs from
 * "#" to the line's end; both are matched together so a "#" inside a string is not a comment.
 */
const PYTHON_TOKEN =
  /#[^\n]*|(?:\b[rRbBuUfF]{1,2})?(?<quote>"""|'''|"|')(?<body>(?:\\[\s\S]|(?!\k<quote>)[^\\])*?)\k<quote>/gu;

/** The strings a Python file holds: not its comments, nor its docstrings. */
export function pythonStrings(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(PYTHON_TOKEN)) {
    const { quote, body } = match.groups ?? {};
    if (quote === undefined || body === undefined) continue;
    if (quote.length === 3 && isDocstring(text, match.index, match.index + match[0].length)) {
      continue;
    }
    found.push(body);
  }
  return found;
}

/** A triple-quoted string alone on its lines, a statement of its own: a docstring. */
function isDocstring(text: string, start: number, end: number): boolean {
  const before = text.slice(text.lastIndexOf('\n', start - 1) + 1, start);
  const lineEnd = text.indexOf('\n', end);
  const after = text.slice(end, lineEnd === -1 ? text.length : lineEnd);
  return before.trim() === '' && after.trim() === '';
}

/** Markdown with its links to doi.org taken out: a study linked there is cited. */
export function withoutDoiLinks(text: string): string {
  return text.replace(
    /\[[^\]\n]+\]\(https?:\/\/(?:dx\.)?doi\.org\/(?:[^\s()]|\([^\s()]*\))+\)/g,
    ' ',
  );
}
