import { describe, expect, it, vi } from 'vitest';

import { clearLedger, partsWithin } from '../util/frameLedger';

import {
  DEEP_TIME,
  drawAll,
  EARTH_LAYERS,
  FOCUS,
  FOUND_THE_WAY_IN,
  HISTORY,
  PATH,
  LAYERS_PANEL,
  LOCATION,
  momentChanged,
  placePin,
  on,
  onChange,
  ORBITS,
  redraws,
  SELECTION,
  SKY,
  SKY_SHOWN,
  SUN,
  VIEW_SWITCH,
  VIEWPOINT,
  type Drawn,
  type Watch,
} from './redraws';
import { astronomicalYear } from '../time/year';
import { defaultViewState, type ViewState } from './viewState';

const base = defaultViewState(new Date(Date.UTC(2024, 3, 8)));

/** The state with one field changed to a fresh value of its own kind. */
function moved(field: keyof ViewState): ViewState {
  const value = base[field];
  const fresh =
    typeof value === 'number'
      ? value + 1
      : typeof value === 'string'
        ? `${value}-other`
        : value === null
          ? 1
          : value instanceof Set
            ? new Set(value)
            : Array.isArray(value)
              ? [...(value as unknown[])]
              : { ...(value as object) };
  return { ...base, [field]: fresh };
}

const WATCHES: Record<string, { watch: Watch; fields: readonly (keyof ViewState)[] }> = {
  'deep time': {
    watch: DEEP_TIME,
    fields: [
      'ma',
      'time',
      'years',
      'layers',
      'deepScale',
      'deepWindow',
      'yearsWindow',
      'coast',
      'seaIce',
      'temperatureModel',
      'temperatureShow',
      'warmPast',
      'warmSea',
      'dispersal',
      'humanSpecies',
      'impact',
      'land',
      'snowball',
      'water',
      'finds',
      'dated',
    ],
  },
  sky: {
    watch: SKY,
    fields: [
      'investigation',
      'mode',
      'time',
      'location',
      'look',
      'figures',
      'culture',
      'focus',
      'camera',
    ],
  },
  orbits: {
    watch: ORBITS,
    fields: ['layers', 'orbits', 'camera', 'focus', 'mode', 'ma', 'view', 'on'],
  },
  'the Sun': { watch: SUN, fields: ['focus', 'mode', 'sunLayer'] },
  'Earth’s layers': {
    watch: EARTH_LAYERS,
    fields: ['layers', 'mode', 'borders', 'ma', 'deepScale', 'location'],
  },
  history: {
    watch: HISTORY,
    fields: [
      'layers',
      'location',
      'yearsWindow',
      'nutrient',
      'planStep',
      'halo',
      'mode',
      'focus',
      'selection',
      'ma',
    ],
  },
  'the date line’s path': { watch: PATH, fields: ['layers', 'halo', 'mode', 'focus', 'selection'] },
  'the eclipse picked': { watch: SELECTION, fields: ['selection', 'layers', 'location', 'seenIn'] },
  'the view switch': { watch: VIEW_SWITCH, fields: ['view', 'mode', 'focus', 'ma'] },
  'the Layers panel': {
    watch: LAYERS_PANEL,
    fields: [
      'layers',
      'mode',
      'borders',
      'ma',
      'deepScale',
      'location',
      'focus',
      'explore',
      'deepWindow',
      'yearsWindow',
      'dated',
      'halo',
      'fuel',
      'metal',
      'metalLights',
      'metalsAs',
      'nutrient',
      'groundwater',
      'acidity',
      'landWater',
      'haze',
      'forest',
      'farmland',
      // In at the Galaxy's centre the rail offers its map (#2245).
      'centre',
    ],
  },
  'the body, craft or figure in focus': {
    watch: FOCUS,
    fields: ['focus', 'on', 'constellation', 'galactic', 'centre', 'close', 'ma'],
  },
  'the viewpoint': { watch: VIEWPOINT, fields: ['view', 'stand'] },
  'the place': { watch: LOCATION, fields: ['location'] },
  'the welcome': {
    watch: FOUND_THE_WAY_IN,
    fields: ['selection', 'location', 'mode', 'view', 'ma', 'time', 'layers', 'focus'],
  },
};

describe('what each part of the page redraws on', () => {
  for (const [part, { watch, fields }] of Object.entries(WATCHES)) {
    it(`Given ${part}, Then it redraws when a field it reads changes, and only then`, () => {
      for (const field of Object.keys(base) as (keyof ViewState)[]) {
        expect(redraws(watch, moved(field), base), `${part}: ${field}`).toBe(
          fields.includes(field),
        );
      }
    });
  }

  it('updates both panels only when crossing the planetary zoom threshold', () => {
    const at = (distance: number): ViewState => ({ ...base, camera: { ...base.camera, distance } });
    for (const watch of [VIEW_SWITCH, LAYERS_PANEL]) {
      expect(redraws(watch, at(1000), base)).toBe(false);
      expect(redraws(watch, at(1001), at(1000))).toBe(true);
      expect(redraws(watch, at(60000), at(1001))).toBe(false);
      expect(redraws(watch, at(150), at(60000))).toBe(true);
    }
    expect(redraws(VIEW_SWITCH, { ...at(60000), mode: 'sky' }, { ...base, mode: 'sky' })).toBe(
      false,
    );
    expect(
      redraws(VIEW_SWITCH, { ...at(60000), view: 'earthrise' }, { ...base, view: 'earthrise' }),
    ).toBe(false);
  });

  it('updates the Layers panel and the rail on going out among the stars and back (#2245)', () => {
    const at = (distance: number): ViewState => ({ ...base, camera: { ...base.camera, distance } });
    expect(redraws(LAYERS_PANEL, at(3.6e14), at(3_750_000))).toBe(true);
    expect(redraws(LAYERS_PANEL, at(1.6e16), at(3.6e14))).toBe(false);
    expect(redraws(LAYERS_PANEL, at(3_750_000), at(3.6e14))).toBe(true);
  });

  it('Given no state before, Then every part draws', () => {
    for (const { watch } of Object.values(WATCHES)) expect(redraws(watch, base, null)).toBe(true);
  });

  it('Given the same state, Then nothing redraws', () => {
    for (const { watch } of Object.values(WATCHES)) {
      expect(redraws(watch, { ...base }, base)).toBe(false);
    }
  });

  it('Given a new year, Then Earth’s layers and the history track redraw; a new hour does not', () => {
    const year = {
      ...base.time,
      date: { ...base.time.date, year: astronomicalYear(base.time.date.year + 1) },
    };
    const hour = { ...base.time, minuteOfDay: (base.time.minuteOfDay + 60) % 1440 };
    expect(redraws(EARTH_LAYERS, { ...base, time: year }, base)).toBe(true);
    expect(redraws(HISTORY, { ...base, time: year }, base)).toBe(true);
    expect(redraws(EARTH_LAYERS, { ...base, time: hour }, base)).toBe(false);
    expect(redraws(HISTORY, { ...base, time: hour }, base)).toBe(false);
  });

  it('Given another path picked (#2179), Then the history track and the date line’s path redraw; another warming level does not', () => {
    const path = { ...base, climate: { ...base.climate, scenario: 'SSP1-2.6' as const } };
    const level = { ...base, climate: { ...base.climate, level: 3 as const } };
    expect(redraws(HISTORY, path, base)).toBe(true);
    expect(redraws(PATH, path, base)).toBe(true);
    expect(redraws(HISTORY, level, base)).toBe(false);
    expect(redraws(PATH, level, base)).toBe(false);
  });

  it('Given another page of Climate futures (#2403), Then the history track redraws: its stops are the page’s map’s', () => {
    const coasts = { ...base, climate: { ...base.climate, page: 'coasts' as const } };
    expect(redraws(HISTORY, coasts, base)).toBe(true);
    expect(redraws(PATH, coasts, base)).toBe(false);
  });
});

describe('the sky as shown', () => {
  const sky: ViewState = { ...base, mode: 'sky' };
  it('Given the globe before and after, Then the sky rests, whatever moved', () => {
    expect(redraws(SKY_SHOWN, { ...base, camera: { ...base.camera } }, base)).toBe(false);
  });
  it('Given the sky entered or left, Then it draws', () => {
    expect(redraws(SKY_SHOWN, sky, base)).toBe(true);
    expect(redraws(SKY_SHOWN, base, sky)).toBe(true);
  });
  it('Given the sky before and after, Then it draws on what the sky reads', () => {
    expect(redraws(SKY_SHOWN, { ...sky, look: { ...sky.look } }, sky)).toBe(true);
    expect(redraws(SKY_SHOWN, { ...sky, why: 'ways' }, sky)).toBe(false);
  });
});

describe('the moment shown', () => {
  it('Given its time, its calendar, or deep time left, Then it is worked out again', () => {
    expect(momentChanged(base, null)).toBe(true);
    expect(momentChanged(moved('time'), base)).toBe(true);
    expect(momentChanged(moved('years'), base)).toBe(true);
    expect(momentChanged(base, { ...base, ma: 66 })).toBe(true);
  });
  it('Given deep time entered, or anything else, Then it is not', () => {
    expect(momentChanged({ ...base, ma: 66 }, base)).toBe(false);
    expect(momentChanged(moved('layers'), base)).toBe(false);
  });
});

describe('drawing in order', () => {
  it('Given a list, Then each draws in turn when its when says so', () => {
    const order: string[] = [];
    const drawn: Drawn[] = [
      { draw: () => order.push('always') },
      { when: on(FOCUS), draw: () => order.push('focus') },
      { when: onChange(FOCUS), draw: () => order.push('focus changed') },
    ];
    drawAll(drawn, base, null);
    expect(order).toEqual(['always', 'focus']);
    order.length = 0;
    drawAll(drawn, base, base);
    expect(order).toEqual(['always']);
    order.length = 0;
    drawAll(drawn, { ...base, focus: 'moon' }, base);
    expect(order).toEqual(['always', 'focus', 'focus changed']);
  });
});

describe('drawing, timed (#1196)', () => {
  it('times each drawn by its name in the frame ledger, those with none as other', () => {
    clearLedger();
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1));
    const drawn: Drawn[] = [{ name: 'eclipses', draw: () => undefined }, { draw: () => undefined }];
    drawAll(drawn, base, null);
    drawAll(drawn, base, null);
    vi.restoreAllMocks();
    expect(partsWithin(-Infinity, Infinity)).toEqual([
      { name: 'draw.eclipses', ms: 2 },
      { name: 'draw.other', ms: 2 },
    ]);
  });
});

describe('the place’s pin (#948)', () => {
  it('Given a place, Then the pin shows it in the years, hides it in deep time, and redraws on the change', () => {
    const setLocation = vi.fn();
    const pin = placePin({ setLocation });
    const place = { latitude: 38, longitude: 23.7 };
    const years = { ...defaultViewState(new Date('2026-01-01T00:00:00Z')), location: place };
    const deep = { ...years, ma: 540 };
    expect(pin.when?.(years, null)).toBe(true);
    pin.draw(years, null);
    expect(setLocation).toHaveBeenLastCalledWith(place);
    expect(pin.when?.(deep, years)).toBe(true);
    pin.draw(deep, years);
    expect(setLocation).toHaveBeenLastCalledWith(null);
    expect(pin.when?.({ ...deep, ma: 300 }, deep)).toBe(false);
    const ice = { ...years, ma: 0.021, deepScale: 'ice' } as const;
    expect(pin.when?.(ice, deep)).toBe(true);
    pin.draw(ice, deep);
    expect(setLocation).toHaveBeenLastCalledWith(place);
    expect(pin.when?.({ ...ice, ma: 0.01 }, ice)).toBe(false);
    expect(pin.when?.({ ...ice, deepScale: 'all' }, ice)).toBe(true);
    // Changing a hidden pin still changes the way back in the bar.
    expect(redraws(DEEP_TIME, { ...deep, location: null }, deep)).toBe(true);
  });
});
