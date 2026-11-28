import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { parseLife, type LifeData, type LifeNode } from '../../data/lifeStories';
import { along, loadLifeSpread, routesAt, spreadOf, stepOf } from './lifeSpread';

const body = readFileSync('public/data/life-stories/spread.json', 'utf8');
const spread = await loadLifeSpread('spread.json', () => Promise.resolve(new Response(body)));
const served = (id: string): LifeData =>
  parseLife(JSON.parse(readFileSync(`public/data/life-stories/${id}.json`, 'utf8')));
const birds = served('birds');
const mammals = served('mammals');

function node(data: LifeData, name: string): LifeNode {
  const found = data.nodes.find((each) => each.name === name);
  if (found === undefined) throw new Error(`no ${name}`);
  return found;
}

describe('what DNA says of a lineage’s spread', () => {
  it('reads the served file: each lineage’s views, each with its moments oldest first', () => {
    expect(spread.lineages.map((lineage) => lineage.title)).toEqual([
      'Out of Australia: the perching birds and the songbirds',
      'Out of Australasia: the parrots',
    ]);
    for (const lineage of spread.lineages) {
      for (const view of lineage.views) {
        const ages = view.moments.map((moment) => moment.ma);
        expect(ages).toEqual([...ages].sort((a, b) => b - a));
      }
    }
  });

  it('names only branches the birds’ stories have, by their numbers', () => {
    const numbers = new Set(birds.nodes.map((each) => each.pbdb));
    for (const lineage of spread.lineages) {
      expect(numbers.has(lineage.pbdb)).toBe(true);
      for (const view of lineage.views) {
        for (const moment of view.moments) expect(numbers.has(moment.pbdb)).toBe(true);
      }
    }
  });

  it('refuses a file with a view of no moments', async () => {
    const broken = JSON.parse(body) as { lineages: { views: { moments: unknown[] }[] }[] };
    const [first] = broken.lineages;
    if (first?.views[0] !== undefined) first.views[0].moments = [];
    await expect(
      loadLifeSpread('spread.json', () => Promise.resolve(new Response(JSON.stringify(broken)))),
    ).rejects.toThrow();
  });

  it('is told beside its own lineage’s story, one within it, and one it is within', () => {
    const of = (name: string): string | undefined =>
      spreadOf(spread, 'birds', birds, node(birds, name))?.title;
    expect(of('Passeriformes')).toMatch(/perching birds/);
    // The crows are perching birds; the living birds hold the perching birds.
    expect(of('Corvidae')).toMatch(/perching birds/);
    expect(of('Neornithes')).toMatch(/perching birds/);
    expect(of('Cacatuidae')).toMatch(/parrots/);
    // The penguins are neither, nor hold either.
    expect(of('Sphenisciformes')).toBeUndefined();
  });

  it('is told for no lineage of another group, whatever its number', () => {
    expect(spreadOf(spread, 'mammals', mammals, node(mammals, 'Felidae'))).toBeNull();
    expect(spreadOf(spread, 'mammals', birds, node(birds, 'Passeriformes'))).toBeNull();
  });

  it('gives the ways its lines went in a moment’s step, one for each two places', () => {
    const [songbirds] = spread.lineages;
    if (songbirds === undefined) throw new Error('no lineage');
    // 27 and 24 million years ago fall in one step: Oliveros’s arrival and Moyle’s.
    // They go the same way, so one way is drawn, said of each.
    const routes = routesAt(songbirds, 25, 5);
    expect(routes).toHaveLength(1);
    expect(routes[0]?.land).toBe('Asia');
    expect(routes[0]?.views).toEqual(['Oliveros et al. 2019', 'Moyle et al. 2016']);
    expect(routes[0]?.title).toBe(
      'Songbirds reach Eurasia (Oliveros et al. 2019); An early line of the songbirds’ largest branch reaches Asia (Moyle et al. 2016); The way out of Australia opens, by Asia (Moyle et al. 2016)',
    );
    // Australia then lay far south of where it is; a moment that led nowhere draws no way.
    expect(routes[0]?.from[0]).toBeLessThan(-30);
    expect(routesAt(songbirds, 47, 5)).toEqual([]);
    expect(routesAt(songbirds, 5, 5)).toEqual([]);
  });

  it('draws two ways for a moment that led to two lands', () => {
    const parrots = spread.lineages[1];
    if (parrots === undefined) throw new Error('no lineage');
    expect(routesAt(parrots, 22, 5).map((route) => route.land)).toEqual(['Asia', 'Africa']);
  });

  it('counts a moment in the step of the map nearest it', () => {
    expect(stepOf(47, 5)).toBe(45);
    expect(stepOf(27, 5)).toBe(25);
    expect(stepOf(2, 5)).toBe(0);
  });
});

describe('the places along a way over the globe', () => {
  it('lie evenly on the shortest way, neither end among them', () => {
    const places = along([0, 0], [0, 90], 2);
    expect(places).toHaveLength(2);
    expect(places[0]?.latitude).toBeCloseTo(0, 6);
    expect(places[0]?.longitude).toBeCloseTo(30, 6);
    expect(places[1]?.longitude).toBeCloseTo(60, 6);
  });

  it('go over the pole when that is shorter, and are none between a place and itself', () => {
    const [middle] = along([60, 0], [60, 180], 1);
    expect(middle?.latitude).toBeCloseTo(90, 4);
    expect(along([10, 20], [10, 20], 3)).toEqual([]);
  });
});
