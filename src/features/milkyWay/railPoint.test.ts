import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, type ViewState } from '../../state/viewState';
import { pointTrack, type RailPoint } from '../../ui/pointTrack';
import { distanceText, railScale } from '../../ui/railScale';
import type { FigureInSpace } from './figureInSpace';
import { pointTeller, railPoint } from './railPoint';

const base = defaultViewState(new Date('2026-06-15T12:00:00Z'));
const toGalaxy = vi.fn();
const orion: FigureInSpace = {
  name: 'Orion',
  stars: [
    { hip: 1, position: [900, 0, 100], lightYears: 905, certainty: 'measured' },
    { hip: 2, position: [500, 100, 0], lightYears: 510, certainty: 'measured' },
  ] as unknown as FigureInSpace['stars'],
  segments: [],
};

/** The ruler's names and distances for a view, as the reader sees them. */
function ruler(state: Partial<ViewState>, figure: FigureInSpace | null = null) {
  const point = railPoint({ ...base, ...state }, figure, toGalaxy);
  if (point === null) return null;
  const scale = railScale('earth', 1.05, point.name);
  return pointTrack(point, scale).stops.map(({ label, distance }) => [
    label,
    distanceText(distance, scale).replace(` from ${point.name}`, ''),
  ]);
}

describe('what the ruler names round a point in space', () => {
  it('at the Galaxy’s centre: the black hole, S2’s pass, its stars, then the Galaxy', () => {
    const stops = [
      ['Black hole', '2.4 AU'],
      ['S2’s close pass', '549 AU'],
      ['Its stars', '5,000 AU'],
      ['Milky Way', '160,000 light-years'],
    ];
    expect(ruler({ centre: 'sgra' })).toEqual(stops);
    expect(ruler({ centre: 'eht' })).toEqual(stops);
  });

  it('at a black hole a star left, or a spiral arm: that, then the Galaxy', () => {
    expect(ruler({ galactic: 'flare' })).toEqual([
      ['SGR 1806−20', '2,500 light-years'],
      ['Milky Way', '160,000 light-years'],
    ]);
    expect(ruler({ galactic: 'gaia-bh1' })).toEqual([
      ['Gaia BH1', '2,500 light-years'],
      ['Milky Way', '160,000 light-years'],
    ]);
    expect(ruler({ galactic: 'perseus' })?.map(([label]) => label)).toEqual([
      'Perseus arm',
      'Milky Way',
    ]);
  });

  it('at Omega Centauri: the fast stars, the crowd, the cluster, then the Galaxy', () => {
    expect(ruler({ galactic: 'omega-centauri' })).toEqual([
      ['Fast stars', '0.9 light-years'],
      ['In the crowd', '6.9 light-years'],
      ['Star cluster', '85 light-years'],
      ['Milky Way', '160,000 light-years'],
    ]);
  });

  it('at a constellation, once found: its stars, and on to the universe', () => {
    expect(ruler({ constellation: 'Ori' })).toBeNull();
    expect(ruler({ constellation: 'Ori' }, orion)?.map(([label]) => label)).toEqual([
      'Orion',
      'Milky Way',
      'Local Group',
      'Virgo',
      'Cosmic web',
      'Observable universe',
    ]);
  });

  it('at another galaxy: nothing nearer than takes in both it and us', () => {
    const labels = (kind: 'galaxy' | 'famous', id: string) =>
      ruler({ close: { kind, id } })?.map(([label]) => label);
    expect(labels('galaxy', 'm31')?.slice(1)).toEqual([
      'Local Group',
      'Virgo',
      'Cosmic web',
      'Observable universe',
    ]);
    expect(labels('galaxy', 'm51')?.slice(1)).toEqual([
      'Virgo',
      'Cosmic web',
      'Observable universe',
    ]);
    expect(labels('famous', 'oj-287')?.[0]).toBe('OJ 287');
    expect(labels('famous', 'nothing-known')).toBeUndefined();
  });

  it('at M87: its black hole, the start of its jet, the jet, then the galaxy itself', () => {
    const stops = ruler({ close: { kind: 'galaxy', id: 'm87' } });
    expect(stops?.slice(0, 4).map(([label]) => label)).toEqual([
      'Black hole',
      'Start of the jet',
      'Jet',
      'Virgo A (M87)',
    ]);
    expect(stops?.[0]?.[1]).toMatch(/AU$/);
    expect(stops?.[2]?.[1]).toMatch(/light-years$/);
  });

  it('at a giant black hole: its stretches, each lit for as long as the story tells of it', () => {
    const close = { kind: 'famous', id: 'phoenix-a' } as const;
    const own = railPoint({ ...base, close }, null, toGalaxy)?.own ?? [];
    expect(own.map(({ label }) => label)).toEqual(['Black hole', 'Dust', 'Jets', 'Phoenix A']);
    expect(own[0]?.reached).toBe(0);
    for (const [k, { reached, distance }] of own.entries()) {
      expect(reached).toBeLessThan(distance);
      if (k > 0) expect(reached).toBeGreaterThan(own[k - 1]?.distance ?? Infinity);
    }
  });

  it('at a body: nothing, the rail has its own', () => {
    expect(ruler({})).toBeNull();
    expect(ruler({ focus: 'mars' })).toBeNull();
  });
});

it('tells the rail once for each point, and when the constellation is found', () => {
  const setPoint = vi.fn<(point: RailPoint | null) => void>();
  const tell = pointTeller({ setPoint }, toGalaxy);
  tell.figure(null);
  tell.state(base);
  expect(setPoint).not.toHaveBeenCalled();
  tell.state({ ...base, centre: 'sgra' });
  tell.state({ ...base, centre: 'eht' });
  expect(setPoint).toHaveBeenCalledTimes(1);
  tell.state({ ...base, constellation: 'Ori' });
  expect(setPoint).toHaveBeenLastCalledWith(null);
  tell.figure(orion);
  expect(setPoint.mock.lastCall?.[0]?.name).toBe('Orion');
  tell.state({ ...base, close: { kind: 'galaxy', id: 'm31' } });
  tell.state({ ...base, close: { kind: 'galaxy', id: 'm51' } });
  expect(setPoint.mock.lastCall?.[0]?.name).toContain('M51');
  tell.state({ ...base, close: { kind: 'galaxy', id: 'm87' } });
  expect(setPoint.mock.lastCall?.[0]?.name).toContain('M87');
  tell.figure(null);
  tell.state(base);
  expect(setPoint).toHaveBeenLastCalledWith(null);
});
