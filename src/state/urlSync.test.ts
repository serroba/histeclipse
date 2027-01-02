import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { serializeViewState } from './url';
import { browserUrlWriter, createUrlSync, isStep, type UrlWriter } from './urlSync';
import { defaultViewState, type ViewState } from './viewState';

const NOW = new Date(Date.UTC(2025, 2, 14, 7, 0));
const base = defaultViewState(NOW);
const sky: ViewState = { ...base, mode: 'sky' };
const turned: ViewState = { ...base, camera: { ...base.camera, distance: 3 } };

/** A writer that records replaced queries; a new history entry would be recorded as such. */
function replacing(writes: string[]): UrlWriter {
  return {
    replace: (query) => writes.push(query),
    push: (query) => writes.push(`push ${query}`),
  };
}

describe('createUrlSync', () => {
  it('keeps all four wind comparisons in one history entry', () => {
    const opened: ViewState = { ...base, outflow: 'padma' };
    const changed: ViewState = { ...base, outflow: 'neville' };
    expect(isStep(base, opened)).toBe(true);
    expect(isStep(opened, changed)).toBe(false);
    expect(isStep(changed, base)).toBe(true);
  });

  it('retraces topics and their maps without stepping through path changes (#2404)', () => {
    const sea: ViewState = { ...base, layers: new Set(['futures']), climateTopic: 'sea' };
    expect(isStep({ ...sea, climateTopic: 'here' }, sea)).toBe(true);
    expect(isStep(sea, { ...sea, climate: { ...sea.climate, page: 'coasts' } })).toBe(true);
    const coast: ViewState = { ...sea, climate: { ...sea.climate, page: 'coasts' } };
    const fixed = (cm: number): ViewState => ({
      ...coast,
      climate: { ...coast.climate, coast: { kind: 'height', cm } },
    });
    expect(isStep(coast, fixed(20))).toBe(true);
    expect(isStep(fixed(20), fixed(50))).toBe(false);
    expect(isStep(fixed(50), coast)).toBe(true);
    expect(isStep(sea, { ...sea, climate: { ...sea.climate, scenario: 'SSP3-7.0' } })).toBe(false);
  });

  it('makes London’s plan one visit, however many of its steps are followed (#2395)', () => {
    const played: ViewState = { ...base, planStep: 1 };
    const next: ViewState = { ...base, planStep: 2 };
    expect(isStep(base, played)).toBe(true);
    expect(isStep(played, next)).toBe(false);
    expect(isStep(next, base)).toBe(true);
  });

  it('makes the interior one visit, however many shells the reader explores', () => {
    const opened: ViewState = { ...base, interior: 'whole' };
    const core: ViewState = { ...base, interior: 'inner-core' };
    expect(isStep(base, opened)).toBe(true);
    expect(isStep(opened, core)).toBe(false);
    expect(isStep(core, base)).toBe(true);
  });

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns to the view the page opened with from what was picked while it loaded', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.step();
    sync.update(base);
    sync.update(turned);
    expect(writes).toEqual([serializeViewState(base), `push ${serializeViewState(turned)}`]);
    sync.update(base);
    sync.flush();
    expect(writes.at(-1)).toBe(serializeViewState(base));
  });

  it('writes the latest state once the interval has passed', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.update(base);
    vi.advanceTimersByTime(50);
    sync.update(turned);
    vi.advanceTimersByTime(49);
    expect(writes).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(writes).toEqual([serializeViewState(turned)]);
  });

  it('keeps writing during continuous changes instead of waiting for them to stop', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    // A globe gliding after a flick: a change every 20 ms for two seconds.
    for (let step = 0; step < 100; step += 1) {
      const longitude = step / 10;
      sync.update({ ...base, camera: { ...base.camera, target: { latitude: 0, longitude } } });
      vi.advanceTimersByTime(20);
    }
    expect(writes.length).toBeGreaterThanOrEqual(19);
    expect(writes.length).toBeLessThanOrEqual(21);
    vi.runAllTimers();
    expect(writes.at(-1)).toContain('cam=0.0000,9.9000,');
  });

  it('skips writes that would not change the URL', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes));
    sync.update(base);
    sync.flush();
    sync.update({ ...base });
    sync.flush();
    expect(writes).toHaveLength(1);
  });

  it('flushes immediately on request and does nothing when idle', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes));
    sync.flush();
    sync.update(sky);
    sync.flush();
    expect(writes).toEqual([serializeViewState(sky)]);
  });

  it('starts a new history entry for a step, settling the one it leaves', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.update(base);
    sync.update(turned);
    sync.update({ ...turned, mode: 'sky' });
    expect(writes).toEqual([
      serializeViewState(turned),
      `push ${serializeViewState({ ...turned, mode: 'sky' })}`,
    ]);
    // A step back to what is already written adds nothing.
    sync.adopt(turned);
    sync.update(turned);
    vi.runAllTimers();
    expect(writes).toHaveLength(2);
  });

  it('writes the view into an older entry of it, in place of what was still to be written', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.update(base);
    sync.keep(turned);
    expect(writes).toEqual([serializeViewState(turned)]);
    vi.runAllTimers();
    sync.update(turned);
    vi.runAllTimers();
    expect(writes).toHaveLength(1);
    // The entry names an older moment though the same was written last: it is written again.
    sync.keep(turned);
    expect(writes).toHaveLength(2);
  });

  it('counts views, eclipses and entering deep time as steps, not turning the globe', () => {
    const cosmic = { ...base, cosmos: 'jades-gs-z14-0' };
    expect(isStep(base, cosmic)).toBe(true);
    expect(isStep(cosmic, { ...cosmic, cosmos: '3c-273', ageGyr: 2 })).toBe(false);
    expect(isStep(cosmic, base)).toBe(true);
    const quintet = { ...base, cosmos: 'famous-stephans-quintet' };
    const close = { ...quintet, close: { kind: 'famous', id: 'stephans-quintet' } } as const;
    expect(isStep(quintet, close)).toBe(true);
    expect(isStep(close, quintet)).toBe(true);
    expect(isStep(base, turned)).toBe(false);
    expect(isStep(base, { ...base, time: { ...base.time, minuteOfDay: 3 } })).toBe(false);
    expect(isStep(base, sky)).toBe(true);
    expect(isStep(base, { ...base, ma: 250 })).toBe(true);
    expect(isStep({ ...base, ma: 250 }, { ...base, ma: 100 })).toBe(false);
    expect(isStep(base, { ...base, years: 'hebrew' })).toBe(true);
  });

  it('counts turning a layer on or off as a step, not the same layers in a new set', () => {
    expect(isStep(base, { ...base, layers: new Set([...base.layers, 'temperature']) })).toBe(true);
    expect(isStep(base, { ...base, layers: new Set(base.layers) })).toBe(false);
    const swapped = new Set(base.layers);
    const [first] = swapped;
    if (first !== undefined) swapped.delete(first);
    swapped.add('plates');
    expect(isStep(base, { ...base, layers: swapped })).toBe(true);
  });

  it('counts opening, closing and picking a crater in the impacts’ paths as steps', () => {
    expect(isStep(base, { ...base, craters: 'all' })).toBe(true);
    expect(isStep({ ...base, craters: { id: 1 } }, { ...base, craters: { id: 2 } })).toBe(true);
    expect(isStep({ ...base, craters: { id: 1 } }, { ...base, craters: { id: 1 } })).toBe(false);
    const dinosaurs = { group: 'dinosaurs', pick: null } as const;
    expect(isStep(base, { ...base, lineages: dinosaurs })).toBe(true);
    expect(
      isStep({ ...base, lineages: dinosaurs }, { ...base, lineages: { ...dinosaurs, pick: 4 } }),
    ).toBe(true);
    expect(isStep({ ...base, lineages: dinosaurs }, { ...base, lineages: { ...dinosaurs } })).toBe(
      false,
    );
  });

  it('makes the next update a step when asked, as for a jump to a milestone', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    const deep = { ...base, ma: 250 };
    sync.update(deep);
    sync.step();
    sync.update({ ...deep, ma: 66 });
    // Only that one: the next small change replaces again.
    sync.update({ ...deep, ma: 65 });
    vi.runAllTimers();
    expect(writes).toEqual([
      serializeViewState(deep),
      `push ${serializeViewState({ ...deep, ma: 66 })}`,
      serializeViewState({ ...deep, ma: 65 }),
    ]);
  });

  it('takes steps made in one go as one, so Back undoes them together (#1634)', async () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.update(base);
    // A story: its layer on (a step), then deep time at its start (another), in one press.
    const story = { ...base, layers: new Set([...base.layers, 'feathers'] as const) };
    sync.update(story);
    sync.update({ ...story, ma: 170 });
    expect(writes).toEqual([
      serializeViewState(base),
      `push ${serializeViewState(story)}`,
      serializeViewState({ ...story, ma: 170 }),
    ]);
    // A later press is a step of its own again.
    await Promise.resolve();
    sync.update({ ...story, ma: 170, mode: 'sky' });
    expect(writes.at(-1)).toBe(`push ${serializeViewState({ ...story, ma: 170, mode: 'sky' })}`);
  });

  it('lets a step that waited on a file join the entry the last step added (#1634)', async () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes), 100);
    sync.update(base);
    // An animal's story begun: a step of its own, before its lineage's file has come.
    sync.step();
    const told = { ...base, life: { group: 'birds', pbdb: 1, focus: null } } as const;
    sync.update(told);
    await Promise.resolve();
    // The file came, in a later task: deep time at the story's start joins that entry.
    sync.step(true);
    sync.update({ ...told, ma: 170 });
    expect(writes).toEqual([
      serializeViewState(base),
      `push ${serializeViewState(told)}`,
      serializeViewState({ ...told, ma: 170 }),
    ]);
    // Only in that task: a later step pushes again.
    await Promise.resolve();
    sync.update({ ...told, ma: 170, mode: 'sky' });
    expect(writes.at(-1)).toBe(`push ${serializeViewState({ ...told, ma: 170, mode: 'sky' })}`);
  });

  it('drops pending writes when disposed', () => {
    const writes: string[] = [];
    const sync = createUrlSync(replacing(writes));
    sync.update(sky);
    sync.dispose();
    sync.dispose();
    vi.runAllTimers();
    expect(writes).toEqual([]);
  });
});

describe('browserUrlWriter', () => {
  it('replaces the query, keeping path and hash, without adding history', () => {
    const calls: unknown[][] = [];
    const history = {
      state: { kept: true },
      replaceState: (...args: unknown[]) => calls.push(args),
    } as unknown as History;
    const location = { pathname: '/histeclipse/', hash: '#about' } as Location;
    browserUrlWriter(location, history).replace('v=1&mode=sky');
    expect(calls).toEqual([[{ kept: true }, '', '/histeclipse/?v=1&mode=sky#about']]);
  });

  it('adds a history entry for a step', () => {
    const calls: unknown[][] = [];
    const history = { pushState: (...args: unknown[]) => calls.push(args) } as unknown as History;
    const location = { pathname: '/histeclipse/', hash: '' } as Location;
    browserUrlWriter(location, history).push('v=1&mode=sky');
    expect(calls).toEqual([[null, '', '/histeclipse/?v=1&mode=sky']]);
  });
});

it('retraces a system, star and planet without recording motion within the view (#1866)', () => {
  const system = { ...base, exo: '7599' };
  const star = { ...system, exo: '7599~star' };
  const planet = { ...system, exo: '7599~HD 10180 c' };
  expect(isStep(base, system)).toBe(true);
  expect(isStep(system, star)).toBe(true);
  expect(isStep(star, planet)).toBe(true);
  expect(isStep(planet, { ...planet, camera: turned.camera })).toBe(false);
  expect(isStep(planet, system)).toBe(true);
  expect(isStep(system, base)).toBe(true);
});

it('keeps a step per galactic destination, sharing an entry for the same black hole', () => {
  const local = { ...base, galactic: 'local' };
  const centre = { ...base, centre: 'sgra' as const };
  expect(isStep(base, local)).toBe(true);
  expect(isStep(local, { ...local, galactic: 'outer' })).toBe(true);
  expect(isStep(base, centre)).toBe(true);
  expect(isStep(centre, { ...centre, centre: 'eht' })).toBe(false);
});
