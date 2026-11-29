import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadDwarfPlanets } from '../astro/dwarfPlanets';
import { SOURCES } from '../sources/registry';
import { DWARF_FACTS, dwarfAbout, dwarfLine } from './dwarfFacts';

const orbits = await loadDwarfPlanets('dwarf-planets.json', () =>
  Promise.resolve(new Response(readFileSync('public/data/dwarf-planets.json', 'utf8'))),
);

describe('what the bar says of a dwarf planet (#1329)', () => {
  it('Given Pluto, Then its line gives its size, its year, how far out, and how far off', () => {
    expect(dwarfLine('pluto', orbits.pluto, 31.9 * 149_597_870.7)).toBe(
      'A dwarf planet · 2,377 km across · goes round the Sun every 248 years, 39.5 AU out on average · 31.90 AU from Earth',
    );
  });

  it('Given Pluto, Then it says who found it and what it is known for, from sources listed', () => {
    expect(dwarfAbout('pluto')).toMatch(/^Pluto was found by Clyde Tombaugh/);
    expect(DWARF_FACTS.pluto.about).toContain('Sputnik Planitia');
    for (const key of DWARF_FACTS.pluto.sources) expect(Object.keys(SOURCES)).toContain(key);
  });
});
