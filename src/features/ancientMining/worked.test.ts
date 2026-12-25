import { readFileSync } from 'node:fs';

import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import { RomanMinesSchema, type RomanMine } from '../../data/romanMines';
import { mineCard } from './mineCard';
import { mineNear } from './near';
import {
  between,
  countIn,
  GROUPS,
  grouped,
  minesBrief,
  minesLight,
  minesSaid,
  namedIn,
  workingIn,
} from './worked';

const file = v.parse(
  RomanMinesSchema,
  JSON.parse(readFileSync('public/data/roman-mines.json', 'utf8')),
);

type Years = readonly [number | null, number | null, number | null, number | null];
const mine = (years: Years, metals: number[] = [], name = 'A mine'): RomanMine => [
  40,
  -6,
  name,
  'Spain',
  metals,
  ...years,
];
const small = { metals: ['gold', 'silver', 'lead', 'copper', 'tin'] };

describe('when a Roman mine was at work', () => {
  it('is sure between the latest it can have opened and the earliest it can have closed', () => {
    const dated = mine([10, 50, 150, 200]);
    const said = [9, 10, 49, 50, 150, 151, 200, 201].map((year) => workingIn(dated, year));
    expect(said).toEqual([
      null,
      'perhaps',
      'perhaps',
      'surely',
      'surely',
      'perhaps',
      'perhaps',
      null,
    ]);
  });

  it('is never sure where its dates are as wide as the time it can have worked', () => {
    expect(workingIn(mine([106, 271, 106, 271]), 200)).toBe('perhaps');
  });

  it('runs to the Empire’s end where no end is known, or past it if it opened or closed later', () => {
    expect(workingIn(mine([-99, null, 200, null]), 476)).toBe('perhaps');
    expect(workingIn(mine([-99, null, 200, null]), 477)).toBeNull();
    expect(workingIn(mine([106, 271, 600, null]), 600)).toBe('surely');
    expect(workingIn(mine([500, null, null, null]), 500)).toBe('perhaps');
  });

  it('is not known for a mine with no years, which shows through the Empire’s', () => {
    const undated = mine([null, null, null, null]);
    const said = [-27, -26, 476, 477].map((year) => workingIn(undated, year));
    expect(said).toEqual([null, 'undated', 'undated', null]);
  });

  it('sets how bright each is: surest brightest, and none when it was not at work', () => {
    const [sure, perhaps, undated, gone] = minesLight(
      [
        mine([10, 50, 150, 200]),
        mine([10, 120, 150, 200]),
        mine([null, null, null, null]),
        mine([-300, -200, -100, -50]),
      ],
      100,
    );
    expect(sure).toBeGreaterThan(perhaps ?? 1);
    expect(perhaps).toBeGreaterThan(undated ?? 1);
    expect(undated).toBeGreaterThan(0);
    expect(gone).toBe(0);
  });
});

describe('what the mines dug', () => {
  it('gives each one colour: gold, silver or lead, copper, then the rest', () => {
    const none: Years = [null, null, null, null];
    const mines = [[0, 3], [3, 2], [3, 4], [4], []].map((metals) => mine(none, metals));
    const by = grouped({ ...file, ...small, mines });
    expect(GROUPS.map((group) => by[group].map((each) => mines.indexOf(each)))).toEqual([
      [0],
      [1],
      [2],
      [3, 4],
    ]);
  });
});

describe('what is said of a year', () => {
  it('counts the dated mines, those surely at work, and those with no date', () => {
    const counts = countIn(file, 110);
    expect(counts.undated).toBe(1149);
    expect(minesSaid(counts, 110)).toBe(
      `${String(counts.surely + counts.perhaps)} mines dated to 110 CE, ${String(counts.surely)} of them surely at work. 1,149 more have no date: they show faint through the Empire’s years, 27 BCE to 476 CE.`,
    );
    expect(minesBrief(counts, 110)?.short).toMatch(/^\d+ mines, 1,149 undated$/);
    expect(minesBrief(counts, 110)?.full).toContain('Oxford’s database of Roman mines');
  });

  it('counts only the dated ones outside the Empire’s years', () => {
    const counts = { surely: 1, perhaps: 0, undated: 0 };
    expect(minesSaid(counts, -299)).toBe('1 mine dated to 300 BCE, 1 of them surely at work.');
    expect(minesBrief(counts, -299)?.short).toBe('1 mine');
  });

  it('says so when no mine is dated to the year, or none is known at all', () => {
    expect(minesSaid({ surely: 0, perhaps: 0, undated: 2 }, 100)).toContain(
      'No mine is dated to 100 CE.',
    );
    expect(minesSaid(countIn(file, 1500), 1500)).toBe('No Roman mine is known in 1500 CE.');
    expect(minesBrief(countIn(file, 1500), 1500)).toBeNull();
  });

  it('names the well-known mines of the year', () => {
    const named = namedIn(file, 150).map(({ label }) => label);
    expect(named.slice(0, 3)).toEqual(['Las Médulas', 'Riotinto', 'Roşia Montană']);
    expect(named).toHaveLength(10);
    expect(namedIn(file, 550).map(({ label }) => label)).toEqual(['Srebrenica', 'Faynan']);
  });
});

describe('a mine’s card', () => {
  const card = (name: string) => {
    const found = file.mines.find((each) => each[2] === name);
    if (found === undefined) throw new Error(`no mine ${name}`);
    return mineCard(file, found);
  };

  it('gives its metals, its years as Oxford has them, and whose they are', () => {
    const { title, facts, links, note } = card('Las Médulas');
    expect(title).toBe('Las Médulas');
    expect(facts).toEqual([
      ['What it is', 'A Roman mine in today’s Spain'],
      ['Dug for', 'gold'],
      ['Opened', 'between 1 CE and 225 CE'],
      ['Closed', 'between 50 CE and 250 CE'],
    ]);
    expect(links[0]?.href).toBe('https://oxrep.site.ox.ac.uk/mines-database');
    expect(note).toContain('(oxrepMines2025)');
  });

  it('says when no years are known, and lists several metals in words', () => {
    expect(card('Aljustrel').facts.slice(1)).toEqual([
      ['Dug for', 'silver, copper and iron'],
      ['Worked', 'in Roman times; no years are known'],
    ]);
    expect(mineCard(file, mine([null, null, null, null])).facts[1]).toEqual([
      'Dug for',
      'not said',
    ]);
  });

  it('words a date by what is known of it', () => {
    expect(between(null, null)).toBe('not known');
    expect(between(null, 50)).toBe('by 50 CE');
    expect(between(-99, null)).toBe('not before 100 BCE');
    expect(between(43, 43)).toBe('43 CE');
  });
});

describe('the mine nearest a place', () => {
  it('is named with how far it is, its metals and its years, and how many more are near', () => {
    const near = mineNear(file, { latitude: 37.7, longitude: -6.6 }, 150);
    expect(near?.text).toMatch(
      /^The nearest Roman mine is .+ km away, dug for .+\(.+\)\. \d+ more within 60 km\.$/,
    );
    expect(near?.why).toBe('ancientMining');
  });

  it('gives a dated mine’s years, and leaves out metals that are not known', () => {
    const only = { ...file, mines: [mine([10, 50, 150, 200])] };
    expect(mineNear(only, { latitude: 40, longitude: -6 }, 100)?.text).toBe(
      'The nearest Roman mine is A mine, 0 km away (opened: between 10 CE and 50 CE; closed: between 150 CE and 200 CE).',
    );
  });

  it('is nothing far from every mine, or in a year when none near was at work', () => {
    expect(mineNear(file, { latitude: 0, longitude: -140 }, 150)).toBeNull();
    expect(mineNear(file, { latitude: 37.7, longitude: -6.6 }, 1500)).toBeNull();
  });
});
