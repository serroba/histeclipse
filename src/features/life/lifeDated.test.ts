import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { parseLife } from '../../data/lifeStories';
import { DatedSchema, holds, loadLifeDated, readingsOf, said, standingOf } from './lifeDated';

const body = readFileSync('public/data/life-stories/dated-mammals.json', 'utf8');
const served = await loadLifeDated('dated-mammals.json', () => Promise.resolve(new Response(body)));
const mammals = parseLife(
  JSON.parse(readFileSync('public/data/life-stories/mammals.json', 'utf8')),
);
const birds = parseLife(JSON.parse(readFileSync('public/data/life-stories/birds.json', 'utf8')));

function node(name: string) {
  const found = mammals.nodes.find((each) => each.name === name);
  if (found === undefined) throw new Error(`no ${name}`);
  return found;
}

/** A file made by hand, with one view dating one lineage. */
function made(view: Record<string, unknown>): unknown {
  return {
    schemaVersion: 1,
    sources: ['upham2019'],
    credit: 'made for the test',
    licence: 'CC0 1.0',
    accessed: '2026-11-29',
    changes: 'made for the test',
    source: 'https://doi.org/10.5061/dryad.tb03d03',
    id: 'mammals',
    views: [
      {
        name: 'A dating',
        how: 'Dated for the test.',
        pbdb: [1],
        sister: [null],
        stem: [[10, 8, 12]],
        crown: [null],
        ...view,
      },
    ],
  };
}

describe('when DNA dates the mammals’ lineages', () => {
  it('reads the served file: two datings of the same tree, each of over a thousand lineages', () => {
    // Each named as the site's prose names a study, a link to it (#1646).
    expect(served.views.map((view) => view.name)).toEqual([
      '[Upham et al. 2019, node-dated](upham2019)',
      '[Upham et al. 2019, tip-dated](upham2019)',
    ]);
    expect(served.views.every((view) => view.pbdb.length > 1000)).toBe(true);
  });

  it('dates the horses’ line from the rhinos and tapirs’, each view apart', () => {
    const readings = readingsOf(served, mammals, node('Equidae'));
    expect(readings.map((reading) => reading.name)).toHaveLength(2);
    const [byNodes, byTips] = readings;
    expect(byNodes?.sister?.name).toBe('Ceratomorpha');
    expect(byNodes?.stem?.[0]).toBeCloseTo(38.5, 1);
    expect(byTips?.stem?.[0]).toBeCloseTo(34.4, 1);
    expect(byNodes?.crown?.[0]).toBeLessThan(byNodes?.stem?.[0] ?? 0);
  });

  it('counts a genus known from DNA read from bones: Equus split from Hippidion', () => {
    expect(readingsOf(served, mammals, node('Equus'))[0]?.sister?.name).toBe('Hippidion');
  });

  it('gives the mammals as a whole a crown and no stem', () => {
    const [reading] = readingsOf(served, mammals, node('Mammalia'));
    expect(reading?.stem).toBeNull();
    expect(reading?.crown).not.toBeNull();
  });

  it('dates nothing the tree does not group as the stories do, nor another group’s lineage', () => {
    expect(readingsOf(served, mammals, node('Canis'))).toEqual([]);
    const [first] = birds.nodes;
    if (first === undefined) throw new Error('no birds');
    expect(readingsOf(served, birds, first)).toEqual([]);
  });

  it('names no relatives the stories do not hold', async () => {
    const file = await loadLifeDated('made.json', () =>
      Promise.resolve(
        new Response(JSON.stringify(made({ pbdb: [node('Felidae').pbdb], sister: [999_999_999] }))),
      ),
    );
    expect(readingsOf(file, mammals, node('Felidae'))[0]?.sister).toBeNull();
  });

  it('refuses a date outside its range, a lineage with neither date, and short columns', () => {
    const fails = (view: Record<string, unknown>): boolean =>
      !v.safeParse(DatedSchema, made(view)).success;
    expect(fails({})).toBe(false);
    expect(fails({ stem: [[13, 8, 12]] })).toBe(true);
    expect(fails({ stem: [null] })).toBe(true);
    expect(fails({ sister: [] })).toBe(true);
  });

  it('says a date in whole millions past ten, with one decimal below', () => {
    expect(said(38.46)).toBe('38');
    expect(said(4.8)).toBe('4.8');
    expect(said(3)).toBe('3');
    expect(said(0.94)).toBe('0.9');
  });

  it('tells whether the oldest fossils come before, within or after a split’s range', () => {
    expect(standingOf(15, [10, 8, 12])).toBe('before');
    expect(standingOf(10, [10, 8, 12])).toBe('within');
    expect(standingOf(5, [10, 8, 12])).toBe('after');
  });

  it('knows a lineage holds itself and those within it, not its relatives', () => {
    expect(holds(mammals, node('Carnivora'), node('Felidae'))).toBe(true);
    expect(holds(mammals, node('Felidae'), node('Felidae'))).toBe(true);
    expect(holds(mammals, node('Felidae'), node('Carnivora'))).toBe(false);
  });
});
