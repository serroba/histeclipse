import { describe, expect, it } from 'vitest';

import { MILKY_WAY_DISTANCE } from '../../state/viewState';
import { galaxyNames } from './galaxyPlacement';
import {
  haloShown,
  knownAt,
  namedUnder,
  starlight,
  topicAt,
  WHOLE_FROM,
  type TopicShown,
} from './topicLight';

const named = (topic: TopicShown | null) =>
  galaxyNames(0, true)
    .filter(({ key }) => namedUnder(topic, key))
    .map(({ name }) => name);

describe('one kind of thing at a time in the Galaxy (#2322)', () => {
  it('is in force while the Galaxy is seen as a whole: not among the stars, nor out beyond it', () => {
    expect(topicAt('arms', MILKY_WAY_DISTANCE)).toBe('arms');
    expect(topicAt('rest', MILKY_WAY_DISTANCE)).toBe('rest');
    expect(topicAt('arms', WHOLE_FROM)).toBeNull();
    expect(topicAt('arms', 1e15)).toBeNull();
    expect(topicAt(null, MILKY_WAY_DISTANCE)).toBeNull();
    expect(topicAt(undefined, MILKY_WAY_DISTANCE)).toBeNull();
  });

  it('names the Sun and the centre whatever is open, and its own kind beside them', () => {
    for (const topic of ['rest', 'nebulae', 'planets'] as const)
      expect(named(topic)).toEqual(['Sun', 'Sagittarius A*']);
    expect(named('black-holes')).toEqual([
      'Sun',
      'Sagittarius A*',
      'Gaia BH1',
      'Gaia BH3',
      'Cygnus X-1',
      'Omega Centauri',
    ]);
    expect(named('arms')).toHaveLength(9);
    expect(named('arms')).toContain('Perseus arm');
    expect(named('arms')).not.toContain('Gaia BH1');
    // On a wide screen, all of them.
    expect(named(null)).toHaveLength(13);
  });

  it('dims the rest, and nothing with none open or with Stars, the starlight itself', () => {
    for (const topic of [null, 'rest', 'stars'] as const)
      expect(starlight(topic)).toEqual({ old: 1, arms: 1 });
    expect(starlight('nebulae').old).toBeLessThan(1);
    expect(starlight('nebulae').arms).toBeLessThan(1);
    expect(starlight('arms').old).toBeLessThan(1);
    expect(starlight('arms').arms).toBe(1);
  });

  it('rings the stars with planets only while Planets is open, or on a wide screen', () => {
    expect(haloShown('planets')).toBe(true);
    for (const topic of ['rest', 'arms', 'nebulae', 'black-holes'] as const)
      expect(haloShown(topic)).toBe(false);
    // A wide screen has no row of topics: every kind is marked at once.
    expect(haloShown(null)).toBe(true);
  });

  it('by how we know it, leaves the other kinds’ colours to their own topics (#2339)', () => {
    const rest = { topic: 'rest', known: true } as const;
    expect(knownAt(rest)).toEqual({ topic: 'stars', known: true });
    // In starlight nothing changes, nor with a topic open, nor on a wide screen.
    const light = { topic: 'rest', known: false } as const;
    expect(knownAt(light)).toBe(light);
    const holes = { topic: 'black-holes', known: true } as const;
    expect(knownAt(holes)).toBe(holes);
    const wide = { topic: null, known: true } as const;
    expect(knownAt(wide)).toBe(wide);
    expect(knownAt(null)).toBeNull();
  });
});
