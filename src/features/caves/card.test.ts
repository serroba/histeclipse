import { describe, expect, it } from 'vitest';

import type { Cave } from '../../data/caves';
import { caveCard, caveDating, methodsOf } from './card';

const cave: Cave = {
  id: 1,
  name: 'Sanbao cave',
  latitude: 31.67,
  longitude: 110.43,
  speleothems: [
    {
      id: 1,
      name: 'SB-32',
      kind: 'stalagmite',
      youngest: 503_800,
      oldest: 641_300,
      dates: { 'u-th': 84 },
    },
    {
      id: 2,
      name: 'SB-11',
      kind: 'stalagmite',
      youngest: 60_000,
      oldest: 70_000,
      dates: { 'u-th': 10, radiocarbon: 2 },
    },
    { id: 3, name: 'SB-X', kind: 'flowstone', youngest: 1_000, oldest: 2_000, dates: {} },
  ],
  references: [
    { citation: 'Cheng, H. et al.: Nature, 2016.', doi: '10.1038/nature18591' },
    { citation: 'A thesis, 2010.', doi: null },
    ...['a', 'b', 'c', 'd'].map((x) => ({ citation: `Paper ${x}`, doi: `10.1/${x}` })),
  ],
};

describe('a cave’s card (#1493)', () => {
  it('Given 64,000 years ago, Then the speleothem growing then comes first, so marked', () => {
    const card = caveCard(cave, 64_000);
    expect(card.title).toBe('Sanbao cave');
    expect(card.facts[0]).toEqual([
      'What',
      'A cave with 3 dated speleothems, 1 of them growing at this moment. Stalagmites and flowstones are speleothems.',
    ]);
    expect(card.facts[1]).toEqual([
      'SB-11 (growing then)',
      'stalagmite, 70,000 to 60,000 years ago; 10 uranium–thorium, 2 radiocarbon dates',
    ]);
    expect(card.facts.map(([label]) => label)).toEqual([
      'What',
      'SB-11 (growing then)',
      'SB-32',
      'SB-X',
      'Its record',
    ]);
    expect(card.facts.at(-1)).toEqual(['Its record', '641,300 years ago at its oldest']);
  });

  it('says of a cave with one speleothem whether it was growing then', () => {
    const one = { ...cave, speleothems: cave.speleothems.slice(1, 2) };
    const what = (yearsAgo: number) => caveCard(one, yearsAgo).facts[0]?.[1];
    expect(what(64_000)).toMatch(/^A cave with one dated speleothem, growing at this moment\./);
    expect(what(1_000)).toMatch(/^A cave with one dated speleothem, not growing at this moment\./);
  });

  it('links its papers with a DOI, four at most, then the database', () => {
    const { links } = caveCard(cave, 0);
    expect(links.map((link) => link.href)).toEqual([
      'https://doi.org/10.1038/nature18591',
      'https://doi.org/10.1/a',
      'https://doi.org/10.1/b',
      'https://doi.org/10.1/c',
      'https://doi.org/10.5287/ora-2nanwp4rk',
    ]);
  });
});

describe('how a cave’s speleothems were dated (#1485)', () => {
  it('reads each one’s clocks from its dates, and none named as not stated', () => {
    expect(cave.speleothems.map(methodsOf)).toEqual([
      ['u-th'],
      ['u-th', 'radiocarbon'],
      ['unknown'],
    ]);
  });

  it('says what a method dated, and how many dates it gave', () => {
    const dating = caveDating(cave);
    expect(dating.of(2, 3)).toBe('2 of its 3 speleothems');
    expect(dating.of(3, 3)).toBe('All 3 of its speleothems');
    expect(caveDating({ ...cave, speleothems: cave.speleothems.slice(0, 1) }).of(1, 1)).toBe(
      'Its one speleothem',
    );
    expect(dating.said?.('u-th')).toBe('94 uranium–thorium dates in its age models (SISALv3)');
    expect(dating.said?.('radiocarbon')).toBe('2 radiocarbon dates in its age models (SISALv3)');
    expect(dating.said?.('unknown')).toBeUndefined();
  });
});
