// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import { defaultViewState, type ViewState } from '../../state/viewState';
import type { Capabilities } from '../feature';
import {
  COOLING_CLOSE,
  COOLING_DISTANCE,
  createFormation,
  coolingAt,
  firstIcyStrike,
  formationEvent,
  icyStrikes,
  opensFormation,
  standOff,
} from '.';
import { coolingSkin } from './coolingSkin';
import { discLayer } from './discLayer';
import { THEIA_CHOICES } from '../../deepTime/theia';

// The simulated impact is fetched as the clock opens: not here, where the drawing plays.
vi.mock('../../data/moonImpact', () => ({
  loadMoonImpact: () => Promise.reject(new Error('not fetched in tests')),
}));

const YEAR = 365.25 * 86_400;
const MYR = 1e6 * YEAR;

describe('the aeons begin with Earth and the Moon forming (#1218)', () => {
  it('opens as deep time starts playing anywhere in the Hadean, unless less motion is asked (#1731)', () => {
    expect(opensFormation(false, true, 4568, false)).toBe(true);
    expect(opensFormation(false, true, 4520, false)).toBe(true);
    // After the impact too: the clock runs on to the Hadean's end.
    expect(opensFormation(false, true, 4400, false)).toBe(true);
    expect(opensFormation(false, true, 4031, false)).toBe(false);
    // Only as play starts, not as it goes on or while paused.
    expect(opensFormation(true, true, 4568, false)).toBe(false);
    expect(opensFormation(false, false, 4568, false)).toBe(false);
    expect(opensFormation(false, true, null, false)).toBe(false);
    expect(opensFormation(false, true, 4568, true)).toBe(false);
  });

  it('watches the event once each time play starts', () => {
    let playing = false;
    const watch = vi.fn();
    const formation = createFormation(
      {
        ownTime: {
          watch,
          arrive: vi.fn(),
          lent: vi.fn(),
          watching: () => false,
          from: vi.fn(),
          keep: vi.fn(),
        },
        timeline: { playing: () => playing } as unknown as Capabilities['timeline'],
      },
      () => false,
    );
    const at = (ma: number): ViewState => ({
      ...defaultViewState(new Date('2026-01-01T00:00:00Z')),
      ma,
    });
    formation.show(at(4568));
    playing = true;
    formation.show(at(4567.9));
    formation.show(at(4567.8));
    expect(watch).toHaveBeenCalledTimes(1);
    expect(watch).toHaveBeenCalledWith(expect.objectContaining({ key: 'formation' }), 4567.9);
    // Played again after the impact, still in the Hadean: it opens there (#1731).
    playing = false;
    formation.show(at(4500));
    playing = true;
    formation.show(at(4499));
    expect(watch).toHaveBeenCalledTimes(2);
    expect(watch).toHaveBeenLastCalledWith(expect.objectContaining({ key: 'formation' }), 4499);
    // Past the Hadean, not.
    playing = false;
    formation.show(at(4000));
    playing = true;
    formation.show(at(3999));
    expect(watch).toHaveBeenCalledTimes(2);
  });

  it('opens from the moment shown before the impact, else from the start, when a card asks (#1218)', () => {
    const watch = vi.fn();
    const formation = createFormation(
      {
        ownTime: {
          watch,
          arrive: vi.fn(),
          lent: vi.fn(),
          watching: () => false,
          from: vi.fn(),
          keep: vi.fn(),
        },
        timeline: { playing: () => false } as unknown as Capabilities['timeline'],
      },
      () => true,
    );
    const at = (ma: number | null): ViewState => ({
      ...defaultViewState(new Date('2026-01-01T00:00:00Z')),
      ma,
    });
    expect(formation.watch(at(4530))).toBe(true);
    formation.watch(at(4400));
    // Outside deep time, not at all.
    expect(formation.watch(at(null))).toBe(false);
    expect(watch.mock.calls.map((call) => call[1] as number)).toEqual([4530, 4568]);
  });

  it('says which impacts are simulated, and which only drawn', () => {
    expect(formationEvent('early').drawn).toContain('was [simulated for this site](moonImpactRun)');
    expect(formationEvent('early', 'slow', 'synestia').drawn).toContain('turning invented');
  });

  it('dates the clock by the impact model, and maps its moments onto deep time', () => {
    const early = formationEvent('early');
    const young = formationEvent('young');
    expect(early.scale.positionAt(0)).toBeLessThan(young.scale.positionAt(0));
    expect(early.deep?.maAt(0)).toBe(4510);
    expect(young.deep?.maAt(1.5 * MYR)).toBeCloseTo(4348.5);
    expect(early.deep?.secondsAt(4511)).toBeCloseTo(-MYR, -3);
  });

  it('marks the globe while it plays, drawing the impact from Theia’s approach (#180)', () => {
    const on = document.createElement('div');
    const update = vi.fn();
    const sized = vi.fn();
    const disc = vi.fn();
    const cooling = vi.fn();
    const zoomTo = vi.fn();
    const flyTo = vi.fn();
    const tools = {
      strikes: { on, zoomTo, flyTo, setInsets: vi.fn() },
      layer: (factory: object) => ({
        update:
          factory === discLayer
            ? disc
            : factory === coolingSkin
              ? cooling
              : 'needs' in factory
                ? sized
                : update,
      }),
    } as unknown as Parameters<ReturnType<typeof formationEvent>['play']>[0];
    const played = formationEvent('intermediate').play(tools);
    expect(on.dataset['formationClock']).toBe('intermediate');
    expect(on.dataset['formationGrowth']).toBe('slow');
    played.at(-MYR);
    expect(update).toHaveBeenLastCalledWith(null);
    // The disc round the growing Earth, until Theia comes in (#1219).
    const [shown] = disc.mock.lastCall as [{ myr: number; growth: string }];
    expect(shown.myr).toBeCloseTo(141.3, 3);
    expect(shown.growth).toBe('slow');
    // Stood back as it opens, while Earth grows.
    expect(zoomTo).toHaveBeenLastCalledWith(7);
    played.at(-2 * MYR);
    played.at(-3600);
    played.at(0);
    expect(update).toHaveBeenLastCalledWith({
      seconds: 0,
      hit: THEIA_CHOICES.canonical.hit,
      run: null,
    });
    expect(disc).toHaveBeenLastCalledWith(null);
    // Drawn back once more as Theia comes in, not each moment.
    expect(zoomTo).toHaveBeenCalledTimes(2);
    expect(flyTo).toHaveBeenCalledTimes(1);
    // Earth's surface cooling is drawn from the impact on (#1730), the camera coming back in
    // close to watch it once the Moon has drawn away.
    expect(cooling).toHaveBeenLastCalledWith(null);
    played.at(COOLING_CLOSE);
    expect(zoomTo).toHaveBeenLastCalledWith(COOLING_DISTANCE);
    const [drawn] = cooling.mock.lastCall as [{ surface: { stage: string }; land: number }];
    expect(drawn.surface.stage).toBe('crust');
    expect(drawn.land).toBeGreaterThan(0);
    played.end();
    expect(update).toHaveBeenLastCalledWith(null);
    expect(cooling).toHaveBeenLastCalledWith(null);
    expect(on.dataset['formationClock']).toBeUndefined();
    expect(on.dataset['formationGrowth']).toBeUndefined();
  });

  it('draws Earth growing as the model chosen has it, whole from the impact (#1219)', () => {
    const sized = vi.fn();
    const tools = {
      strikes: {
        on: document.createElement('div'),
        zoomTo: vi.fn(),
        flyTo: vi.fn(),
        setInsets: vi.fn(),
      },
      layer: (factory: object) => ({ update: 'needs' in factory ? sized : vi.fn() }),
    } as unknown as Parameters<ReturnType<typeof formationEvent>['play']>[0];
    const fast = formationEvent('early', 'fast').play(tools);
    const slow = formationEvent('early', 'slow').play(tools);
    // Two million years after the first solids: 55.3 Myr before an impact at 4,510 Ma.
    const at = -55.3 * MYR;
    fast.at(at);
    const fastSize = sized.mock.lastCall?.[0] as number;
    slow.at(at);
    const slowSize = sized.mock.lastCall?.[0] as number;
    expect(fastSize).toBeLessThan(slowSize);
    expect(slowSize).toBeLessThan(1);
    slow.at(0);
    expect(sized).toHaveBeenLastCalledWith(null);
  });
});

describe('the water arriving on the clock (#1731)', () => {
  it('stands the camera close for the Moon, back for its orbit, then in to watch Earth cool', () => {
    expect(standOff(3600)).toBe(22);
    expect(standOff(1e5 * YEAR)).toBe(64);
    expect(standOff(COOLING_CLOSE)).toBe(COOLING_DISTANCE);
    // Closer to a simulated impact: closest for the strike, then back with the debris.
    expect(standOff(-7200, true)).toBe(15);
    expect(standOff(3600, true)).toBe(9);
    expect(standOff(6 * 3600, true)).toBe(13);
    expect(standOff(86_400, true)).toBe(22);
  });

  it('plays the impact as simulated once it has loaded, the globe out of sight inside it', async () => {
    vi.resetModules();
    const { readImpactRun } = await import('./impactRun');
    const { SMALL, writeRun } = await import('./impactRun.fixture');
    const run = readImpactRun(writeRun(SMALL));
    vi.doMock('./impactRuns', () => ({
      impactRunOf: () => Promise.resolve(run),
      isSimulated: () => true,
    }));
    const { formationEvent: event } = await import('.');
    const { growthLayer } = await import('./growthLayer');
    const { impactLayer } = await import('./impactLayer');
    const sized = vi.fn();
    const impact = vi.fn();
    const zoomTo = vi.fn();
    const on = document.createElement('div');
    const playing = event('early').play({
      strikes: { on, zoomTo, flyTo: vi.fn(), playImpact: vi.fn() },
      layer: (factory: object) => ({
        update: factory === growthLayer ? sized : factory === impactLayer ? impact : vi.fn(),
      }),
    } as unknown as Parameters<ReturnType<typeof event>['play']>[0]);
    // Loaded with the clock held still: drawn at once, not at the next moment.
    playing.at(1800);
    expect(impact).toHaveBeenLastCalledWith(expect.objectContaining({ run: null }));
    await Promise.resolve();
    expect(impact).toHaveBeenLastCalledWith(expect.objectContaining({ seconds: 1800, run }));
    expect(sized).toHaveBeenLastCalledWith(0.5);
    expect(zoomTo).toHaveBeenLastCalledWith(9);
    // As it gives way, the globe is back whole.
    playing.at(2.8 * 3600);
    expect(sized).toHaveBeenLastCalledWith(null);
    playing.end();
    vi.doUnmock('./impactRuns');
  });

  it('plays the delivered water’s icy strikes as the clock passes them, once the ocean is there', () => {
    const play = vi.fn();
    const at = icyStrikes(4510, 'steam', 'delivered', play, false);
    // Before the ocean has rained out: none, however many are passed.
    at(0);
    at(1 * MYR);
    expect(play).not.toHaveBeenCalled();
    // From the ocean to the oldest water zircon: some, at most three a frame.
    at(2 * MYR);
    for (let myr = 2; myr <= 106; myr += 1) at(myr * MYR);
    expect(play).toHaveBeenCalled();
    for (const [spec] of play.mock.calls as [{ icy: boolean }][]) expect(spec.icy).toBe(true);
    const many = vi.fn();
    const leap = icyStrikes(4510, 'steam', 'delivered', many, false);
    leap(2 * MYR);
    leap(110 * MYR);
    expect(many.mock.calls.length).toBeLessThanOrEqual(3);
    // Played backwards, none.
    const back = vi.fn();
    const rewind = icyStrikes(4510, 'steam', 'delivered', back, false);
    rewind(110 * MYR);
    rewind(2 * MYR);
    expect(back).not.toHaveBeenCalled();
  });

  it('lingers at the first icy strike to land on the ocean, after the ocean has rained out (#1732)', () => {
    const first = firstIcyStrike(4510, 'steam');
    expect(first).not.toBeNull();
    expect(first ?? 0).toBeGreaterThan(1.5 * MYR);
    expect(
      formationEvent('early', 'slow', 'canonical', 'dhuime', 'steam', 'delivered').lingers,
    ).toContain(first);
    expect(
      formationEvent('early', 'slow', 'canonical', 'dhuime', 'steam', 'inherited').lingers,
    ).not.toContain(first);
  });

  it('plays the ocean-boiling impacts as the clock passes them, whatever the water (#1732)', () => {
    for (const water of ['inherited', 'delivered'] as const) {
      const play = vi.fn();
      const at = icyStrikes(4510, 'steam', water, play, false);
      at((4510 - 4201) * MYR);
      at((4510 - 4199) * MYR);
      expect(play).toHaveBeenCalledWith(expect.objectContaining({ worldwide: 1 }));
    }
  });

  it('says which boiling impact was last passed, none once moved back before it (#1732)', () => {
    const at = icyStrikes(4510, 'steam', 'inherited', vi.fn(), false);
    expect(at((4510 - 4201) * MYR)).toBeNull();
    expect(at((4510 - 4199) * MYR)).toBe(0);
    expect(at((4510 - 4150) * MYR)).toBe(0);
    expect(at((4510 - 4099) * MYR)).toBe(1);
    expect(at((4510 - 4300) * MYR)).toBeNull();
    // Not for a reader who asks for less motion.
    const still = icyStrikes(4510, 'steam', 'inherited', vi.fn(), true);
    still((4510 - 4201) * MYR);
    expect(still((4510 - 4199) * MYR)).toBeNull();
  });

  it('draws Earth’s own water venting from the melt, not the delivered water (#1732)', () => {
    const answers = { cool: 'steam', land: 'dhuime' } as const;
    expect(
      coolingAt(4510, { ...answers, water: 'inherited' }, 100 * YEAR)?.surface.outgas,
    ).toBeGreaterThan(0.5);
    expect(coolingAt(4510, { ...answers, water: 'delivered' }, 100 * YEAR)?.surface.outgas).toBe(0);
    expect(coolingAt(4510, { ...answers, water: 'inherited' }, -1)).toBeNull();
  });

  it('plays none for Earth’s own water, or for a reader who asks for less motion', () => {
    for (const [water, less] of [
      ['inherited', false],
      ['delivered', true],
    ] as const) {
      const play = vi.fn();
      const at = icyStrikes(4510, 'steam', water, play, less);
      for (let myr = 2; myr <= 106; myr += 1) at(myr * MYR);
      expect(play).not.toHaveBeenCalled();
    }
  });
});
