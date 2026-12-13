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

/**
 * What the Python scanner steps through: a comment or a string (as PYTHON_TOKEN), a keyword
 * argument's name, any other name, a bracket or a comma.
 */
const PYTHON_PART = new RegExp(
  [
    PYTHON_TOKEN.source,
    String.raw`(?<keyword>\b[A-Za-z_]\w*)\s*=(?!=)`,
    String.raw`(?<name>\b[A-Za-z_]\w*)`,
    String.raw`(?<bracket>[()[\]{}])`,
    String.raw`(?<comma>,)`,
  ].join('|'),
  'gu',
);

/** A string the scanner found: where it is, its words, and the field it fills, if any. */
interface PythonString {
  readonly at: number;
  /** Where its last literal ends: a literal right after it, `"…" "…"`, continues it. */
  end: number;
  body: string;
  readonly key: string | null;
}

/** Only space and comments between two literals: Python reads them as one string. */
const BETWEEN_LITERALS = /^(?:\s|#[^\n]*)*$/u;

/** A call, a dict or a bracket: the fields given in it, and the strings that fill them. */
interface Group {
  readonly parent: Group | null;
  /** The field this bracket is the value of, `source=("…" "…")`: its strings fill that field. */
  readonly key: string | null;
  /** The field the next value fills: a keyword argument's name, or a dict's key. */
  pending: string | null;
  readonly strings: PythonString[];
  /** Whether a field in it links a DOI: `url="https://doi.org/…"`, `url=RAPID_DOI`. */
  linked: boolean;
}

function newGroup(parent: Group | null, key: string | null): Group {
  return { parent, key, pending: null, strings: [], linked: false };
}

/** The group a string's field is named in: a bracket that is a field's value hands up. */
function ownerOf(group: Group): Group {
  return group.key === null || group.parent === null ? group : ownerOf(group.parent);
}

/** A registry id of a study, its first author and year: `jakobsson2017`, `odea2016b`. */
const STUDY_ID = /^[a-z][A-Za-z]*\d{4}[a-z]?$/u;

/**
 * Whether a field's value links the study: a DOI, a name holding one when the name says DOI, or
 * the study's registry id as its `source` (the hand-kept door readings, written out linked).
 */
function linksDoi(key: string, value: string, isName: boolean): boolean {
  if (key === 'doi') return true;
  if (key === 'source') return !isName && STUDY_ID.test(value);
  if (key !== 'url' && key !== 'href') return false;
  return isName ? /doi/iu.test(value) : value.includes('doi.org/');
}

/** A string: a docstring is skipped, a dict's key names a field, any other fills one. */
function readString(
  text: string,
  match: RegExpExecArray,
  quote: string,
  literal: string,
  here: Group,
): void {
  let body = literal;
  const end = match.index + match[0].length;
  if (quote.length === 3 && isDocstring(text, match.index, end)) return;
  const prefix = match[0].slice(0, match[0].indexOf(quote));
  body = /f/iu.test(prefix) ? withoutFields(body) : body;
  // A dict's key, `"url": …`, names the field the next value fills.
  if (text.slice(end).trimStart().startsWith(':')) {
    here.pending = body;
    return;
  }
  const key = here.pending ?? here.key;
  const owner = ownerOf(here);
  if (key !== null && linksDoi(key, body, false)) owner.linked = true;
  // Literals side by side are one string, as Python joins them, and as the served file reads.
  const last = owner.strings[owner.strings.length - 1];
  if (last !== undefined && BETWEEN_LITERALS.test(text.slice(last.end, match.index))) {
    last.body += body;
    last.end = end;
    return;
  }
  owner.strings.push({ at: match.index, end, body, key });
}

/**
 * An f-string's words without its replacement fields: `{year}`, `{cited('Moyle et al.', 'moyle2016')}`
 * are code, whose value the served file shows (a link, where `cited` writes one); `{{` is a brace.
 * A field naming a DOI, `(doi:{PAPER_DOI})`, reads as one, as the served file does (#1725).
 */
function withoutFields(body: string): string {
  let [words, field, depth] = ['', '', 0];
  for (let at = 0; at < body.length; at += 1) {
    const char = body[at] ?? '';
    if (depth === 0 && (char === '{' || char === '}') && body[at + 1] === char) {
      words += char; // A doubled brace is the brace itself.
      at += 1;
    } else if (char === '{') [depth, field] = [depth + 1, depth === 0 ? '' : field];
    else if (char === '}' && depth > 0) {
      depth -= 1;
      if (depth === 0 && /doi/iu.test(field)) words += '10.0/field';
    } else if (depth === 0) words += char;
    else field += char;
  }
  return words;
}

/** A name: it may hold a DOI; a call or a name is the value, so `x = Series(…)` keeps its own. */
function readName(name: string, here: Group): void {
  const key = here.pending ?? here.key;
  if (key !== null && linksDoi(key, name, true)) ownerOf(here).linked = true;
  here.pending = null;
}

/** A bracket opens a group, or closes one; a bracket that fills a field hands up its strings. */
function readBracket(bracket: string, stack: Group[], close: (group: Group) => void): void {
  const here = stack[stack.length - 1];
  if (here === undefined) return;
  if ('([{'.includes(bracket)) {
    stack.push(newGroup(here, here.pending));
    return;
  }
  if (stack.length === 1) return;
  stack.pop();
  if (ownerOf(here) === here) close(here);
  const outer = stack[stack.length - 1];
  if (outer !== undefined) outer.pending = null;
}

/**
 * The strings a Python file holds: not its comments, nor its docstrings, nor a study's name given
 * beside its DOI in the same call or dict, as for TypeScript and JSON (#1646):
 * `Series(label="Caesar et al. 2018", url="https://doi.org/…")`,
 * `{"source": "Bova et al. 2021", "doi": "…"}`, `Series(label="Moat et al. 2026", url=RAPID_DOI)`.
 */
export function pythonStrings(text: string): string[] {
  const found: PythonString[] = [];
  const stack: Group[] = [newGroup(null, null)];
  const close = (group: Group): void => {
    found.push(
      ...(group.linked
        ? group.strings.filter((each) => each.key === null || !NAMES_A_STUDY.has(each.key))
        : group.strings),
    );
  };
  for (const match of text.matchAll(PYTHON_PART)) {
    const here = stack[stack.length - 1];
    if (here === undefined) break;
    const { quote, body, keyword, name, bracket, comma } = match.groups ?? {};
    if (quote !== undefined && body !== undefined) readString(text, match, quote, body, here);
    else if (keyword !== undefined) here.pending = keyword;
    else if (name !== undefined) readName(name, here);
    else if (bracket !== undefined) readBracket(bracket, stack, close);
    else if (comma !== undefined) here.pending = null;
  }
  for (const group of stack) if (ownerOf(group) === group) close(group);
  return found.sort((a, b) => a.at - b.at).map((each) => each.body);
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
