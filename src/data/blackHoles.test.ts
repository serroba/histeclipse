import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { blackHoleName } from '../astro/blackHoleNames';
import { BlackHolesSchema, loadBlackHoles, valueOf } from './blackHoles';

const serve = (body: unknown) => () => Promise.resolve(new Response(JSON.stringify(body)));
const raw = JSON.parse(readFileSync('public/data/black-holes.json', 'utf8')) as {
  sources: string[];
  holes: object[];
};
const holes = await loadBlackHoles('black-holes.json', serve(raw));

describe('the Milky Way’s weighed black holes', () => {
  it('has 81 besides Sagittarius A*, each once', () => {
    expect(holes).toHaveLength(81);
    expect(new Set(holes.map(({ key }) => key)).size).toBe(81);
    const kinds = holes.map(({ kind }) => kind);
    expect(kinds.filter((kind) => kind === 'quiet')).toHaveLength(57);
    expect(kinds.filter((kind) => kind === 'xray')).toHaveLength(22);
    expect(kinds.filter((kind) => kind === 'lone')).toHaveLength(2);
  });

  it('carries the names a link knows before the file loads', () => {
    for (const { key, name } of holes) expect(blackHoleName(key)).toBe(name);
    expect(blackHoleName('gaia-bh53')).toBeUndefined();
    expect(blackHoleName('gaia-bh0')).toBeUndefined();
    expect(blackHoleName('perseus')).toBeUndefined();
  });

  it('credits every paper it names, and names every paper it credits', () => {
    const named = holes.flatMap((hole) => [
      ...hole.sources,
      ...[hole.note ?? '', ...(hole.also ?? [])].flatMap((text) =>
        [...text.matchAll(/\]\((\w+)\)/g)].map(([, id = '']) => id),
      ),
    ]);
    expect([...new Set(named)].sort()).toEqual([...raw.sources].sort());
  });

  it('puts BH27 nearest and BH15 heaviest of those weighed to within a tenth', () => {
    const near = [...holes].sort((a, b) => valueOf(a.kpc) - valueOf(b.kpc))[0];
    expect(near?.key).toBe('gaia-bh27');
    const close = holes.filter(
      ({ suns: { best = 0, low = 0, high = Infinity } }) => high - low < best * 0.2,
    );
    expect(close.sort((a, b) => valueOf(b.suns) - valueOf(a.suns))[0]?.key).toBe('gaia-bh15');
  });

  it('takes a range at its middle and a limit at its end', () => {
    expect(valueOf({ best: 9, low: 8, high: 11 })).toBe(9);
    expect(valueOf({ low: 6, high: 12 })).toBe(9);
    expect(valueOf({ low: 5 })).toBe(5);
    expect(valueOf({ high: 7 })).toBe(7);
  });

  it('has a star with an orbit placed in space for those Gaia placed', () => {
    const placed = holes.filter(({ orbit }) => orbit?.node !== undefined);
    expect(placed).toHaveLength(30);
    expect(holes.filter(({ star }) => star === undefined).map(({ key }) => key)).toEqual([
      'swift-j1727',
      'xte-j1650-500',
      'ogle-2011-blg-0462',
      'izanamisia',
    ]);
    const half = { ...raw.holes[0], orbit: { eccentricity: 0.1, node: 20 } };
    expect(v.safeParse(BlackHolesSchema, { ...raw, holes: [half] }).success).toBe(false);
  });

  it('refuses a measurement with no value or out of order', () => {
    const with_ = (suns: object) =>
      v.safeParse(BlackHolesSchema, { ...raw, holes: [{ ...raw.holes[0], suns }] }).success;
    expect(with_({ best: 9, low: 8 })).toBe(true);
    expect(with_({})).toBe(false);
    expect(with_({ best: 9, low: 10 })).toBe(false);
    expect(with_({ best: 9, high: 8 })).toBe(false);
  });
});
