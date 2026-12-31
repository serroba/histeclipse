import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
  chooseNames,
  inRange,
  isCatalogueNumber,
  NAME_BUDGET,
  NAME_GAP,
  NAME_KINDS,
  nameBudget,
  nameOrder,
  type NameAsked,
  type NameView,
} from './nameRule';

/** A screen a phone's size, with each letter 7 px wide and a name 16 px high. */
function view(over: Partial<NameView> = {}): NameView {
  return {
    ly: 1000,
    width: 409,
    height: 879,
    budget: NAME_BUDGET.phone,
    taken: [],
    size: ({ name }) => ({ width: 8 + 7 * name.length, height: 16 }),
    ...over,
  };
}

const asked = (over: Partial<NameAsked> & { key: string }): NameAsked => ({
  kind: 'black-hole',
  name: 'Cygnus X-1',
  x: 100,
  y: 100,
  ...over,
});

const anyAsked = fc.record({
  kind: fc.constantFrom(...NAME_KINDS),
  name: fc.constantFrom('Sun', 'Sirius', 'HD 145377', 'Carina Nebula', 'Gaia BH27', 'omi UMa'),
  x: fc.integer({ min: -50, max: 460 }),
  y: fc.integer({ min: -50, max: 930 }),
  selected: fc.boolean(),
  topic: fc.boolean(),
  weight: fc.double({ min: -5, max: 5, noNaN: true }),
});
const anyList = fc
  .array(anyAsked, { maxLength: 60 })
  .map((list) => list.map((one, index) => ({ ...one, key: String(index) })));
const anyLy = fc.constantFrom(20, 100, 1000, 5000, 30_000, 250_000);

describe('the budget', () => {
  it('is 6 names on a phone and 12 on a wide screen', () => {
    expect(nameBudget(409)).toBe(6);
    expect(nameBudget(1280)).toBe(12);
  });

  it('is never passed, whatever is asked for', async () => {
    await fc.assert(
      fc.property(anyList, anyLy, fc.integer({ min: 0, max: 12 }), (list, ly, budget) => {
        expect(chooseNames(list, view({ ly, budget })).length).toBeLessThanOrEqual(budget);
      }),
    );
  });
});

describe('no touching', () => {
  it('keeps every name clear of the others, of the controls and of the screen’s edges', async () => {
    const controls = [
      { x: 12, y: 12, w: 385, h: 87 },
      { x: 355, y: 200, w: 54, h: 560 },
      { x: 0, y: 817, w: 409, h: 62 },
    ];
    await fc.assert(
      fc.property(anyList, anyLy, (list, ly) => {
        const drawn = chooseNames(list, view({ ly, taken: controls, budget: 12 }));
        const boxes = [...controls, ...drawn.map(({ box }) => box)];
        for (const { box } of drawn) {
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.w).toBeLessThanOrEqual(409);
          for (const other of boxes) {
            if (other === box) continue;
            const apart =
              box.x >= other.x + other.w + NAME_GAP ||
              other.x >= box.x + box.w + NAME_GAP ||
              box.y >= other.y + other.h + NAME_GAP ||
              other.y >= box.y + box.h + NAME_GAP;
            expect(apart).toBe(true);
          }
        }
      }),
    );
  });

  it('puts a name left of its mark where the right is taken, then a line above, then below', () => {
    const one = [asked({ key: 'a' })];
    const right = { x: 110, y: 96, w: 200, h: 10 };
    const [left] = chooseNames(one, view({ taken: [right] }));
    expect(left?.left).toBe(true);
    expect(left?.box.x).toBeLessThan(100);
    const sides = [right, { x: 0, y: 96, w: 96, h: 10 }];
    const [above] = chooseNames(one, view({ taken: sides }));
    expect(above?.box.y).toBe(72);
    const [below] = chooseNames(one, view({ taken: [...sides, { x: 0, y: 60, w: 409, h: 20 }] }));
    expect(below?.box.y).toBe(112);
    const all = [...sides, { x: 0, y: 60, w: 409, h: 80 }];
    expect(chooseNames(one, view({ taken: all }))).toEqual([]);
  });

  it('puts no name on a dot another kind draws, but the Sun’s, the centre’s and the one picked, which keep their places (#2309)', () => {
    // A nebula's dot just right of the mark, and others all about it: no room clear of them.
    const dot = { x: 110, y: 96, w: 12, h: 12 };
    const [beside] = chooseNames([asked({ key: 'a' })], view({ dots: [dot] }));
    expect(beside?.left).toBe(true);
    const crowd = [{ x: 0, y: 60, w: 409, h: 80 }];
    expect(chooseNames([asked({ key: 'a' })], view({ dots: crowd }))).toEqual([]);
    for (const over of [
      { kind: 'sun', name: 'Sun' },
      { kind: 'centre', name: 'Sagittarius A*' },
      { selected: true },
    ] as const) {
      const [kept] = chooseNames([asked({ key: 'a', ...over })], view({ dots: crowd }));
      expect(kept?.box).toMatchObject({ x: 100, y: 92 });
    }
  });

  it('names nothing whose mark is off the screen', () => {
    expect(chooseNames([asked({ key: 'a', x: -20 })], view())).toEqual([]);
  });
});

describe('the priority', () => {
  const keys = (list: readonly NameAsked[], ly = 30_000) =>
    nameOrder(list, ly).map(({ key }) => key);

  it('is the thing picked, the Sun and Sagittarius A*, the open topic’s own, then the rest', () => {
    const list = [
      asked({ key: 'rest', kind: 'nebula', name: 'Carina Nebula' }),
      asked({ key: 'row', topic: true }),
      asked({ key: 'centre', kind: 'centre', name: 'Sagittarius A*' }),
      asked({ key: 'sun', kind: 'sun', name: 'Sun' }),
      asked({ key: 'picked', kind: 'nebula', name: 'HH 47', selected: true }),
    ];
    expect(keys(list)).toEqual(['picked', 'sun', 'centre', 'row', 'rest']);
  });

  it('keeps the magnetar beside Sagittarius A* clear of the zoom reading on a phone', () => {
    const list = [
      asked({ key: 'centre', kind: 'centre', name: 'Sagittarius A*', x: 180, y: 205 }),
      asked({ key: 'flare', kind: 'magnetar', name: 'SGR 1806−20', x: 193, y: 197, topic: true }),
    ];
    const phone = view({ ly: 170_000, width: 360, taken: [{ x: 177, y: 171, w: 127, h: 19 }] });
    expect(chooseNames(list, phone)).toMatchObject([
      { key: 'centre', left: true },
      { key: 'flare', left: false },
    ]);
  });

  it('takes the rest a kind at a time in turn, each kind’s best first', () => {
    const list = [
      asked({ key: 'hole-far', weight: 1 }),
      asked({ key: 'hole-near', weight: 2 }),
      asked({ key: 'nebula', kind: 'nebula', name: 'Lagoon Nebula' }),
      asked({ key: 'arm', kind: 'arm', name: 'Perseus Arm' }),
    ];
    expect(keys(list)).toEqual(['arm', 'hole-near', 'nebula', 'hole-far']);
  });

  it('gives the thing picked its room before anything it would touch', () => {
    const list = [
      asked({ key: 'sun', kind: 'sun', name: 'Sun', x: 100, y: 100 }),
      asked({ key: 'picked', selected: true, x: 102, y: 102 }),
    ];
    const drawn = chooseNames(list, view());
    expect(drawn[0]?.key).toBe('picked');
    expect(drawn[0]?.left).toBe(false);
  });

  it('asks a name once, however often it is offered', () => {
    expect(keys([asked({ key: 'a' }), asked({ key: 'a' })])).toEqual(['a']);
  });
});

describe('a range of distances for each kind', () => {
  it('names the stars and their planets only from among them', () => {
    expect(inRange('system', 20)).toBe(true);
    expect(inRange('system', 1000)).toBe(false);
    expect(inRange('star', 1000)).toBe(true);
    expect(inRange('star', 30_000)).toBe(false);
  });

  it('names the Galaxy’s arms only with the Galaxy whole in view', () => {
    expect(inRange('arm', 1000)).toBe(false);
    expect(inRange('arm', 150_000)).toBe(true);
  });

  it('names the Sun from everywhere out of the Solar System', () => {
    for (const ly of [1, 20, 1000, 250_000]) expect(inRange('sun', ly)).toBe(true);
  });

  it('draws nothing out of its range, but the thing picked', () => {
    const star = asked({ key: 'a', kind: 'system', name: 'Proxima Cen' });
    expect(chooseNames([star], view({ ly: 1000 }))).toEqual([]);
    expect(chooseNames([{ ...star, selected: true }], view({ ly: 1000 }))).toHaveLength(1);
  });
});

describe('proper names first', () => {
  it('knows a catalogue number from a name', () => {
    for (const number of [
      'HD 145377',
      'HIP 97166',
      'GJ 338 B',
      'Gl 725 B',
      'TOI-700',
      'K2-18',
      'BD+05 1668',
      'L 98-59',
      'Ross 128',
      'Wolf 359',
      'NGC 3372',
      'HH 47',
      'omi UMa',
      'psi1 Dra B',
      '55 Cnc',
      'AU Mic',
    ]) {
      expect(isCatalogueNumber(number), number).toBe(true);
    }
    for (const name of [
      'Sun',
      'Sagittarius A*',
      'Sirius',
      'Alpha Centauri',
      'Proxima Cen',
      'Barnard’s star',
      "Barnard's star",
      'Carina Nebula',
      'Pillars of Creation',
      'Gaia BH27',
      'Cygnus X-1',
      'Perseus Arm',
      'Measured star by star',
    ]) {
      expect(isCatalogueNumber(name), name).toBe(false);
    }
  });

  it('never draws a catalogue number at rest', async () => {
    await fc.assert(
      fc.property(anyList, anyLy, (list, ly) => {
        const resting = new Map(
          list.filter((one) => !one.selected && !one.topic).map((one) => [one.key, one.name]),
        );
        for (const { key } of chooseNames(list, view({ ly, budget: 12 }))) {
          const name = resting.get(key);
          if (name !== undefined) expect(isCatalogueNumber(name)).toBe(false);
        }
      }),
    );
  });

  it('draws one for the thing picked, and for the open topic’s own', () => {
    const number = asked({ key: 'a', kind: 'nebula', name: 'HH 47' });
    expect(chooseNames([number], view())).toEqual([]);
    expect(chooseNames([{ ...number, selected: true }], view())).toHaveLength(1);
    expect(chooseNames([{ ...number, topic: true }], view())).toHaveLength(1);
  });
});
