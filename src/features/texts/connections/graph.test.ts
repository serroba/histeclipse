import { describe, it, expect } from 'vitest';
import saved from '../../../../search/vectors.json';
import { passagesFile } from '../../../util/passagesFile';
import { loadPassages, type Passage } from '../../../text/passages';
import { buildGraph, bylines, finder, type Vertex } from './graph';
import { branches, dates, route, surprise, similar } from './paths';
import { journey, neighbourhood, project, timeline } from './layout';
import { loadPassageVectors } from '../../../text/meaning';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
const { passages } = await loadPassages('passages', () =>
  Promise.resolve(new Response(JSON.stringify(passagesFile()))),
);
const graph = buildGraph(passages);
const find = finder(graph);
function at(id: string): Vertex {
  const n = graph.get(id);
  if (!n) throw new Error(id);
  return n;
}
const impact = at('why:impacts'),
  dinos = at('why:dinosaurs'),
  extinct = at('why:extinctions');
describe('Connections', () => {
  it('finds topics, publication identifiers and named coauthors', () => {
    expect(find('DINOSAURS')[0]).toBe(dinos);
    expect(find('10.1103/PhysRevLett.116.061102')[0]?.id).toBe('source:abbott2016');
    expect(find('Schulte P').some((n) => n.kind === 'Author')).toBe(true);
    expect(find(' ')).toEqual([]);
    const study = at('source:schulte2010');
    expect(bylines(study.title, study.text)).toEqual([
      'Schulte, P.',
      'Alegret, L.',
      'Arenillas, I.',
    ]);
    const short = at('source:abbot2011');
    expect(bylines(short.title, short.text)).toEqual(['Abbot', 'Voigt', 'Koll']);
  });
  it('keeps the roles of planetary references and deep time evidence', () => {
    const planet = at('planet:11 Com b');
    expect(planet.links.map((l) => l.label)).toContain('Orbit, Star');
    expect(planet.anchors[0]?.view).toContain('exo=');
    expect(at('period:Hadean').date?.value).toBeLessThan(-4e9);
    expect(at('source:alexander2012').links.some((l) => l.to.id === 'period:Hadean')).toBe(true);
  });
  it('finds shortest citation paths without taking a shared dataset shortcut', () => {
    const path = route(impact, dinos, true);
    expect(path.map((n) => n.kind)).toEqual(['Topic', 'Paper', 'Topic', 'Paper', 'Topic']);
    expect(path[2]).toBe(extinct);
    const broad = route(impact, dinos, false);
    expect(broad).toHaveLength(3);
    expect(broad[1]?.kind).toBe('Source');
    expect(route(impact, impact, true)).toEqual([impact]);
    expect(route(impact, at('planet:11 Com b'), false)).toEqual([]);
    expect(route(at('eclipse:ugarit-1223-bce'), at('why:eclipses'), false)).toHaveLength(2);
  });
  it('does not turn further reading, similar text or ambiguous credit strings into evidence', () => {
    const paper = at('source:gobaiO2');
    const ref = at('why:boundaries');
    expect(paper.links.find((l) => l.to === ref)?.relation).toBe('reading');
    expect(branches(paper, 'Evidence').some((b) => b.link.to === ref)).toBe(false);
    expect(route(paper, ref, false)).toEqual([]);
    const a = at('source:abbott2016'),
      author = a.links.find((l) => l.to.kind === 'Author')?.to;
    if (!author) throw new Error('missing credit');
    expect(route(a, author, true)).toHaveLength(2);
    expect(branches(author, 'People').length).toBeGreaterThan(0);
    expect(branches(a, 'People').some((b) => b.link.to === author)).toBe(true);
    const journey = route(a, at('source:abbott2017Gw170817'), false);
    expect(journey.some((v) => v.kind === 'Author')).toBe(false);
  });
  it('uses the existing passage embeddings only for optional dotted links', async () => {
    const vectors = await loadPassageVectors('vectors.bin', (url) =>
      Promise.resolve(
        url.endsWith('.json')
          ? new Response(JSON.stringify(saved.index))
          : new Response(new Uint8Array(gunzipSync(readFileSync('search/vectors.bin.gz')))),
      ),
    );
    const more = similar(graph, passages, vectors, dinos);
    expect(more.length).toBeGreaterThan(0);
    expect(similar(graph, passages, vectors, at('period:Hadean'))).toEqual([]);
    expect(branches(dinos, 'Universe', more)[0]?.link.relation).toBe('similar');
    expect(dinos.links.some((l) => l.relation === 'similar')).toBe(false);
  });
  it('samples reachable journeys and leaves disconnected graphs alone', () => {
    expect(surprise(new Map())).toEqual([]);
    const path = surprise(graph, () => 0);
    expect(path.length).toBeGreaterThanOrEqual(5);
    const scene = journey(path[2] ?? impact, path);
    expect(scene.lines.length).toBe(scene.sites.length - 1);
    expect(scene.lines.every((l) => l.type === 'citation')).toBe(true);
    expect(scene.sites.length).toBeLessThanOrEqual(7);
  });
  it('keeps shared nodes unique in 3D, even after rotation and zoom', () => {
    const scene = neighbourhood(impact, branches(impact, 'Universe').slice(0, 8));
    const nodes = new Set(scene.sites.map((s) => s.node));
    expect(nodes.size).toBe(scene.sites.length);
    expect(nodes.has(extinct)).toBe(true);
    for (const pos of scene.sites) {
      const pixel = project(pos, { zoom: 2, yaw: 1, tilt: 0.7 }, 800, 600);
      expect(Number.isFinite(pixel.x + pixel.y)).toBe(true);
      expect(pixel.size).toBeGreaterThan(0);
    }
  });
  it('orders geological ages and events in the right direction and keeps intermediary studies', () => {
    const list = branches(extinct, 'Time');
    const ordered = dates(list);
    expect(ordered.length).toBeGreaterThan(5);
    const ages = ordered.map((n) => n.date?.value ?? 0);
    expect(ages).toEqual([...ages].sort((a, b) => a - b));
    const scene = timeline(extinct, list, ordered);
    expect(scene.lines.some((l) => l.from.kind === 'Paper')).toBe(true);
    expect(new Set(scene.sites.map((s) => s.node)).size).toBe(scene.sites.length);
    expect(
      dates(branches(at('why:eclipses'), 'Time')).some(
        (n) => n.date?.label.includes('BCE') === true,
      ),
    ).toBe(true);
  });
});

it('centres a single dated neighbour and keeps further reading at the end', () => {
  const list = branches(at('why:eclipses'), 'Universe');
  const [date] = dates(list);
  if (!date) throw new Error('missing eclipse');
  const scene = timeline(at('why:eclipses'), list, [date]);
  expect(scene.sites[1]?.x).toBe(0);
  expect(scene.lines[0]?.to).toBe(date);
  const reading = branches(at('why:boundaries'), 'Universe');
  expect(reading.at(-1)?.link.relation).toBe('reading');
});

it('retains a text without a destination and leaves its date unknown', () => {
  const item: Passage = {
    id: 'story:undated',
    kind: 'story',
    title: 'Undated',
    text: 'A story',
    sources: [],
    anchors: [],
  };
  const node = buildGraph([item]).get(item.id);
  expect(node?.title).toBe('Undated');
  expect(node?.date).toBeUndefined();
});
