import { describe, expect, it, vi } from 'vitest';
import { defaultViewState, type ViewState } from '../state/viewState';
import type { Capabilities, Feature, FeatureCore, FeatureInstance } from './feature';
import { clearLedger, partsWithin } from '../util/frameLedger';
import { deepChipsOf, mountFeatures } from './mounted';

const base = defaultViewState(new Date(Date.UTC(2024, 3, 8)));

function fake(id: Feature['id'], watches: (s: ViewState) => readonly unknown[], picks?: string) {
  const shown = {
    show: vi.fn(),
    deep: vi.fn(() => (id === 'fossils' ? { text: 'some' } : null)),
    pick: vi.fn(),
    unpick: vi.fn(),
    said: vi.fn(() => `${id} said`),
    ...(id === 'fossils' && {
      action: () => ({ label: 'Go', run: () => undefined }),
      load: () => ({ state: 'loading' }),
      here: () => ({ title: 'Fossils', text: 'Here.', why: 'fossils' }),
    }),
  };
  const feature = {
    id,
    needs: [],
    watches,
    ...(picks === undefined ? {} : { picks }),
    mount: () => shown as unknown as FeatureInstance,
  } as Feature;
  return { feature, shown };
}

describe('the features as mounted together', () => {
  const fossils = fake('fossils', (s) => [s.layers], 'fossil');
  const asteroids = fake('asteroids', (s) => [s.camera], 'asteroid');
  const features = mountFeatures(
    [fossils.feature, asteroids.feature],
    {} as FeatureCore,
    // Deep time not playing: the aeons' start (#1218) stays shut.
    { timeline: { playing: () => false } } as unknown as Capabilities,
  );

  it('shows each at the moment, and again only those whose watches changed', () => {
    features.show(base, 1);
    expect(fossils.shown.show).toHaveBeenCalledWith(base, 1);
    expect(asteroids.shown.show).toHaveBeenCalledWith(base, 1);
    vi.clearAllMocks();
    const moved = { ...base, camera: { ...base.camera } };
    features.redraw(moved, base, 2);
    expect(fossils.shown.show).not.toHaveBeenCalled();
    expect(asteroids.shown.show).toHaveBeenCalledWith(moved, 2);
    vi.clearAllMocks();
    features.redraw(moved, base, null);
    features.redraw(moved, null, 2);
    features.show(base, null);
    expect(asteroids.shown.show).not.toHaveBeenCalled();
  });

  it('times each feature by its id in the frame ledger, its deep chip apart (#1196)', () => {
    clearLedger();
    let clock = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (clock += 1));
    features.show(base, 1);
    features.redraw({ ...base, camera: { ...base.camera } }, base, 2);
    features.deep(base, { ma: 66, scale: 'all' });
    vi.restoreAllMocks();
    expect(
      Object.fromEntries(partsWithin(-Infinity, Infinity, 10).map((p) => [p.name, p.ms])),
    ).toEqual({
      'feature.fossils': 1,
      'feature.asteroids': 2,
      'feature.fossils.deep': 1,
      'feature.asteroids.deep': 1,
    });
  });

  it('gathers deep chips by layer, and tells each when deep time is left', () => {
    const chips = features.deep(base, { ma: 66, scale: 'all' });
    expect([...chips.keys()]).toEqual(['fossils']);
    features.deepOff(base);
    expect(asteroids.shown.deep).toHaveBeenLastCalledWith(base, null);
  });

  it('gathers the finds play eases near, none from those that have none (#1077)', () => {
    Object.assign(fossils.shown, { finds: () => [66, 252] });
    expect(features.finds(base)).toEqual([66, 252]);
    // And the spans it slows through (#1566).
    Object.assign(fossils.shown, { spans: () => [[717.5, 658.5]] });
    expect(features.spans(base)).toEqual([[717.5, 658.5]]);
  });

  it('plays along the first own timeline a feature offers, or none (#1276)', () => {
    expect(features.playAxis(base)).toBeNull();
    const axis = { at: () => 0, ma: () => 0, follow: vi.fn(), ended: vi.fn() };
    Object.assign(fossils.shown, { playAxis: () => axis });
    expect(features.playAxis(base)).toBe(axis);
  });

  it('lends the header a feature’s date where no clock of its own lends one (#1285)', () => {
    expect(features.storyDate()).toBeNull();
    Object.assign(fossils.shown, { storyDate: () => ({ when: '1943', what: null }) });
    expect(features.storyDate()).toEqual({ when: '1943', what: null });
  });

  it('gathers the step each offers from its row in the Layers panel, or none', () => {
    const actions = new Map(features.actions());
    expect(actions.get('fossils')?.label).toBe('Go');
    expect(actions.get('asteroids')).toBeNull();
  });

  it('picks by kind after unpicking all, and says when a key is none of theirs', () => {
    vi.clearAllMocks();
    expect(features.pick('asteroid:12:b')).toBe(true);
    expect(asteroids.shown.pick).toHaveBeenCalledWith('12:b');
    expect(fossils.shown.unpick).toHaveBeenCalled();
    expect(features.pick('impact:3')).toBe(false);
    expect(features.pick('nothing')).toBe(false);
  });

  it('says what the Layers panel says under each', () => {
    expect(features.said()).toEqual([
      ['fossils', 'fossils said'],
      ['asteroids', 'asteroids said'],
    ]);
  });

  it('says how each one’s load stands, none where it does not report one (#751)', () => {
    expect(features.loads()).toEqual([
      ['fossils', { state: 'loading' }],
      ['asteroids', null],
    ]);
  });
});

describe('the facts of the place picked (#893)', () => {
  it('gathers what each feature has there, none from those that have nothing', () => {
    const features = mountFeatures(
      [fake('fossils', () => []).feature, fake('asteroids', () => []).feature],
      {} as FeatureCore,
      {} as Capabilities,
    );
    expect(features.here(base)).toEqual([
      ['fossils', { title: 'Fossils', text: 'Here.', why: 'fossils' }],
    ]);
  });
});

describe("deep time's bar fields (#909)", () => {
  it('gathers the fields each feature has, none from those that have none', () => {
    const air = fake('air', () => []);
    const plates = fake('plates', () => []);
    Object.assign(air.shown, { deepBar: () => ({ air: { on: false } }) });
    Object.assign(plates.shown, { deepBar: () => ({ plateMotion: 'Moved 3 km.' }) });
    const features = mountFeatures(
      [air.feature, plates.feature, fake('fossils', () => []).feature],
      {} as FeatureCore,
      {} as Capabilities,
    );
    const fields = features.deepBar(base, { ma: 1, scale: 'ice' });
    expect(fields).toMatchObject({ air: { on: false }, plateMotion: 'Moved 3 km.' });
    // What no feature fills says it is off.
    expect(fields).toMatchObject({
      coastline: null,
      ice: { drawn: false, oldestKa: null, standIn: null },
      iceOutlines: null,
      seaIce: null,
      seaLevel: { on: false },
      temperature: { on: false, wanted: base.temperatureModel, shown: null },
      temperatureDrawn: false,
    });
  });
});

describe("deep time's chips", () => {
  it('come from the features that have one, in their order', () => {
    const chip = { label: 'Fossils', why: 'fossils' } as const;
    const withChip = { ...fake('fossils', () => []).feature, deepChip: chip } as Feature;
    const without = fake('asteroids', () => []).feature;
    expect(deepChipsOf([without, withChip])).toEqual([{ layer: 'fossils', ...chip }]);
  });

  it('puts a chip that asks to come later after the others, whatever the order mounted (#909)', () => {
    const fossils = { label: 'Fossils', why: 'fossils' } as const;
    const impacts = { label: 'Impacts', why: 'impacts' } as const;
    const first = {
      ...fake('impacts', () => []).feature,
      deepChip: impacts,
      deepChipOrder: 1,
    } as Feature;
    const second = { ...fake('fossils', () => []).feature, deepChip: fossils } as Feature;
    expect(deepChipsOf([first, second]).map(({ layer }) => layer)).toEqual(['fossils', 'impacts']);
  });
});
