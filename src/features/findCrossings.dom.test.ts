// @vitest-environment happy-dom
import { describe, it, expect, vi } from 'vitest';
import { crossingQuery, findQuestions, type FindJourney } from './findCrossings';
import { findRoutes, followFindHistory } from './findHistory';
import { mountFinds } from './findsTold';
import { fakeFinds } from '../test/fakes';
import { viewOpener } from '../explore/open';
import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import { browserUrlWriter, createUrlSync } from '../state/urlSync';
import { followHistory } from './shell/history';
import dinosaurs from '../../public/data/dinosaurs.json';
import horses from '../../public/data/horses.json';
import grasslands from '../../public/data/grasslands.json';
import feathers from '../../public/data/feathers.json';
import flight from '../../public/data/flight.json';
import tetrapods from '../../public/data/tetrapods.json';
import seaReturns from '../../public/data/sea-returns.json';
import apes from '../../public/data/apes.json';
import reefs from '../../public/data/reefs.json';
import synapsids from '../../public/data/synapsids.json';
import trees from '../../public/data/trees.json';

describe('Questions between stories', () => {
  it('checks both directions against the dated sites and their reconstructed positions', () => {
    const data = {
      feathers,
      flight,
      tetrapods,
      seaReturns,
      horses,
      grasslands,
      dinosaurs,
      apes,
      reefs,
      synapsids,
      trees,
    };
    const journeys: FindJourney[] = [];
    for (const layer of Object.keys(data) as (keyof typeof data)[]) {
      for (const site of data[layer].sites) {
        for (const q of findQuestions(layer, site.id, site.ma, (j) => {
          journeys.push(j);
        })) {
          q.run();
        }
      }
    }
    expect(journeys).toHaveLength(26);
    for (const { from, to } of journeys) {
      const file = data[to.layer as keyof typeof data];
      const site = file.sites.find((s) => s.id === to.pick.split(':')[1]);
      expect(site?.ma).toBe(to.ma);
      expect(file.aroundMa).toBe(5);
      expect(
        site?.then[Math.round(to.ma / file.stepMa)]?.map((n) => n / file.scale).join(','),
      ).toBe(to.centre);
      expect(journeys.some((j) => j.from.pick === to.pick && j.to.pick === from.pick)).toBe(true);
    }
  });
  it('keeps the boundary window for the reef comparison and dates the forest separately', () => {
    const original = 'ma=251.9&dw=253,251&layers=temperature,synapsids';
    const journeys = new Map<string, URLSearchParams>();
    const questions = findQuestions('synapsids', 'lystrosaurus-across-ptb', 251.9, (journey) => {
      journeys.set(journey.to.layer, new URLSearchParams(crossingQuery(original, journey)));
    });
    for (const q of questions) q.run();
    expect(questions.find((q) => q.label.includes('reef'))?.explain).toContain(
      'Stay at 251.9 Ma',
    );
    expect(journeys.get('reefs')?.get('dw')).toBe('253,251');
    expect(journeys.get('reefs')?.get('layers')).toBe('temperature,reefs');
    expect(questions.find((q) => q.label.includes('forest'))?.explain).toContain('Go to 252 Ma');
    expect(journeys.get('trees')?.has('dw')).toBe(false);
    expect(journeys.get('trees')?.get('ma')).toBe('252');
  });

  it('offers the Laetoli trackways at their dated age even when the cursor is elsewhere', () => {
    const where = (ma: number) => findQuestions('apes', 'laetoli-g', ma, vi.fn())[0]?.explain;
    expect(where(3.66)).toContain('Stay at 3.66 Ma');
    expect(where(3.18)).toContain('Go to 3.66 Ma');
  });

  it('keeps the cursor only within the shared Hell Creek age range', () => {
    const question = (ma: number) =>
      findQuestions('dinosaurs', 'tyrannosaurus-hell-creek-juveniles', ma, vi.fn())[0]?.explain;
    for (const ma of [66, 70.5, 72.2])
      expect(question(ma)).toContain('Stay at ' + String(ma) + ' Ma');
    for (const ma of [65.9, 72.3]) expect(question(ma)).toContain('Go to 69.1 Ma');
  });
  it('limits the French trackway to its interval, even with the marker still visible', () => {
    const questions = (ma: number) =>
      findQuestions('feathers', 'archaeopteryx-berlin', ma, vi.fn()).filter((q) =>
        q.label.includes('France'),
      );
    expect(questions(145.06)[0]?.explain).toContain('Stay at 145.06 Ma');
    expect(questions(149.2)).toHaveLength(1);
    expect(questions(150)).toHaveLength(0);
    expect(questions(145)).toHaveLength(0);
  });
  it('uses the dated alternative even if the cursor is near Blue Beach', () => {
    const go = vi.fn();
    const next = findQuestions('tetrapods', 'acanthostega', 355, go).find((q) =>
      q.label.includes('Romer'),
    );
    expect(next?.explain).toContain('Go to 352.8 Ma');
    next?.run();
    expect(go).toHaveBeenCalledWith(expect.objectContaining({ ma: 352.8 }));
  });
  it('restores the source even if the new pick never opens', async () => {
    const store = createStore<ViewState>({
      ...defaultViewState(new Date()),
      ma: 147.1,
      layers: new Set(['feathers', 'impacts'] as const),
    });
    const sync = createUrlSync(browserUrlWriter(location, history));
    sync.update(store.get());
    sync.flush();
    const globe = { setCamera: vi.fn() };
    const opener = viewOpener({ store, sync: () => sync, globe, deepTime: { stopPlay: vi.fn() } });
    store.subscribe((state) => {
      sync.update(state);
    });
    const pick = vi.fn(() => false);
    followHistory({ window, store, sync, globe });
    const tell = vi.fn();
    const finds = mountFinds({
      host: window,
      store,
      step: vi.fn(),
      globe,
      tell,
      features: [
        { id: 'feathers', picks: 'feather' },
        { id: 'flight', picks: 'flight' },
      ],
      pick,
    });
    followFindHistory(window, finds, pick);
    for (const state of [null, 42, {}, { storyFind: false }]) {
      window.dispatchEvent(new PopStateEvent('popstate', { state }));
    }
    expect(tell).not.toHaveBeenCalled();
    finds.tell('feathers:archaeopteryx-berlin', { title: 'Berlin', facts: [], links: [] });
    const [q] = findQuestions('feathers', 'archaeopteryx-berlin', 147.1, (j) => {
      findRoutes(history, store, opener, finds, pick).cross?.(j);
    });
    expect(q?.explain).toContain('Stay at 147.1 Ma');
    q?.run();
    expect(pick).toHaveBeenCalledWith('flight:archaeopteryx-flight');
    expect(finds.told()).toBe('flight:archaeopteryx-flight');
    expect(history.state).toMatchObject({ storyFind: 'flight:archaeopteryx-flight' });
    expect(store.get().layers).toEqual(new Set(['impacts', 'flight']));
    expect(store.get().ma).toBe(147.1);
    history.back();
    await vi.waitFor(() => {
      expect(pick).toHaveBeenCalledWith('feather:chart:archaeopteryx-berlin');
    });
    expect(store.get().layers).toEqual(new Set(['feathers', 'impacts']));
    // Its name is said while its story is fetched again.
    expect(finds.told()).toBe('feathers:archaeopteryx-berlin');
    expect(tell.mock.lastCall?.[1]).toMatchObject({ card: { title: 'Berlin' } });
    sync.dispose();
  });
});

it('does not carry an old time window into the whale story', () => {
  const [question] = findQuestions('tetrapods', 'acanthostega', null, (journey) => {
    const query = new URLSearchParams(crossingQuery('ma=361.1&dw=360,362', journey));
    expect(query.get('layers')).toBe('seaReturns');
    expect(query.has('dw')).toBe(false);
    expect(query.get('ma')).toBe('49');
  });
  expect(question?.label).toContain('whale');
  question?.run();
});

it('leaves a find for its branch only when its age can be shown on the tree', () => {
  const store = createStore<ViewState>(defaultViewState(new Date()));
  const opener = viewOpener({
    store,
    sync: () => createUrlSync(browserUrlWriter(location, history)),
    globe: { setCamera: vi.fn() },
    deepTime: { stopPlay: vi.fn() },
  });
  const finds = fakeFinds([]);
  const routes = findRoutes({ back: vi.fn() }, store, opener, finds, vi.fn());
  const card = { title: 'Rex', facts: [], links: [] };
  for (const ma of [null, 541, 70]) {
    store.set((s) => ({ ...s, ma }));
    finds.tell('dinosaurs:rex', card);
    routes.branch?.('dinosaur:rex', 'dinosaurs', 38613);
    expect(store.get().lineages).toEqual(
      ma === 70 ? { group: 'dinosaurs', pick: 38613, at: 70 } : null,
    );
    expect(finds.told()).toBe(ma === 70 ? null : 'dinosaurs:rex');
  }
});

it('says which find Back is on its way to, and puts it away on an entry with none', () => {
  const host = new Window();
  const pick = vi.fn(() => false);
  const finds = fakeFinds([]);
  const leave = vi.spyOn(finds, 'leave');
  followFindHistory(host, finds, pick);
  const state = { storyFind: 'flight:missing', storyTitle: 'Wings' };
  host.dispatchEvent(new PopStateEvent('popstate', { state }));
  expect(finds.restore).toHaveBeenCalledWith({ pick: 'flight:missing', title: 'Wings' });
  expect(pick).toHaveBeenLastCalledWith('flight:chart:missing');
  expect(leave).not.toHaveBeenCalled();
  host.dispatchEvent(new PopStateEvent('popstate', { state: null }));
  expect(leave).toHaveBeenCalledOnce();
  expect(pick).toHaveBeenLastCalledWith('');
});

it('gives the way back while the next find is on its way', () => {
  const back = vi.fn();
  const finds = fakeFinds([]);
  const opener = { query: vi.fn() } as unknown as Parameters<typeof findRoutes>[2];
  const store = createStore<ViewState>(defaultViewState(new Date()));
  const [question] = findQuestions('feathers', 'archaeopteryx-berlin', 147.1, (journey) => {
    findRoutes({ back }, store, opener, finds, vi.fn()).cross?.(journey);
  });
  question?.run();
  const guide = vi.mocked(finds.wait).mock.lastCall?.[2] ?? [];
  expect(guide[0]?.textContent).not.toBe('');
  const button = guide[1];
  expect(button?.textContent).toBe('Return to previous fossil');
  button?.click();
  button?.click();
  expect(back).toHaveBeenCalledOnce();
});
