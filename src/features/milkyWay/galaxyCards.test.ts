import { describe, expect, it, vi } from 'vitest';

import file from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import type { CraftPictureSet } from '../../data/telescopePictures';
import { galaxyCard, type GalaxyGoes } from './galaxyCards';

function goes(): GalaxyGoes {
  return {
    goInside: vi.fn(),
    towardsCentre: vi.fn(),
    faceOn: vi.fn(),
    winds: vi.fn(),
    blackHoles: vi.fn(),
    closeUp: vi.fn(),
    visitHole: vi.fn(),
    solarSystem: vi.fn(),
    exoplanets: vi.fn(),
    pickArm: vi.fn(),
  };
}

const PICTURES: CraftPictureSet = {
  heading: 'The evidence, in pictures',
  source: 'ESO',
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  pictures: [
    {
      title: 'The shadow of Sagittarius A*',
      released: '12 May 2022',
      about: 'A ring.',
      alt: 'An orange ring.',
      credit: 'EHT Collaboration',
      page: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
      thumb: '/pictures/eso/eso2208-eht-mwa-thumb.webp',
      large: '/pictures/eso/eso2208-eht-mwa.webp',
      width: 1280,
      height: 1280,
    },
  ],
};

describe('the Galaxy’s cards', () => {
  it('compares the V616 gas stream with each other pair in both directions', () => {
    const go = goes();
    const card = (key: string) =>
      galaxyCard(key, undefined, go, file.holes as readonly BlackHole[]);
    const stream = card('v616-mon');
    expect(card('cygnus-x1')?.related?.[0]?.explain).toContain('wind');
    expect(card('gaia-bh1')?.related?.[0]?.explain).toContain('bending the light');
    for (const key of ['gaia-bh1', 'xte-j1118', 'cygnus-x1']) {
      const pair = card(key);
      if (!pair || !stream) throw new Error('Missing pair');
      stream.related?.find((step) => step.label.includes(pair.title))?.run();
      expect(go.visitHole).toHaveBeenLastCalledWith(key);
      pair.related?.find((step) => step.label.includes(stream.title))?.run();
      expect(go.visitHole).toHaveBeenLastCalledWith('v616-mon');
    }
    expect(go.visitHole).toHaveBeenCalledTimes(6);
    expect(go.closeUp).not.toHaveBeenCalled();
  });

  it('gives Sagittarius A* its evidence: its mass, distance, the stars round it and its shadow', () => {
    const go = goes();
    const card = galaxyCard('centre', PICTURES, go);
    expect(card?.title).toBe('Sagittarius A*, the Milky Way’s black hole');
    const facts = Object.fromEntries(card?.facts ?? []);
    expect(facts['How far']).toMatch(/^26,700 light-years from the Sun: 8,178 parsecs/);
    expect(facts['How we know']).toMatch(/S2 goes round once every 16 years/);
    expect(facts['Event horizon']).toContain('24 million km');
    expect(facts['Its shadow']).toMatch(/Event Horizon Telescope/);
    expect(card?.image).toEqual({
      page: 'https://www.eso.org/public/images/eso2208-eht-mwa/',
      large: '/pictures/eso/eso2208-eht-mwa.webp',
      src: '/pictures/eso/eso2208-eht-mwa-thumb.webp',
      alt: 'An orange ring.',
      credit: 'EHT Collaboration',
    });
    expect(card?.pictures).toBe(PICTURES);
    expect(card?.links.map((link) => link.href)).toContain(
      'https://doi.org/10.3847/2041-8213/ac6674',
    );
    for (const step of card?.related ?? []) step.run();
    expect(go.goInside).toHaveBeenCalled();
    expect(go.goInside).toHaveBeenCalledWith('eht');
    expect(go.towardsCentre).toHaveBeenCalled();
    expect(go.faceOn).toHaveBeenCalled();
    expect(go.winds).toHaveBeenCalled();
  });

  it('shows the black hole’s card without pictures when they did not load', () => {
    const card = galaxyCard('centre', undefined, goes());
    expect(card?.image).toBeUndefined();
    expect(card?.pictures).toBeUndefined();
  });

  it('gives the Sun its place, its height and its way round, and the way back', () => {
    const go = goes();
    const card = galaxyCard('sun', undefined, go);
    const facts = Object.fromEntries(card?.facts ?? []);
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
    const norma = galaxyCard('norma', undefined, go);
    expect(norma?.title).toBe('Norma arm');
    const facts = Object.fromEntries(norma?.facts ?? []);
    expect(facts['Where']).toMatch(/^From [\d,]+ to [\d,]+ light-years from the centre/);
    expect(facts['Seen edge on']).toMatch(/longitude 327\.5°/);
    expect(facts['How it turns']).toMatch(/once in about 218 million years/);
    norma?.related?.[0]?.run();
    expect(go.pickArm).toHaveBeenCalledWith('norma');
    // An arm the parallaxes cover has no tangency of its own.
    const local = galaxyCard('local', undefined, go);
    expect(Object.fromEntries(local?.facts ?? [])['Seen edge on']).toBeUndefined();
  });

  it('explains the magnetar and links to the evidence', () => {
    const source = galaxyCard('flare', undefined, goes());
    expect(source?.title).toBe('SGR 1806−20');
    expect(source?.links).toHaveLength(3);
  });

  it('gives Omega Centauri its own card: disputed, with no way in and no ring', () => {
    const go = goes();
    const card = galaxyCard('omega-centauri', undefined, go);
    expect(card?.title).toBe('Omega Centauri: a middleweight black hole?');
    expect(card?.note).toContain('no mark of its own');
    const steps = card?.related ?? [];
    expect(steps.map(({ label }) => label)).not.toContain('Go in to the black hole');
    steps[0]?.run();
    expect(go.visitHole).toHaveBeenCalledWith('omega-centauri-bh2');
    expect(go.closeUp).not.toHaveBeenCalled();
  });

  it('has no card for a key it does not know', () => {
    expect(galaxyCard('nowhere', undefined, goes())).toBeNull();
  });
});
