import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import { centreWays, galaxyCard, type GalaxyGoes } from './galaxyCards';

function goes(): GalaxyGoes {
  return {
    goInside: vi.fn(),
    towardsCentre: vi.fn(),
    faceOn: vi.fn(),
    winds: vi.fn(),
    blackHoles: vi.fn(),
    visitHole: vi.fn(),
    solarSystem: vi.fn(),
    exoplanets: vi.fn(),
    pickArm: vi.fn(),
  };
}

describe('the Galaxy’s cards', () => {
  it('compares the V616 gas stream with each other pair in both directions', () => {
    const go = goes();
    const card = (key: string) => galaxyCard(key, go, file.holes as readonly BlackHole[]);
    const stream = card('v616-mon');
    expect(stream?.related?.[0]?.explain).toContain('wind');
    for (const key of ['gaia-bh1', 'xte-j1118', 'cygnus-x1']) {
      const pair = card(key);
      if (!pair || !stream) throw new Error('Missing pair');
      stream.related?.find((step) => step.label.includes(pair.title))?.run();
      expect(go.visitHole).toHaveBeenLastCalledWith(key);
      pair.related?.find((step) => step.label.includes(stream.title))?.run();
      expect(go.visitHole).toHaveBeenLastCalledWith('v616-mon');
    }
    expect(go.visitHole).toHaveBeenCalledTimes(6);
  });

  it('leads on from Sagittarius A* about the Galaxy, and has no card for it', () => {
    const go = goes();
    for (const step of centreWays(go)) step.run();
    for (const way of [go.faceOn, go.towardsCentre, go.winds, go.blackHoles])
      expect(way).toHaveBeenCalledOnce();
    expect(galaxyCard('centre', go)).toBeNull();
  });

  it('gives the Sun its place, its height and its way round, and the way back', () => {
    const go = goes();
    const card = galaxyCard('sun', go);
    const facts = Object.fromEntries(card?.facts ?? []);
    // Where it is comes first: what its story opens with.
    expect(card?.facts[0]?.[0]).toBe('Where');
    expect(facts['Where']).toMatch(/^26,600 light-years from the centre, in the Local arm/);
    expect(facts['Mass']).toBe('1 solar mass');
    expect(facts['Diameter']).toContain('1,391,400 km');
    expect(facts['Its way round']).toMatch(/^At 247 km\/s, once in about 203 million years/);
    card?.related?.[0]?.run();
    expect(go.solarSystem).toHaveBeenCalled();
    card?.related?.[1]?.run();
    expect(go.exoplanets).toHaveBeenCalled();
  });

  it('gives each arm where it runs, how it is traced and turns, and picks it on the map', () => {
    const go = goes();
    const norma = galaxyCard('norma', go);
    expect(norma?.title).toBe('Norma arm');
    const facts = Object.fromEntries(norma?.facts ?? []);
    expect(facts['Where']).toMatch(/^From [\d,]+ to [\d,]+ light-years from the centre/);
    expect(facts['Seen edge on']).toMatch(/longitude 327\.5°/);
    expect(facts['How it turns']).toMatch(/once in about 218 million years/);
    norma?.related?.[0]?.run();
    expect(go.pickArm).toHaveBeenCalledWith('norma');
    // An arm the parallaxes cover has no tangency of its own.
    const local = galaxyCard('local', go);
    expect(Object.fromEntries(local?.facts ?? [])['Seen edge on']).toBeUndefined();
  });

  it('explains the magnetar and links to the evidence', () => {
    const source = galaxyCard('flare', goes());
    expect(source?.title).toBe('SGR 1806−20');
    expect(source?.links).toHaveLength(3);
  });

  it('has no card for Omega Centauri, whose story is told in the view', () => {
    expect(galaxyCard('omega-centauri', goes())).toBeNull();
  });

  it('has no card for a key it does not know', () => {
    expect(galaxyCard('nowhere', goes())).toBeNull();
  });
});
