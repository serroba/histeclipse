// @vitest-environment happy-dom
/**
 * "Birds are living dinosaurs" walked from start to end as a reader does (#1922): the Life part,
 * the three find stories, the corner that tells of each, the address bar and Back, wired as `app.ts` wires them,
 * with the site's own data files. The browser test keeps only what needs a browser.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { beforeAll, describe, expect, it, vi } from 'vitest';

import { LIFE_GROUPS } from '../data/lifeStories';
import { viewOpener } from '../explore/open';
import { createStore } from '../state/store';
import { parseViewState } from '../state/url';
import { browserUrlWriter, createUrlSync } from '../state/urlSync';
import type { ViewState } from '../state/viewState';
import { mountThings } from '../ui/told/things';
import { dinosaursFeature } from './dinosaurs';
import type { AppCapabilities, FeatureCore } from './feature';
import { FEATHERS_STORY, feathersFeature } from './feathers';
import { followFindHistory } from './findHistory';
import { mountFinds } from './findsTold';
import { flightFeature } from './flight';
import { mountLife, type LifeContext } from './life';
import { mountJourney } from './lifeJourney';
import { mountFeatures } from './mounted';
import { followHistory } from './shell/history';

const DATA = join(import.meta.dirname, '../../public/data');
const served = (path: string): string => readFileSync(join(DATA, path), 'utf8');
const FILES: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    [...LIFE_GROUPS, 'pictures', 'museums', 'doors', 'door-readings', 'spread', 'living-birds'].map(
      (name) => [`life-stories/${name}.json`, served(`life-stories/${name}.json`)],
    ),
  ),
  ...Object.fromEntries(
    ['feathers', 'flight', 'dinosaurs'].map((name) => [`${name}.json`, served(`${name}.json`)]),
  ),
};
const FEATURES = [feathersFeature, flightFeature, dinosaursFeature];
const JD = 2461041.5;

/** The page as the app mounts it for this journey: what it shows, and a file held back. */
function mountPage(start: string) {
  history.replaceState(null, '', '/?' + start);
  const store = createStore<ViewState>(parseViewState(start, new Date()).state);
  const problems: string[] = [];
  const held = new Map<string, Promise<void>>();
  const asked: string[] = [];
  const fetchJson = (url: string): Promise<Response> => {
    asked.push(url);
    const name = url.replace('/data/', '');
    const body = FILES[name];
    if (body === undefined) return Promise.reject(new Error(`nothing served at ${url}`));
    return (held.get(name) ?? Promise.resolve()).then(() => new Response(body));
  };
  const view = document.createElement('div');
  document.body.append(view);
  const sync = createUrlSync(browserUrlWriter(location, history));
  const globe = { setCamera: vi.fn(), addLayer: () => ({ update: vi.fn() }), flyTo: vi.fn() };
  const deepTime = {
    chartSlot: document.createElement('div'),
    enterDeepTime: vi.fn(),
    playFrom: vi.fn(),
    playing: () => false,
    stopPlay: vi.fn(),
    step: (joined?: boolean) => {
      sync.step(joined);
    },
  };
  const notify = (message: string) => problems.push(message);
  const core: FeatureCore = {
    base: '/',
    fetchJson,
    globe,
    notify,
    change: (update) => {
      store.set(update);
    },
    refresh: () => {
      features.show(store.get(), JD);
    },
  };
  const life = mountLife({
    base: '/',
    fetchJson,
    store,
    notify,
    why: () => document.createElement('button'),
    globe,
    deepTime,
    // The finder offers the journey beside its stories.
    stories: [FEATHERS_STORY],
  } as unknown as LifeContext);
  const pick = (key: string): boolean => features.pick(key);
  const finds = mountFinds({
    host: window,
    store,
    step: () => {
      sync.step();
    },
    globe,
    tell: mountThings(view),
    features: FEATURES,
    pick,
  });
  const features = mountFeatures(FEATURES, core, {
    cards: { finds },
    deepTime: { chartSlot: deepTime.chartSlot, reportStory: life.reportStory },
    anchors: { open: vi.fn() },
    timeline: { playing: () => false },
  } as unknown as AppCapabilities);
  const opener = viewOpener({ store, deepTime, sync: () => sync, globe });
  store.subscribe((state, previous) => {
    features.redraw(state, previous, JD);
    life.render(state);
    sync.update(state);
  });
  mountJourney(store, opener, FEATURES, pick, finds);
  document.body.append(...life.elements, life.button);
  features.show(store.get(), JD);
  life.render(store.get());
  sync.update(store.get());
  sync.flush();
  followHistory({ window, store, sync, globe });
  followFindHistory(window, finds, pick);
  const guide = () =>
    [
      ...document.querySelectorAll<HTMLElement>('nav[aria-label="Birds are living dinosaurs"]'),
    ].find((nav) => nav.closest('dialog:not([open])') === null && nav.isConnected);
  const corner = () => view.querySelector<HTMLElement>('[data-testid="thing"]');
  return {
    store,
    corner,
    problems,
    asked,
    url: () => new URLSearchParams(location.search),
    /** Hold a data file back until the returned function lets it go. */
    hold(name: string): () => void {
      let release: () => void = () => undefined;
      held.set(
        name,
        new Promise<void>((resolve) => {
          release = resolve;
        }),
      );
      return () => {
        held.delete(name);
        release();
      };
    },
    guide,
    /** Click the guide's step whose label starts with `label`. */
    follow(label: string) {
      const buttons = [...(guide()?.querySelectorAll('button') ?? [])];
      const button = buttons.find((each) => each.textContent.startsWith(label));
      if (!button) throw new Error(`no step ${label} in ${guide()?.textContent ?? 'no guide'}`);
      button.click();
    },
    loading: () => corner()?.querySelector('.journey-loading') ?? null,
    finder: life.button,
  };
}

type Page = ReturnType<typeof mountPage>;

async function settled(page: Page, title: string): Promise<void> {
  await vi.waitFor(() => {
    expect(page.corner()?.querySelector('h3')?.textContent).toContain(title);
    expect(page.loading()).toBeNull();
  });
}

describe('the bird journey, walked from the Life catalogue', () => {
  let page: Page;
  beforeAll(() => {
    page = mountPage('ma=10&scale=all&layers=&projection=map');
  });

  it('starts at the chicken: the guide says 1 of 6 and the map stays a map', async () => {
    page.finder.click();
    const start = await vi.waitFor(() => {
      const button = [...document.querySelectorAll('button')].find(
        (each) => each.textContent === 'Birds are living dinosaurs',
      );
      expect(button).toBeDefined();
      return button;
    });
    start?.click();
    await vi.waitFor(() => {
      expect(page.guide()?.textContent).toContain('1 of 6');
    });
    expect(page.url().get('life')).toBe('birds:39340:99150');
    expect(page.url().get('projection')).toBe('map');
    expect(page.guide()?.textContent).toContain('Chickens are living dinosaurs');
  });

  it('follows the evidence to the Berlin specimen, loading it in the corner', async () => {
    const release = page.hold('feathers.json');
    page.follow('Follow the evidence');
    await vi.waitFor(() => {
      expect(page.loading()?.textContent).toBe('Loading evidence…');
    });
    expect(page.guide()?.textContent).toContain('2 of 6');
    release();
    await settled(page, 'Berlin specimen');
    expect(page.url().get('ma')).toBe('147.1');
    expect(page.url().get('layers')).toBe('feathers');
  });

  it('says it is loading while the wings’ file is on its way, in the same corner', async () => {
    const corner = page.corner();
    const release = page.hold('flight.json');
    page.follow('Could it fly?');
    expect(page.loading()).not.toBeNull();
    expect(page.guide()?.textContent).toContain('3 of 6');
    await vi.waitFor(() => {
      expect(page.asked).toContain('/data/flight.json');
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(page.loading()?.textContent).toBe('Loading evidence…');
    release();
    await settled(page, 'wing bones built for flapping');
    expect(page.corner()).toBe(corner);
  });

  it('goes Back to the Berlin specimen and Forward to the wings', async () => {
    history.back();
    await settled(page, 'Berlin specimen');
    expect(page.url().get('layers')).toBe('feathers');
    history.forward();
    await settled(page, 'wing bones built for flapping');
    expect(page.guide()?.textContent).toContain('3 of 6');
  });

  it('visits Tanis, then the penguin in New Zealand at 60 Ma', async () => {
    page.follow('Visit the impact site');
    await settled(page, 'Tanis');
    expect(page.url().get('ma')).toBe('66');
    page.follow('Look for birds');
    await vi.waitFor(() => {
      expect(page.guide()?.textContent).toContain('5 of 6');
    });
    expect(page.corner()).toBeNull();
    expect(page.url().get('ma')).toBe('60');
    expect(page.url().get('life')).toBe('birds:36626:139506');
  });

  it('ends at the emu, still on the map, and lists the animals met in My journey', async () => {
    page.follow('Meet the emu');
    await vi.waitFor(() => {
      expect(page.guide()?.textContent).toContain('6 of 6');
    });
    expect(page.guide()?.textContent).toContain('share a common ancestor');
    expect(page.url().get('life')).toBe('birds:39286:173845');
    expect(page.url().get('projection')).toBe('map');
    page.guide()?.querySelector<HTMLButtonElement>('button[aria-label="My journey"]')?.click();
    await vi.waitFor(() => {
      const journey = document.querySelector('.journey-page[open]');
      expect(journey?.textContent).toContain('Gallus');
      expect(journey?.textContent).toContain('Dromaius');
    });
    expect(page.problems).toEqual([]);
  });
});
