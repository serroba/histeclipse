// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import countries from '../../../../public/data/extraction/minerals-by-country.json';
import world from '../../../../public/data/extraction/minerals.json';
import type { MetalId } from '../../../data/metals';
import type { MetalLights } from '../../../state/slices/extraction';
import type { Minerals, MineralsByCountry } from './model';
import { metalSources } from './sources';

const minerals = world as unknown as Minerals;
const byCountry = countries as unknown as MineralsByCountry;

/** A metal's card as text: what it counts, then each fact under its name. */
function card(
  id: MetalId,
  known: MineralsByCountry | null = byCountry,
  side: MetalLights = 'countries',
) {
  const { title, guide, facts, links } = metalSources(id, minerals, known, side);
  return {
    title,
    counts: (guide ?? []).map((each) => each.textContent).join(' '),
    fact: (name: string) => String(facts.find(([of]) => of === name)?.[1]),
    hrefs: links.map(({ href }) => href),
  };
}

describe('a metal’s sources, on its card (#2075)', () => {
  it('say steel is made, from 1943, its mines iron’s and its cube taken as iron', () => {
    const steel = card('steel');
    expect(steel.title).toBe('Steel: sources');
    expect(steel.counts).toContain('It is not metal mined.');
    expect(steel.fact('The halo')).toMatch(/^The world’s, from 1943 to 2025\./);
    expect(steel.fact('The white points')).toMatch(/^Iron mines that report/);
    expect(steel.fact('The cube')).toContain('since 1943');
    expect(steel.fact('The cube')).toContain('iron’s density, 7.874 tonnes a cubic metre');
  });

  it('give each other metal its own density, and aluminium the mines of its ore', () => {
    expect(card('aluminium').fact('The white points')).toMatch(/^Mines that dig aluminium’s ore/);
    expect(card('gold').fact('The cube')).toContain('solid gold, 19.32 tonnes a cubic metre');
    expect(card('gold').fact('The white points')).toMatch(/^Gold mines that report/);
  });

  it('say which mines are named, and that they are not the world’s largest (#2078)', () => {
    const copper = card('copper').fact('The white points');
    expect(copper).toContain('The eight that reported the most ore in any one year are named');
    expect(copper).toContain('Escondida and Grasberg report their copper and not their ore');
    const gold = card('gold').fact('The white points');
    expect(gold).toContain('What counts as ore differs');
    expect(gold).not.toContain('Escondida');
  });

  it('say what stands beside the cubes, which of it is measured and which we chose', () => {
    const beside = card('copper').fact('Beside it');
    expect(beside).toContain('The Eiffel Tower, 330 m');
    expect(beside).toContain('sizes we chose');
    expect(card('copper').hrefs).toEqual(
      expect.arrayContaining([
        'https://doi.org/10.18434/T4D01F',
        expect.stringContaining('toureiffel.paris'),
      ]),
    );
  });

  it('name the lights’ years before the countries have loaded', () => {
    expect(card('nickel', null).fact('The lights')).toContain('in 2024 and 2025');
  });

  it('say of the mined land what it is, how well its years are known, and its terms (#2078)', () => {
    const land = card('copper', byCountry, 'land');
    expect(land.fact('The lights')).toMatch(/^Land cleared for mines of every kind, coal’s/);
    expect(land.fact('Close up')).toMatch(/^The outlines of the 2,610 mines .* does not grow\.$/);
    expect(land.fact('Their dates')).toContain('within five years for 67%');
    expect(land.fact('Green again')).toMatch(
      /not that the place is as it was.*791 km² and not 3,059/,
    );
    expect(land.fact('Sharing them')).toContain('CC BY-SA 4.0');
    expect(land.hrefs).toEqual(
      expect.arrayContaining([
        'https://doi.org/10.5281/zenodo.22922125',
        'https://doi.org/10.1594/PANGAEA.942325',
      ]),
    );
    expect(card('copper').hrefs).not.toContain('https://doi.org/10.5281/zenodo.22922125');
  });
});
