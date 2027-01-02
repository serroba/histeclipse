// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as v from 'valibot';

import { beforeAll, describe, expect, it, vi } from 'vitest';

import worldJson from '../../../public/data/dams-world.json' with { type: 'json' };
import { loadDams, type Dams, type NamedDam } from '../../data/dams';
import { DamsWorldSchema } from '../../data/damsWorld';
import type { Lit } from '../../globe/placesLayer';
import type { RingPin } from '../../globe/ringPins';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import { astronomicalYear } from '../../time/year';
import { moveToYear } from '../../time/yearInput';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { FeatureContext } from '../feature';
import { mountDams } from './body';
import { damCard } from './damCard';
import { damsNear } from './near';
import {
  damsBrief,
  damsLight,
  damsSaid,
  damsYear,
  namedIn,
  roomWords,
  standing,
  stands,
  type Standing,
} from './standing';
import { damsFeature } from '.';

const fetchJson = (url: string): Promise<Response> => {
  if (!url.includes('/releases/dams-'))
    return Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));
  const folder = 'e2e/fixtures/dams/';
  return Promise.resolve(
    new Response(
      new Uint8Array(
        url.endsWith('/manifest.json')
          ? readFileSync(`${folder}manifest.json`)
          : gunzipSync(readFileSync(`${folder}dams.json.gz`)),
      ),
    ),
  );
};
const world = v.parse(DamsWorldSchema, worldJson);
let file: Dams;
let all: Standing;
beforeAll(async () => {
  file = await loadDams(fetchJson);
  all = standing(file, world);
});

const named = (name: string): NamedDam => {
  const found = file.named.find((dam) => dam.name === name);
  if (found === undefined) throw new Error(`no ${name}`);
  return found;
};
const lit = (light: Float32Array): number => light.filter((each) => each > 0).length;

describe('which dams stand in a year (#2081)', () => {
  it('Given a year, Then those built by then and not yet gone stand, and no others', () => {
    const { dam } = named('Kakhovka');
    const built = file.dated[dam]?.[2] ?? 0;
    expect(stands(all, dam, built - 1)).toBe(false);
    expect(stands(all, dam, built)).toBe(true);
    expect(stands(all, dam, 2022)).toBe(true);
    expect(stands(all, dam, 2023)).toBe(false);
    expect(stands(all, 1e6, 2023)).toBe(false);
  });

  it('Given a year, Then as many are lit as the world’s figures count, the undated only at the end', () => {
    for (const year of [1750, 1960, 1985, 2022, 2023])
      expect(lit(damsLight(all, 'dated', year)) + lit(damsLight(all, 'standingBy', year))).toBe(
        world.dams[year - world.first],
      );
    expect(lit(damsLight(all, 'undated', 2022))).toBe(0);
    expect(lit(damsLight(all, 'undated', 2023))).toBe(world.undated.dams);
    // More room, a wider light; none known, still a light.
    const { dated } = all.full;
    expect(dated[0]).toBeGreaterThan(dated[100] ?? Infinity);
    expect(dated.at(-1)).toBeGreaterThan(0);
  });

  it('Given a list with no room known, Then its dams still show', () => {
    const bare = { ...file, dated: [[1, 2, 1900, null]], standingBy: [[1, 2, 1900, null]] };
    const lights = standing({ ...bare, undated: [[1, 2, null]] } as unknown as Dams, world);
    expect(lit(damsLight(lights, 'dated', 1900))).toBe(1);
    expect(lit(damsLight(lights, 'standingBy', 1899))).toBe(0);
  });

  it('Given a year, Then the largest and the best known are named, while they stand', () => {
    const names = (year: number): string[] => namedIn(all, year).map(({ label }) => label);
    expect(names(1935)).toContain('Hoover');
    expect(names(2022)).toEqual(expect.arrayContaining(['Owen Falls', 'Three Gorges', 'Kakhovka']));
    expect(names(2023)).not.toContain('Kakhovka');
    expect(names(2022).length).toBeLessThanOrEqual(14);
    expect(names(200)).toEqual([]);
  });
});

describe('what is said of the dams (#2081)', () => {
  it('Given a year in the record, Then the room is said, and its share of the last year’s', () => {
    const { short, full } = damsBrief(all, 1960);
    expect(short).toBe('room for 1,821 km³');
    expect(full).toContain('In 1960 the dams known to stand had room for 1,821 km³ of water, 26%');
    expect(full).toContain('Another 23,393, mostly small, have no known year');
    expect(damsBrief(all, 2023).full).not.toContain('%');
  });

  it('Given a year past the list, Then it says so; before the record, it counts the oldest', () => {
    expect(damsYear(all, 2026)).toBe(2023);
    expect(damsBrief(all, 2026).short).toBe('dams as in 2023');
    expect(damsBrief(all, 2026).full).toContain('The list ends in 2023, when the dams known');
    expect(damsBrief(all, 1700).short).toBe('the oldest dams, before 1750');
    expect(damsBrief(all, 1700).full).toMatch(
      /^\d+ dams on the list are known to be as old as 1700/,
    );
    expect(damsBrief(all, 100).full).toContain('No dam on the list is known to be as old as 100');
    const first = Math.min(...file.dated.map(([, , built]) => built));
    expect(damsBrief(all, first).full).toMatch(/^1 dam on the list is known/);
  });

  it('Given a year, Then the lights are said in words, the largest first', () => {
    expect(damsSaid(all, 2026)).toMatch(
      /^In 2023 the dams .* The largest: Owen Falls \(Uganda.*\), 205 km³; /,
    );
    expect(damsSaid(all, 100)).toBe('No dam on the list is known to be as old as 100 CE.');
    expect([roomWords(2.5), roomWords(1500), roomWords(204_800)]).toEqual([
      '2.5 million m³',
      '1.5 km³',
      '205 km³',
    ]);
  });
});

describe('a dam’s card (#2081)', () => {
  it('Given a dam, Then its card says where, since when, how much and how high', () => {
    const { title, facts, note } = damCard(all, named('Kariba'));
    expect(title).toBe('Kariba');
    expect(facts).toContainEqual(['What', 'A dam in Zimbabwe and Zambia.']);
    expect(facts).toContainEqual(['River', 'Zambezi']);
    expect(facts.map(([label]) => label)).not.toContain('Stood until');
    expect(note).toContain('(globalDamWatch)');
  });

  it('Given a dam that went, or that raised a lake, Then its card says so', () => {
    expect(damCard(all, named('Kakhovka')).facts).toContainEqual(['Stood until', '2023 CE']);
    expect(damCard(all, named('Owen Falls')).note).toContain('raised a lake that was there before');
  });

  it('Given a dam of which little is known, Then its card leaves the rest out', () => {
    const bare = { ...named('Kariba'), dam: 1e6, river: null, height: null, use: null };
    expect(damCard(all, { ...bare, countries: ['A', 'B', 'C'] }).facts).toEqual([
      ['What', 'A dam in A, B and C.'],
      ['Built', 'year not known'],
      ['Room for water', 'not known'],
    ]);
    expect(damCard(all, { ...bare, countries: [] }).facts[0]).toEqual(['What', 'A dam in .']);
  });
});

describe('the dams near a place (#2081)', () => {
  const at = (latitude: number, longitude: number) => ({ latitude, longitude });

  it('Given a place by a known dam, Then it is counted and named, with the room', () => {
    const fact = damsNear(all, at(36.016, -114.737), 2026);
    expect(fact?.text).toMatch(/^\d+ dams within 50 km known to stand in 2023 CE, with room for /);
    expect(fact?.text).toContain('The largest, Hoover, is 1 km away, built in 1935 CE.');
  });

  it('Given one small dam, Then it is said alone, without a name or a room it lacks', () => {
    const few = (rows: Dams['dated']): Standing =>
      standing({ ...file, dated: rows, gone: [], named: [] }, world);
    const alone = few([[10, 20, 1900, null]]);
    expect(damsNear(alone, at(10, 20), 1950)?.text).toBe(
      'One dam within 50 km known to stand in 1950 CE. It is less than 1 km away, built in 1900 CE.',
    );
    expect(damsNear(few([[10, 20, 1900, 0.2]]), at(10, 20), 1950)?.text).toContain('1 million m³');
    expect(damsNear(alone, at(10, 20), 1899)).toBeNull();
    // The same latitude, half the world away.
    expect(damsNear(alone, at(10, -160), 1950)).toBeNull();
  });

  it('Given the open ocean, Then nothing is said', () => {
    expect(damsNear(all, at(-40, -120), 2026)).toBeNull();
  });
});

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = {
  ...off,
  layers: withLayer(off.layers, 'dams', true),
  location: { latitude: 36.016, longitude: -114.737 },
};
const inYear = (year: number): ViewState => ({
  ...on,
  time: moveToYear(on.time, astronomicalYear(year)),
});
const JD = 2451545;

function mounted(travelling = () => false) {
  const drawn: ReturnType<typeof vi.fn>[] = [];
  const cards: MarkerCardContent[] = [];
  const setCamera = vi.fn();
  let told = false;
  const refresh = vi.fn();
  const context = {
    base: '/',
    fetchJson,
    globe: {
      addLayer: () => {
        const update = vi.fn();
        drawn.push(update);
        return { update };
      },
    },
    timeline: { travelling },
    cards: {
      tell: (_by: string, thing: Thing | null) => {
        told = thing !== null;
        if (thing !== null && 'card' in thing) cards.push(thing.card);
      },
    },
    camera: { setCamera },
    change: (next: (state: ViewState) => ViewState) => {
      next(on);
    },
    refresh,
    notify: vi.fn(),
  } as unknown as FeatureContext<'cards' | 'camera' | 'timeline'>;
  const feature = mountDams(context);
  return {
    feature,
    context,
    refresh,
    cards,
    setCamera,
    told: () => told,
    lights: drawn.slice(0, -1),
    names: () => drawn.at(-1)?.mock.lastCall?.[0] as readonly RingPin[] | null | undefined,
  };
}

async function loaded() {
  const made = mounted();
  made.feature.show?.(inYear(1960), JD);
  await vi.waitFor(() => {
    expect(made.refresh).toHaveBeenCalled();
  });
  made.feature.show?.(inYear(1960), JD);
  return made;
}

describe('the dams on the globe (#2081)', () => {
  it('Given the layer off, Then nothing is asked for, drawn or said', () => {
    const { feature, lights, refresh } = mounted();
    feature.show?.(off, JD);
    expect(refresh).not.toHaveBeenCalled();
    expect(lights.every((light) => light.mock.calls.length === 0)).toBe(true);
    expect([feature.said?.(), feature.brief?.(), feature.here?.(off)]).toEqual([null, null, null]);
    feature.pick?.('0');
  });

  it('Given 1960, Then its dams are lit, named and said', async () => {
    const { feature, lights, names, refresh } = await loaded();
    const drawn = lights.map((light) => light.mock.lastCall?.[0] as Lit);
    expect(drawn.map(({ at }) => at.length)).toEqual([23_393, 2_518, 15_226]);
    expect(drawn.every(({ at, light }) => at.length === light.length)).toBe(true);
    expect(drawn.reduce((sum, { light }) => sum + lit(light), 0)).toBe(3647);
    expect(names()?.map(({ label }) => label)).toContain('Hoover');
    expect(feature.said?.()).toContain('In 1960');
    expect(feature.brief?.()?.short).toBe('room for 1,821 km³');
    expect(feature.here?.(inYear(1960))).toMatchObject({ title: 'Dams', why: 'dams' });
    expect(feature.here?.({ ...inYear(1960), location: null })).toBeNull();
    expect(feature.load?.()).toBeNull();
    expect(refresh).toHaveBeenCalled();
  });

  it('Given the same year again, Then nothing is drawn again; another year is', async () => {
    const { feature, lights } = await loaded();
    const [light] = lights;
    const before = light?.mock.calls.length ?? 0;
    feature.show?.(inYear(1960), JD);
    expect(light?.mock.calls.length).toBe(before);
    feature.show?.(inYear(1970), JD);
    expect(light?.mock.calls.length).toBe(before + 1);
  });

  it('Given a name tapped, Then the view flies to it and tells of it, and lets it go before it was built; a name not known does nothing', async () => {
    const { feature, cards, names, setCamera, told } = await loaded();
    const hoover = names()?.find(({ label }) => label === 'Hoover');
    feature.pick?.(String(hoover?.index));
    feature.pick?.('99999');
    expect(cards.map(({ title }) => title)).toEqual(['Hoover']);
    const camera = { target: { latitude: 36.016, longitude: -114.737 }, distance: 1.08 };
    expect(setCamera).toHaveBeenCalledOnce();
    expect(setCamera.mock.calls[0]?.[0]).toMatchObject({ distance: camera.distance });
    feature.show?.({ ...inYear(1960), camera }, JD);
    expect(told()).toBe(true);
    feature.show?.({ ...inYear(1900), camera }, JD);
    expect(told()).toBe(false);
  });

  it('Given the layer turned off, Then its lights and names go, once', async () => {
    const { feature, lights, names } = await loaded();
    feature.show?.(off, JD);
    const calls = lights[0]?.mock.calls.length;
    feature.show?.(off, JD);
    expect(lights.every((light) => light.mock.lastCall?.[0] === null)).toBe(true);
    expect(lights[0]?.mock.calls.length).toBe(calls);
    expect(names()).toBeNull();
    expect(feature.said?.()).toBeNull();
  });

  it('Given its front, Then it watches the layers and wants its body only over the years', () => {
    expect(damsFeature.watches(on)[0]).toBe(on.layers);
    const near = { ...on, camera: { ...on.camera, distance: 1.1 } };
    expect(damsFeature.watches(near).at(-1)).toBe(near.camera);
    expect(damsFeature.watches({ ...near, ma: 66 }).at(-1)).toBeNull();
    expect(damsFeature.picks).toBe('dam');
    const { context } = mounted();
    const front = damsFeature.mount(context, context);
    front.show?.(off, JD);
    expect(front.load?.()).toBeNull();
    front.show?.(on, JD);
    expect(front.load?.()).not.toBeNull();
  });
});
