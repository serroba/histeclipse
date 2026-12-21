/** Check the inputs before rendering, so an incomplete feature still gets a draft. */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { escaped } from '../data/dataPage';
import { LAYERS, layerEntry } from '../layers/layers';
import { WHYS } from '../sources/content';
import { SOURCES, WHY_IDS, type Why, type SourceId } from '../sources/registry';
import { parseViewState } from '../state/url';
import { DESTINATIONS } from './destinations';
import { slug, type GuideText } from './guideCollections';
import guideMap from './guideMap.json' with { type: 'json' };
import { SITE } from './guidePage';
import { articles } from './themes';
import { themeIds, THEMES } from './topics';

interface Assignments {
  subjects: Record<string, string[]>;
  articles: Record<string, string[]>;
  destinations: Record<string, string>;
}

interface Row {
  key: string;
  title: string;
  text: string;
  view: string;
  sources: readonly string[];
  problems: string[];
  draft?: string;
}

function check(row: Row) {
  const issues = [...row.problems];
  if (!row.title.trim() || !row.text.trim()) issues.push('Add an explanation');
  if (!row.sources.length) issues.push('Cite a source');
  for (const id of row.sources)
    if (!Object.hasOwn(SOURCES, id)) issues.push('Unknown source ' + id);
  if (!row.view.trim() || parseViewState(row.view, new Date(0)).warnings.length)
    issues.push('Supply a valid simulator view');
  return issues;
}

const { passages } = JSON.parse(readFileSync('public/data/passages.json', 'utf8')) as {
  passages: GuideText[];
};
const byId = new Map(passages.filter((p) => p.kind === 'why').map((p) => [p.id.slice(4), p]));
const whys: Record<string, Why> = WHYS;
const subjects = new Set([
  ...WHY_IDS,
  ...byId.keys(),
  ...readdirSync('src/sources/whys')
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5)),
]);

function inventory(map: Assignments): Row[] {
  const rows: Row[] = [];
  const science = new Map<string, Row>();
  for (const id of subjects) {
    const p = byId.get(id);
    const why = whys[id];
    const groups = Object.keys(map.subjects).filter((g) => map.subjects[g]?.includes(id) === true);
    const problems = [];
    if (!why || !p) problems.push('Register the explanation and rebuild passages');
    if (groups.length !== 1) problems.push('Assign one library subject group');
    if (id !== 'search' && !themeIds.some((t) => THEMES[t].groups.some((g) => groups.includes(g))))
      problems.push('Assign a theme');
    const row = {
      key: 'science/' + slug(id),
      title: why?.title ?? p?.title ?? id,
      text: why?.what ?? p?.text ?? '',
      view: p?.anchors[0]?.view ?? '',
      sources: why?.sources ?? p?.sources ?? [],
      problems,
    };
    science.set(slug(id), row);
    rows.push(row);
  }
  for (const a of articles) {
    const tags = map.articles[a.id] ?? [];
    const problems = [];
    if (!tags.length || tags.some((tag) => !Object.hasOwn(THEMES, tag)))
      problems.push('Assign a registered theme');
    if (
      !a.parts.length ||
      a.parts.some(([heading, body, sources]) => !heading.trim() || !body.trim() || !sources.length)
    )
      problems.push('Cite and explain every section');
    const row = {
      key: 'science/' + a.id,
      title: a.title,
      text: a.intro,
      view: a.view,
      sources: [...new Set(a.parts.flatMap((part) => part[2]))],
      problems,
    };
    science.set(a.id, row);
    rows.push(row);
  }
  for (const id of themeIds) {
    const theme: Partial<(typeof THEMES)[typeof id]> = THEMES[id];
    const problems = [];
    if (!(theme.short ?? '').trim() || !(theme.action ?? '').trim())
      problems.push('Add navigation and simulator labels');
    const selected = (theme.groups ?? []).flatMap((group) => map.subjects[group] ?? []).map(slug);
    const readings = [...science]
      .filter(([key]) => selected.includes(key) || map.articles[key]?.includes(id) === true)
      .map(([, r]) => r);
    if (!readings.length) problems.push('Link a guide');
    const examples = readings.slice(0, 3).map((r) => r.title + ' — ' + r.text);
    rows.push({
      key: 'themes/' + id,
      title: theme.title ?? id,
      text: theme.intro ?? '',
      view: theme.view ?? '',
      sources: theme.sources ?? [],
      draft: [theme.intro, ...examples].join('\n\n'),
      problems,
    });
  }
  const forLayer = (id?: string) => science.get(slug(id ?? ''));
  for (const layer of LAYERS) {
    const entry = layerEntry(layer);
    const page = forLayer(entry.why);
    rows.push({
      key: 'layer/' + layer,
      title: entry.label,
      text: entry.about,
      view: 'layers=' + layer,
      sources: page?.sources ?? [],
      problems: page ? [] : ['Register a science guide for this layer'],
    });
  }
  for (const d of DESTINATIONS) {
    const page = science.get(map.destinations[d.id] ?? '');
    const layers = new URLSearchParams(d.view).get('layers')?.split(',') ?? [];
    const candidates = LAYERS.filter((l) => layers.includes(l)).flatMap(
      (l) => whys[layerEntry(l).why]?.sources ?? [],
    );
    rows.push({
      key: 'destination/' + d.id,
      title: d.label,
      text: d.description,
      view: d.view,
      sources: page?.sources ?? [...new Set(candidates)],
      problems: page ? [] : ['Assign a reviewed science guide in guideMap.json'],
    });
  }
  return rows;
}

/** Only read data from the base commit. Older versions already published the why files. */
function baseline(ref: string): Set<string> {
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const paths = git(
    'ls-tree',
    '-r',
    '--name-only',
    ref,
    '--',
    'src/sources/whys',
    'src/layers',
    'src/explore',
  ).split('\n');
  const keys = new Set<string>();
  for (const path of paths) {
    if (path.startsWith('src/layers/') && path.endsWith('.ts'))
      keys.add('layer/' + path.slice('src/layers/'.length, -3));
  }
  if (!paths.includes('src/explore/guideMap.json')) {
    for (const path of paths)
      if (path.startsWith('src/sources/whys/'))
        keys.add('science/' + slug(path.slice('src/sources/whys/'.length, -5)));
    return keys;
  }
  const previous = JSON.parse(git('show', ref + ':src/explore/guideMap.json')) as Assignments;
  const themes = JSON.parse(git('show', ref + ':src/explore/topics.json')) as object;
  for (const id of Object.keys(themes)) keys.add('themes/' + id);
  for (const id of Object.values(previous.subjects).flat()) keys.add('science/' + slug(id));
  for (const id of Object.keys(previous.articles)) keys.add('science/' + id);
  for (const id of Object.keys(previous.destinations)) keys.add('destination/' + id);
  return keys;
}

function report(rows: Row[], base: Set<string>) {
  const added = rows.filter((r) => !base.has(r.key) && !check(r).length);
  const missing = rows.filter((r) => check(r).length);
  const list = (items: Row[]) => items.map((r) => escaped(r.key)).join(', ') || 'None';
  const summary = [
    '## Field guide coverage',
    'Checked ' +
      String(rows.length) +
      ' entries across themes, guides, layers and named destinations.',
    '**Newly covered (' + String(added.length) + ')**  \n' + list(added),
    '**Needs documentation (' + String(missing.length) + ')**  \n' + list(missing),
  ];
  for (const row of [...missing, ...added]) {
    const refs = row.sources.map((id) =>
      Object.hasOwn(SOURCES, id) ? id + ' ' + SOURCES[id as SourceId].url : id,
    );
    const draft = [
      ...check(row),
      row.title,
      row.draft ?? row.text,
      row.view ? SITE + '?' + row.view : '',
      ...refs,
    ].join('\n');
    summary.push(
      '<details><summary>Draft for editorial review · ' +
        escaped(row.key) +
        '</summary>\n\n<pre>' +
        escaped(draft) +
        '</pre>\n\n</details>',
    );
  }
  return summary.join('\n\n') + '\n';
}

it('requires a cited guide and a working view for each registered feature', () => {
  const rows = inventory(guideMap);
  if (process.env['GUIDE_REPORT'] === '1') {
    const text = report(rows, baseline(process.env['GUIDE_BASE'] ?? 'HEAD'));
    writeFileSync('guide-report.local.md', text);
    const step = process.env['GITHUB_STEP_SUMMARY'];
    if (step !== undefined) appendFileSync(step, text);
    process.stdout.write(text.split('<details>')[0] ?? '');
  }
  expect(rows.flatMap((r) => check(r).map((message) => r.key + ' — ' + message))).toEqual([]);
  expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  expect(Object.keys(guideMap.articles).sort()).toEqual(articles.map((a) => a.id).sort());
  expect(Object.keys(guideMap.destinations).sort()).toEqual(DESTINATIONS.map((d) => d.id).sort());
  expect(Object.values(guideMap.subjects).flat().sort()).toEqual([...subjects].sort());
});

it('drafts missing material from the catalogue without marking it covered', () => {
  const copy: Assignments = structuredClone(guideMap);
  delete copy.destinations['ozone-hole'];
  delete copy.articles['chicxulub'];
  delete copy.subjects['People and time'];
  const rows = inventory(copy);
  const base = new Set(rows.map((r) => r.key));
  base.delete('themes/people');
  const text = report(rows, base);
  expect(text).toContain('Newly covered (1)');
  expect(text).toContain('Draft for editorial review · themes/people');
  expect(text).toContain('Draft for editorial review · destination/ozone-hole');
  expect(text).toContain('layers=ozone');
  expect(text).toContain('science/chicxulub');
  expect(text).toContain('science/humans');
  expect(text).toContain('Assign one library subject group');
  expect(text).toContain('Assign a reviewed science guide');
  expect(text).toContain('Assign a registered theme');
  expect(report(inventory(guideMap), new Set(rows.map((r) => r.key)))).not.toContain('<details>');
});

it('rejects empty copy, missing evidence, unknown sources and broken views', () => {
  const row: Row = {
    key: 'themes/new',
    title: 'Draft',
    text: ' ',
    sources: [],
    view: '',
    problems: [],
  };
  expect(check(row)).toHaveLength(3);
  expect(
    check({ ...row, text: 'Overview', sources: ['unregistered'], view: 'layers=missing' }),
  ).toHaveLength(2);
});
