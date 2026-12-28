// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import record from '../../../public/data/great-acceleration.json';
import ahead from '../../../public/data/great-acceleration-paths.json';
import { HALO_CURVES, HALO_NAMES, type HaloCurveId } from '../../data/haloCurves';
import { ROUND_THE_EARTH } from './body';
import { fuelCurve } from './curve';
import { curveRows, listNote, SPARK, sparkLines } from './curveList';
import { curvePicker, type CurvePickerView } from './curvePicker';
import { greatCurve, type GreatCurve } from './greatCurve';
import { loadGreats } from './greats';
import { fuelSources, greatSources } from './sourcesCard';
import { testExtraction, testPaths } from './testExtraction';
import { testHost } from './testHost';

const greats = await loadGreats('/', (url) =>
  Promise.resolve(new Response(JSON.stringify(url.includes('paths') ? ahead : record))),
);
function great(id: 'gdp' | 'ch4' | 'population'): GreatCurve {
  const found = greats.get(id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
}
const co2 = fuelCurve(testExtraction(), testPaths());
const follows = { year: 2050, picked: 'SSP2-4.5' as const };

const own = {
  co2: '37.0 Gt a year',
  taken: '89 Gt in 2015',
  made: '1.5 trillion t',
  forcing: '+3.10 W/m²',
};

const view = (over: Partial<CurvePickerView> = {}): CurvePickerView => ({
  picked: 'co2',
  rows: curveRows(own, greats, 2025, null),
  note: listNote(co2, 1754, null),
  sparks: new Map([['co2', sparkLines(co2)]]),
  ...over,
});

let phone = false;
let turned: () => void = () => undefined;

beforeEach(() => {
  phone = false;
  vi.stubGlobal('matchMedia', () => ({
    get matches() {
      return phone;
    },
    addEventListener: (_: string, told: () => void) => {
      turned = told;
    },
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

function picker() {
  const globe = testHost();
  document.body.append(globe.container);
  const pick = vi.fn();
  const sources = vi.fn();
  const layer = curvePicker(ROUND_THE_EARTH, { pick, sources }, (row) => {
    document.body.append(row);
  })(globe.host);
  const list = () => document.querySelector<HTMLElement>('[data-testid="halo-list"]');
  const chips = () => document.querySelector<HTMLElement>('[data-testid="halo-chips"]');
  const pressed = (root: HTMLElement | null) =>
    [...(root?.querySelectorAll<HTMLElement>('[aria-pressed="true"]') ?? [])].map(
      (button) => button.dataset['curve'],
    );
  return { layer, pick, sources, list, chips, pressed };
}

describe('picking what the halo carries (#2184)', () => {
  it('beside the globe, lists every curve with its shape and value, and picks one', () => {
    const { layer, pick, sources, list, chips, pressed } = picker();
    expect([list()?.hidden, chips()?.hidden]).toEqual([true, true]);
    layer.update(view());
    expect([list()?.hidden, chips()?.hidden]).toEqual([false, true]);
    const rows = [...(list()?.querySelectorAll('[data-curve]') ?? [])];
    expect(rows.map((row) => row.firstChild?.textContent)).toEqual(
      HALO_CURVES.map((id) => HALO_NAMES[id]),
    );
    expect(rows[0]?.querySelector('.halo-value')?.textContent).toBe('37.0 Gt a year');
    // Two paths in their colours, the record over them.
    expect(rows[0]?.querySelectorAll('path')).toHaveLength(3);
    expect(rows[0]?.querySelector('path:last-child')?.getAttribute('class')).toBe('is-record');
    expect(pressed(list())).toEqual(['co2']);
    (rows[3] as HTMLElement).click();
    expect(pick).toHaveBeenCalledWith('forcing');
    list()?.querySelector<HTMLElement>('.halo-sources')?.click();
    expect(sources).toHaveBeenCalledTimes(1);
  });

  it('offers another way to see what is picked, only while it is there to take (#2075)', () => {
    const globe = testHost();
    document.body.append(globe.container);
    const open = vi.fn();
    const layer = curvePicker(
      ROUND_THE_EARTH,
      { pick: vi.fn(), sources: vi.fn(), door: { label: 'As a cube', open } },
      () => undefined,
    )(globe.host);
    const door = () => document.querySelector<HTMLElement>('.halo-door');
    layer.update(view({ door: true }));
    expect([door()?.textContent, door()?.hidden]).toEqual(['As a cube', false]);
    door()?.click();
    expect(open).toHaveBeenCalledTimes(1);
    layer.update(view());
    expect(door()?.hidden).toBe(true);
  });

  it('draws the small shapes again only when they change', () => {
    const { layer, list } = picker();
    const first = view();
    layer.update(first);
    const drawn = list()?.querySelector('svg');
    layer.update({ ...first, note: 'Another year' });
    expect(list()?.querySelector('svg')).toBe(drawn);
    expect(list()?.textContent).toContain('Another year');
    layer.update(view());
    expect(list()?.querySelector('svg')).not.toBe(drawn);
  });

  it('on a phone, is a row of buttons instead, and swaps when the screen turns', () => {
    phone = true;
    const { layer, pick, list, chips, pressed } = picker();
    layer.update(view({ picked: 'ch4' }));
    expect([list()?.hidden, chips()?.hidden]).toEqual([true, false]);
    expect(pressed(chips())).toEqual(['ch4']);
    chips()?.querySelector<HTMLElement>('[data-curve="gdp"]')?.click();
    expect(pick).toHaveBeenCalledWith('gdp');
    // What the bands are stands over the row, only for a curve that says so (#2062).
    const bands = () => document.querySelector<HTMLElement>('.halo-bands');
    expect(bands()?.hidden).toBe(true);
    layer.update(view({ picked: 'forcing', bands: [{ name: 'Aerosols', colour: 'rgb(1 2 3)' }] }));
    expect([bands()?.hidden, bands()?.textContent]).toEqual([false, 'Aerosols']);
    const go = vi.fn();
    const evidence = 'Methane scenario 2050 · fuel burned 2025';
    layer.update(view({ picked: 'ch4', evidence, returnTo: { label: 'Go to 2025', go } }));
    const line = document.querySelector<HTMLElement>('.ways-legend.halo-evidence');
    expect(line?.hidden).toBe(false);
    expect(line?.textContent).toContain('fuel burned 2025');
    const back = line?.querySelector('button');
    back?.focus();
    back?.click();
    expect(go).toHaveBeenCalledOnce();
    layer.update(view({ picked: 'ch4', evidence: 'Methane 2025 · fuel burned 2025' }));
    expect(back?.hidden).toBe(true);
    expect(document.activeElement).toBe(chips()?.querySelector('[data-curve="ch4"]'));
    phone = false;
    turned();
    expect([list()?.hidden, chips()?.hidden]).toEqual([false, true]);
    expect(pressed(list())).toEqual(['ch4']);
    expect(line?.hidden).toBe(true);
    expect(list()?.querySelector('.halo-evidence')?.textContent).toContain('Methane 2025');
    layer.update(null);
    expect(bands()?.hidden).toBe(true);
    expect([list()?.hidden, chips()?.hidden]).toEqual([true, true]);
    layer.dispose?.();
    expect([list(), chips(), bands()]).toEqual([null, null, null]);
  });
});

describe('the list of curves (#2184)', () => {
  it('shows a dash before a record starts, and nothing for a curve not yet loaded', () => {
    const values = (rows: ReturnType<typeof curveRows>) => rows.map(({ value }) => value);
    expect(values(curveRows(own, greats, 1800, null))[6]).toBe('–');
    expect(values(curveRows(own, new Map(), 1800, null))).toEqual([
      own.co2,
      own.taken,
      own.made,
      own.forcing,
      ...['', '', '', '', '', ''],
    ]);
  });

  it('keeps each small shape inside its drawing, below zero included', () => {
    const shapes = [co2, greatCurve('ch4', great('ch4'), null)].map(sparkLines);
    for (const { d } of shapes.flat()) {
      const points = d.slice(1).split('L');
      for (const point of points) {
        const [x = -1, y = -1] = point.split(' ').map(Number);
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(SPARK.width);
        expect(y).toBeGreaterThanOrEqual(1.5);
        expect(y).toBeLessThanOrEqual(SPARK.height - 1.5);
      }
    }
  });

  it('says whose year it is, and where the band starts', () => {
    const people = greatCurve('population', great('population'), null);
    const methane = greatCurve('ch4', great('ch4'), 'SSP2-4.5');
    expect(listNote(people, 1990, null)).toBe('1990, from the record. The band starts from zero.');
    expect(listNote(methane, 2050, follows)).toBe(
      '2050, Intermediate path: a scenario, not a forecast. The band shows the rise since 1750.',
    );
    expect(listNote(co2, 1754, null)).toBe('1754, from the record. The band starts from zero.');
  });
});

describe('the lights’ switch (#2077)', () => {
  function switched() {
    const globe = testHost();
    document.body.append(globe.container);
    const pick = vi.fn();
    const rows: HTMLElement[] = [];
    const layer = curvePicker<HaloCurveId>(
      ROUND_THE_EARTH,
      {
        pick: vi.fn(),
        sources: vi.fn(),
        lights: {
          title: 'Lights: fuel',
          sides: [
            { id: 'burned', name: 'Burned', chip: 'Lights: fuel burned' },
            { id: 'dug', name: 'Dug up', chip: 'Lights: fuel dug up' },
            { id: 'wells', name: 'Wells', chip: 'Lights: oil and gas wells' },
            { id: 'places', name: 'Gas fires', chip: 'Lights: gas fires' },
          ],
          pick,
        },
      },
      (row) => {
        rows.push(row);
        document.body.append(row);
      },
    )(globe.host);
    return { layer, pick };
  }

  it('has every side on the list, the one on pressed, and names the lights’ colours', () => {
    const { layer, pick } = switched();
    const side = (id: string) => document.querySelector<HTMLElement>(`[data-side="${id}"]`);
    layer.update(view({ side: 'dug', key: [{ name: 'coal', colour: 'red' }] }));
    expect(side('dug')?.getAttribute('aria-pressed')).toBe('true');
    expect(side('burned')?.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.halo-key')?.textContent).toBe('coal');
    side('burned')?.click();
    expect(pick).toHaveBeenLastCalledWith('burned');
    layer.update(view({ side: 'burned' }));
    expect(document.querySelector('.halo-key')?.textContent).toBe('');
    const lights = document.querySelector<HTMLElement>('.halo-lights');
    expect(lights?.hidden).toBe(false);
    // The metals' cubes stand nowhere on Earth: no lights to switch (#2078).
    layer.update(view());
    expect(lights?.hidden).toBe(true);
  });

  it('is one button on a phone, which says the side on and turns to the next', () => {
    phone = true;
    const { layer, pick } = switched();
    layer.update(view({ side: 'burned' }));
    const chip = document.querySelector<HTMLElement>('.halo-lights-chip');
    expect(chip?.textContent).toBe('Lights: fuel burned');
    chip?.click();
    expect(pick).toHaveBeenLastCalledWith('dug');
    layer.update(view({ side: 'dug' }));
    expect(chip?.textContent).toBe('Lights: fuel dug up');
    chip?.click();
    expect(pick).toHaveBeenLastCalledWith('wells');
    layer.update(view({ side: 'wells' }));
    expect(chip?.textContent).toBe('Lights: oil and gas wells');
    chip?.click();
    expect(pick).toHaveBeenLastCalledWith('places');
    layer.update(view({ side: 'places' }));
    expect(chip?.textContent).toBe('Lights: gas fires');
    chip?.click();
    expect(pick).toHaveBeenLastCalledWith('burned');
    layer.update(view());
    expect([chip?.textContent, chip?.hidden]).toEqual(['', true]);
  });
});

describe('where a curve comes from (#2184)', () => {
  it('has the record’s sources and the paths’, and says how the two meet', () => {
    const card = greatSources('ch4', great('ch4'), 'burned');
    expect(card.title).toBe('Methane: sources');
    expect(card.facts.map(([name]) => name)).toEqual([
      'The record',
      'The paths',
      'How they compare',
    ]);
    const links = card.links.map(({ href }) => href);
    expect(links.length).toBeGreaterThan(2);
    expect(new Set(links).size).toBe(links.length);
    expect(greatSources('population', great('population'), 'burned').guide).toHaveLength(1);
    expect(fuelSources('burned').links).toHaveLength(4);
  });

  it('adds where the lights come from while they show who digs the fuel up (#2077)', () => {
    for (const card of [fuelSources('dug'), greatSources('ch4', great('ch4'), 'dug')]) {
      const lights = card.facts.find(([name]) => name === 'The lights')?.[1];
      expect(lights).toContain('CC BY-SA 3.0');
      const names = card.links.map(({ label }) => label).join(' ');
      expect(names).toContain('Shift Data Portal');
      expect(names).toContain('Energy Information Administration');
    }
  });

  it('credits the fields and mines, and says what the lists leave out (#2077)', () => {
    const { facts, links } = fuelSources('fields');
    const said = JSON.stringify(facts);
    expect(said).toContain('as Global Energy Monitor lists them');
    expect(said).toContain('CC BY 4.0');
    expect(said).toContain('have no known opening year');
    expect(links.map(({ label }) => label)).toEqual(
      expect.arrayContaining([
        'Global Oil and Gas Extraction Tracker, March 2026, Global Energy Monitor',
        'Global Coal Mine Tracker, August 2026, Global Energy Monitor',
      ]),
    );
  });

  it('credits the flares, their licence and their gaps while the lights are gas fires (#2077)', () => {
    for (const card of [fuelSources('places'), greatSources('ch4', great('ch4'), 'places')]) {
      const lights = card.facts.find(([name]) => name === 'The lights')?.[1];
      expect(lights).toContain('CC BY-NC 4.0');
      expect(card.links.map(({ href }) => href)).toContain(
        'https://doi.org/10.5281/zenodo.23091822',
      );
    }
  });

  it('credits the wells, and says what their dates and gaps are (#2077)', () => {
    for (const card of [fuelSources('wells'), greatSources('ch4', great('ch4'), 'wells')]) {
      const facts = card.facts.map(([, words]) => words).join(' ');
      expect(facts).toContain('CC BY 4.0');
      expect(facts).toContain('Russia');
      const links = card.links.map(({ href }) => href);
      expect(links).toContain('https://doi.org/10.5281/zenodo.24505991');
      expect(links).toContain('https://doi.org/10.5194/essd-15-3761-2023');
    }
  });

  it('lists every paper behind world GDP once its fold is opened', async () => {
    const [, fold] = greatSources('gdp', great('gdp'), 'burned').guide ?? [];
    const papers = fold as HTMLDetailsElement;
    document.body.append(papers);
    papers.dispatchEvent(new Event('toggle'));
    expect(papers.querySelector('li')).toBeNull();
    papers.open = true;
    papers.dispatchEvent(new Event('toggle'));
    await vi.waitFor(() => {
      expect(papers.querySelectorAll('li').length).toBeGreaterThan(110);
    });
    expect(papers.textContent).toContain('Feinstein');
  });
});
