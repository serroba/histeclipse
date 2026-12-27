import { describe, expect, it } from 'vitest';

import { countWithin, HERE_RADIUS, hereAt, type HereThing } from './hereSearch';

type Kind = 'stars' | 'holes' | 'nebulae' | 'arms';
const KINDS: readonly Kind[] = ['stars', 'holes', 'nebulae', 'arms'];

const thing = (
  kind: Kind,
  key: string,
  at: readonly [number, number] | null,
  more: Partial<HereThing<Kind, string>> = {},
): HereThing<Kind, string> => ({ kind, key, at, what: key, ...more });

describe('what a tap on the Galaxy finds (#2334)', () => {
  it('groups what is within a finger of the tap by kind, in the order the kinds are given', () => {
    const found = hereAt(
      [
        thing('nebulae', 'orion', [110, 100]),
        thing('holes', 'bh1', [100, 110]),
        thing('stars', 'sun', [100, 100]),
        thing('holes', 'far', [100, 100 + HERE_RADIUS + 1]),
      ],
      [100, 100],
      KINDS,
    );
    expect(found.groups.map(({ kind, count }) => [kind, count])).toEqual([
      ['stars', 1],
      ['holes', 1],
      ['nebulae', 1],
    ]);
    expect(found.total).toBe(3);
    expect(found.only).toBeNull();
    expect(found.at).toEqual([100, 100]);
    expect(found.radius).toBe(HERE_RADIUS);
  });

  it('counts a thing on the edge of the patch, and none beyond it or out of view', () => {
    const found = hereAt(
      [
        thing('holes', 'edge', [124, 100]),
        thing('holes', 'beyond', [124.5, 100]),
        thing('holes', 'behind', null),
      ],
      [100, 100],
      KINDS,
    );
    expect(found.groups).toEqual([{ kind: 'holes', count: 1, members: ['edge'] }]);
  });

  it('puts the best known first, then the nearest the tap', () => {
    const found = hereAt(
      [
        thing('holes', 'near', [101, 100]),
        thing('holes', 'nearer', [100, 100]),
        thing('holes', 'second', [120, 100], { known: 1 }),
        thing('holes', 'first', [119, 100], { known: 0 }),
      ],
      [100, 100],
      KINDS,
    );
    expect(found.groups[0]?.members).toEqual(['first', 'second', 'nearer', 'near']);
  });

  it('gives the one thing under the finger, to open at once', () => {
    const found = hereAt([thing('nebulae', 'crab', [90, 95])], [100, 100], KINDS);
    expect(found.only).toBe('crab');
    expect(found.total).toBe(1);
  });

  it('counts an arm once, at its nearest place, and never opens it at once', () => {
    const arm = { spread: true };
    const found = hereAt(
      [
        thing('arms', 'local', [100, 120], arm),
        thing('arms', 'local', [100, 105], arm),
        thing('arms', 'local', [100, 110], arm),
        thing('arms', 'perseus', [100, 101], arm),
      ],
      [100, 100],
      KINDS,
    );
    expect(found.groups).toEqual([{ kind: 'arms', count: 2, members: ['perseus', 'local'] }]);
    const alone = hereAt([thing('arms', 'local', [100, 105], arm)], [100, 100], KINDS);
    expect(alone.total).toBe(1);
    expect(alone.only).toBeNull();
  });

  it('adds those counted without being listed, which are never the one thing', () => {
    const found = hereAt([thing('stars', 'sun', [100, 100])], [100, 100], KINDS, {
      uncounted: { stars: 117_955 },
    });
    expect(found.groups).toEqual([{ kind: 'stars', count: 117_956, members: ['sun'] }]);
    expect(found.only).toBeNull();
    const unlisted = hereAt([], [100, 100], KINDS, { uncounted: { stars: 1 } });
    expect(unlisted.groups).toEqual([{ kind: 'stars', count: 1, members: [] }]);
    expect(unlisted.only).toBeNull();
  });

  it('finds nothing in empty space', () => {
    const found = hereAt([thing('holes', 'bh1', [300, 300])], [100, 100], KINDS);
    expect(found.groups).toEqual([]);
    expect(found.total).toBe(0);
    expect(found.only).toBeNull();
  });

  it('searches as far as it is told to', () => {
    const things = [thing('holes', 'bh1', [140, 100])];
    expect(hereAt(things, [100, 100], KINDS).total).toBe(0);
    expect(hereAt(things, [100, 100], KINDS, { radius: 40 }).total).toBe(1);
  });
});

describe('how many stars are in the patch', () => {
  // Clip space as it is: x and y from −1 to 1 across a 200 × 100 screen, the camera looking
  // down −z from the origin with w = −z.
  const CLIP = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0];
  const SCREEN = [200, 100] as const;

  it('counts those within reach of the tap', () => {
    // At z = −1: the middle of the screen, 10 px right of it, and the right edge.
    const positions = [0, 0, -1, 0.1, 0, -1, 1, 0, -1];
    expect(countWithin(positions, CLIP, SCREEN, [100, 50])).toBe(2);
    expect(countWithin(positions, CLIP, SCREEN, [100, 50], 5)).toBe(1);
    expect(countWithin(positions, CLIP, SCREEN, [200, 50], 5)).toBe(1);
  });

  it('leaves out those behind the camera, and a last star cut short', () => {
    expect(countWithin([0, 0, 1, 0, 0, 0], CLIP, SCREEN, [100, 50])).toBe(0);
    expect(countWithin([0, 0, -1, 0, 0], CLIP, SCREEN, [100, 50])).toBe(1);
  });

  it('reads y downwards, as the screen does', () => {
    expect(countWithin([0, 0.5, -1], CLIP, SCREEN, [100, 25], 1)).toBe(1);
    expect(countWithin([0, 0.5, -1], CLIP, SCREEN, [100, 75], 1)).toBe(0);
  });

  it('counts none with no matrix to place them by', () => {
    expect(countWithin([0, 0, -1], [], SCREEN, [100, 50])).toBe(0);
  });
});
