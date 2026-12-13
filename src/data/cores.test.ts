import * as v from 'valibot';
import { describe, expect, it } from 'vitest';

import served from '../../public/data/cores.json';
import {
  coresAt,
  CoresSchema,
  coresText,
  holdsMarker,
  loadCores,
  topYear,
  type Core,
  type Cores,
} from './cores';

const cores = v.parse(CoresSchema, served);

/** A core with what a test gives it. */
function core(extra: Partial<Core> = {}): Core {
  return {
    name: 'Lake Butrint',
    latitude: 39.78,
    longitude: 20.04,
    estimated: false,
    cored: 2012,
    setting: 'lake',
    peaks: {},
    events: [],
    releases: [],
    models: [],
    rate: null,
    paper: 0,
    ...extra,
  };
}

const PAPER = { authors: 'Morellon et al 2016', doi: '10.1/x', journal: 'QSR', year: 2016 };

function file(...each: Core[]): Cores {
  return { ...cores, papers: [PAPER], cores: each };
}

describe('the sediment cores (#1502)', () => {
  it('Given the served file, Then it holds to its contract and cites the study and the data by DOI', () => {
    expect(cores.cores.length).toBeGreaterThan(1200);
    expect(cores.papers.length).toBeGreaterThan(500);
    expect(cores.credit).toContain('doi:10.5194/essd-13-4951-2021');
    expect(cores.credit).toContain('doi:10.1594/PANGAEA.931493');
    expect(cores.sources).toEqual(['foucher2021', 'foucherCores']);
  });

  it('loads through its schema, and refuses a core naming a study not in the file', async () => {
    const fetchJson = () => Promise.resolve(new Response(JSON.stringify(served)));
    await expect(loadCores('/data/cores.json', fetchJson)).resolves.toEqual(cores);
    const bad = { ...cores, papers: [], cores: [core()] };
    expect(v.safeParse(CoresSchema, bad).success).toBe(false);
  });

  it('Given a core, Then its top is when it was cored, else when its study was published', () => {
    expect(topYear(file(core()), core())).toBe(2012);
    expect(topYear(file(core({ cored: null })), core({ cored: null }))).toBe(2016);
    expect(topYear(file(), core({ paper: 3, cored: null }))).toBe(0);
  });

  it('Given a year, Then the cores whose mud could hold it: within 150 years before each was cored', () => {
    const data = file(core(), core({ name: 'Old', cored: 1980 }));
    expect(coresAt(data, 2012).map((mark) => mark.core.name)).toEqual(['Lake Butrint']);
    expect(coresAt(data, 1900).map((mark) => mark.index)).toEqual([0, 1]);
    expect(coresAt(data, 1861).map((mark) => mark.core.name)).toEqual(['Old']);
    expect(coresAt(data, 1830)).toHaveLength(1);
    expect(coresAt(data, 1829)).toEqual([]);
    expect(coresAt(data, 2013)).toEqual([]);
    expect(coresAt(data, 1900)[0]?.point).toEqual({ latitude: 39.78, longitude: 20.04 });
  });

  it('Given a marker year, Then the cores that record its fallout mark it: by depth, or found', () => {
    const deep = core({ peaks: { '1963': 15.5 } });
    const found = core({ events: [1963, 1986] });
    const none = core();
    expect(holdsMarker(deep, '1963')).toBe(true);
    expect(holdsMarker(found, '1986')).toBe(true);
    expect(holdsMarker(none, '1963')).toBe(false);
    const marks = coresAt(file(deep, found, none), 1963);
    expect(marks.map((mark) => mark.peak)).toEqual(['1963', '1963', null]);
    expect(coresAt(file(deep), 1964)[0]?.peak).toBeNull();
  });

  it('says how many cores hold the year, and in a marker year how many mark it', () => {
    const data = file(core({ peaks: { '1963': 15.5 } }), core());
    expect(coresText(coresAt(data, 1900), 1900)).toBe(
      '2 sediment cores hold mud laid down in 1900, dated by lead-210 and caesium-137.',
    );
    expect(coresText(coresAt(data, 1963), 1963)).toBe(
      '2 sediment cores hold mud laid down in 1963, dated by lead-210 and caesium-137. In 1 of them, the caesium-137 of the peak of the bomb tests marks this year.',
    );
    expect(coresText(coresAt(file(core()), 1990), 1990)).toBe(
      '1 sediment core holds mud laid down in 1990, dated by lead-210 and caesium-137.',
    );
    expect(coresText([], 1700)).toBe(
      'No core here reaches back to 1700: lead-210 dates only the last 100 to 150 years of mud.',
    );
  });

  it('Given the served file in 1963, Then hundreds of cores mark the bomb-test peak', () => {
    const marks = coresAt(cores, 1963);
    expect(marks.filter((mark) => mark.peak === '1963').length).toBeGreaterThan(300);
  });
});
