import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { apparitionAt, loadComets, type Comet } from '../../astro/comets';
import { cometCard } from './card';
import { tailAu } from './look';
import { sceneComets } from './sceneComets';

const text = readFileSync('public/data/comets.json', 'utf8');
const comets = await loadComets('x', () => Promise.resolve(new Response(text)));
const byKey = (key: string): Comet => {
  const comet = comets.find((each) => each.key === key);
  if (comet === undefined) throw new Error(key);
  return comet;
};
const AU = 149_597_870.7;
/** 9 February 1986, Halley's comet at perihelion. */
const HALLEY_1986 = 2446470.5;

describe('the comets as drawn (#1329)', () => {
  it('Given a comet’s distance from the Sun, Then its tail: none far out, longer near, capped', () => {
    expect(tailAu(5)).toBe(0);
    expect(tailAu(3)).toBe(0);
    expect(tailAu(2)).toBeCloseTo(0.0625, 9);
    expect(tailAu(1)).toBeCloseTo(0.25, 9);
    expect(tailAu(0.3)).toBe(0.6);
  });

  it('Given early 1986, Then Halley’s comet is drawn, its tail pointing away from the Sun', () => {
    const earth = [AU * -0.8, AU * 0.55, AU * 0.24] as const;
    const placed = sceneComets(comets, HALLEY_1986, earth);
    const halley = placed.find((each) => each.key === 'halley');
    expect(halley).toBeDefined();
    if (halley === undefined) return;
    const fromSun = halley.km.map((value, k) => value + (earth[k] ?? 0));
    const tail = halley.tailKm.map((value, k) => value - (halley.km[k] ?? 0));
    // Straight away from the Sun, and some 0.6 AU long so near it.
    const along = fromSun.reduce((sum, value, k) => sum + value * (tail[k] ?? 0), 0);
    expect(along / Math.hypot(...fromSun) / Math.hypot(...tail)).toBeCloseTo(1, 9);
    expect(Math.hypot(...tail) / AU).toBeCloseTo(0.6, 2);
  });

  it('Given a moment no return of a comet covers, Then it is not drawn', () => {
    const placed = sceneComets(comets, 2_300_000, [0, 0, 0]);
    expect(placed.some((each) => each.key === 'encke')).toBe(false);
  });

  it('Given Halley’s card at its 1986 return, Then it tells of that return and how sure it is', () => {
    const halley = byKey('halley');
    const apparition = apparitionAt(halley, HALLEY_1986);
    expect(apparition).not.toBeNull();
    if (apparition === null) return;
    const card = cometCard(halley, apparition, HALLEY_1986 - 30);
    const facts = new Map(card.facts);
    expect(card.title).toBe('Halley');
    expect(card.facts[0]?.[0]).toBe('What');
    expect(facts.get('Kind')).toBe('Periodic comet, 1P/Halley');
    expect(facts.get('This return')).toMatch(
      /^Nearest the Sun on 9 Feb 1986 CE, 0\.59 AU from the Sun$/,
    );
    expect(facts.get('Orbit')).toMatch(
      /^Once round every 7\d\.\d years · 30 returns JPL has an orbit for$/,
    );
    expect(facts.get('Where')).toMatch(/^Within \d+\.\d° of JPL’s place on this return/);
    expect(card.links[0]?.href).toContain('sstr=1P%2FHalley');
  });

  it('Given Halley’s return of 2061, Then its card says it is predicted', () => {
    const halley = byKey('halley');
    const next = halley.apparitions.find((a) => a.predicted === true);
    expect(next).toBeDefined();
    if (next === undefined) return;
    const facts = new Map(cometCard(halley, next, next.perihelionJdTT - 100).facts);
    expect(facts.get('This return')).toMatch(/^To be nearest the Sun on \d+ Jul 2061/);
    expect(facts.get('Where')).toMatch(/^Predicted/);
  });

  it('Given a comet passing once on an open orbit, Then its card says it will not come back', () => {
    const atlas = byKey('tsuchinshan-atlas');
    const apparition = atlas.apparitions[0];
    expect(apparition?.eccentricity).toBeGreaterThan(1);
    if (apparition === undefined) return;
    const facts = new Map(cometCard(atlas, apparition, apparition.perihelionJdTT + 10).facts);
    expect(facts.get('Kind')).toMatch(/may never come back$/);
    expect(facts.has('Orbit')).toBe(false);
    expect(facts.get('This return')).toMatch(/^Was nearest the Sun on \d+ (Sep|Oct) 2024/);
  });

  /** What the card tells of a comet's only return here, on the day it was nearest the Sun. */
  const factsOf = (comet: Comet): ReadonlyMap<string, string> => {
    const [apparition] = comet.apparitions;
    if (apparition === undefined) throw new Error(comet.key);
    return new Map(cometCard(comet, apparition, apparition.perihelionJdTT).facts);
  };

  it('Given a comet that grazed the Sun, Then how near is told finely, and its long lap in whole years', () => {
    const facts = factsOf(byKey('great-march-1843'));
    expect(facts.get('Kind')).toBe('Long-period comet, C/1843 D1');
    expect(facts.get('This return')).toBe(
      'Was nearest the Sun on 27 Feb 1843 CE, 0.0055 AU from the Sun',
    );
    // Not periodic, so no count of the returns seen.
    expect(facts.get('Orbit')).toBe('Once round every 515 years');
  });

  it('Given a lap of thousands of years, Then the card gives no figure for it', () => {
    const facts = factsOf(byKey('hale-bopp'));
    expect(facts.get('Kind')).toBe('Long-period comet, C/1995 O1');
    expect(facts.has('Orbit')).toBe(false);
  });

  it('Given a comet nothing is written of, Then its card leaves that out and links to JPL alone', () => {
    const comet = { ...byKey('halley'), key: 'unwritten' };
    const [apparition] = comet.apparitions;
    if (apparition === undefined) throw new Error('no return');
    const card = cometCard(comet, apparition, apparition.perihelionJdTT);
    expect(card.facts[0]?.[1]).toMatch(/comet/i);
    expect(new Map(card.facts).has('Kind')).toBe(false);
    expect(card.links.map(({ label }) => label)).toEqual(['JPL Small-Body Database']);
  });
});
