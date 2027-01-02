// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { FIRST_HOUR_MS } from './nucleosynthesis';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { GW150914_CARD, GW170817_CARD, HEAVY_ELEMENTS_CARD } from './eventCard';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { WaveView, WaveViewOptions } from './waveView';
import { mountWave, type WaveContext } from './body';

interface Mounted {
  readonly views: {
    options: WaveViewOptions;
    view: Record<keyof WaveView, ReturnType<typeof vi.fn>>;
  }[];
  readonly store: ReturnType<typeof createStore<ViewState>>;
  readonly notify: ReturnType<typeof vi.fn>;
  readonly controlShower: ReturnType<typeof vi.fn>;
  readonly played: ReturnType<typeof vi.fn>;
  readonly fetched: string[];
  readonly part: ReturnType<typeof mountWave>;
}

// From the repository's root, where the tests run: in this environment the module's own URL is
// the page's, not a file's.
const measured = readFileSync('public/data/gw150914.json', 'utf8');
const recorded = readFileSync('public/data/gw170817.json', 'utf8');

function mount(fails: 'view' | 'data' | null = null): Mounted {
  const store = createStore<ViewState>(defaultViewState(new Date('2026-01-01T00:00:00Z')));
  const notify = vi.fn();
  const controlShower = vi.fn();
  const played = vi.fn();
  const views: Mounted['views'] = [];
  const fetched: string[] = [];
  const context: WaveContext = {
    base: '/',
    fetchJson: (url) => {
      fetched.push(url);
      return Promise.resolve(
        fails === 'data'
          ? new Response('', { status: 404 })
          : new Response(url.endsWith('gw170817.json') ? recorded : measured),
      );
    },
    store,
    notify,
    why: () => document.createElement('button'),
    goToDeepTime: () => undefined,
    timeline: {
      travelling: () => false,
      playing: () => false,
      paused: () => false,
      oldest: () => 540,
      earthFace: (jd) => jd,
    },
    deltaT: () => {
      throw new Error('no ΔT here');
    },
    ephemerides: {
      moon: () => null,
      moonAt: () => null,
      planets: () => null,
      loadPlanets: () => Promise.reject(new Error('none')),
      planetPositions: () => null,
      planetsSeen: () => [],
    },
    stop: vi.fn(),
    sync: { step: vi.fn() },
    globe: { controlShower, setCamera: vi.fn(), addLayer: vi.fn() },
    audio: () => {
      played();
      throw new Error('no sound here');
    },
    loadView: () =>
      fails === 'view'
        ? Promise.reject(new Error('no WebGL'))
        : Promise.resolve({
            mountWaveView: (_host: HTMLElement, options: WaveViewOptions) => {
              const view = {
                setChapter: vi.fn(),
                setPlaying: vi.fn(),
                toggleJourney: vi.fn(),
                restart: vi.fn(),
                seek: vi.fn(),
                trace: vi.fn(),
                visit: vi.fn(),
                dispose: vi.fn(),
              };
              views.push({ options, view });
              return view;
            },
          }),
  };
  const part = mountWave(context);
  document.body.append(...part.elements);
  store.subscribe((state) => {
    part.render(state);
  });
  return { views, store, notify, controlShower, played, fetched, part };
}

const settled = (): Promise<unknown> => new Promise((resolve) => setTimeout(resolve, 0));
/** What the stage tells is known of the wave; null while it is folded away. */
const known = (): string | null => {
  const told = document.querySelector<HTMLElement>('.wave-known');
  return told?.hidden === false ? told.textContent : null;
};
const said = ({ title, facts }: MarkerCardContent): string => `${title}${facts[0]?.[0] ?? ''}`;
const open = (store: Mounted['store']): void => {
  store.set((state) => ({ ...state, wave: 'gw150914' }));
};
const stage = (): HTMLElement => {
  const found = document.querySelector<HTMLElement>('.wave-stage');
  if (found === null) throw new Error('no stage');
  return found;
};
const click = (label: string): void => {
  [...stage().querySelectorAll('button')].find((button) => button.textContent === label)?.click();
};

describe('a gravitational wave passing, as a part of the page (#829)', () => {
  afterEach(() => {
    document.body.replaceChildren();
    document.documentElement.classList.remove('is-explaining');
  });

  it('Given no wave named, Then nothing shows', () => {
    const { part } = mount();
    part.render(defaultViewState(new Date('2026-01-01T00:00:00Z')));
    expect(stage().hidden).toBe(true);
    expect(
      part.watches({ wave: 'gw150914', waveChapter: 'journey', ma: null } as ViewState),
    ).toEqual(['gw150914', 'journey', false]);
  });

  it('Given the wave named, Then the view opens over a covered globe, saying how far it is stretched', async () => {
    const { views, store, controlShower } = mount();
    open(store);
    await settled();
    expect(stage().hidden).toBe(false);
    expect(document.querySelector<HTMLElement>('[data-testid="wave-3d"]')?.hidden).toBe(false);
    expect(controlShower).toHaveBeenCalledWith('cover');
    expect(document.documentElement.classList.contains('is-explaining')).toBe(true);
    expect(document.querySelector('[data-testid="wave-scale"]')?.textContent).toContain('10²⁰');
    expect(views).toHaveLength(1);
    views[0]?.options.onMoment('The merger · 150 Hz', false);
    expect(document.querySelector('[data-testid="wave-moment"]')?.textContent).toBe(
      'The merger · 150 Hz',
    );
  });

  it('Given it open, When paused and started again, Then the view is told', async () => {
    const { views, store } = mount();
    open(store);
    await settled();
    const view = views[0]?.view;
    click('Pause');
    expect(view?.setPlaying).toHaveBeenLastCalledWith(false);
    click('Start again');
    expect(view?.restart).toHaveBeenCalled();
    expect(view?.setPlaying).toHaveBeenLastCalledWith(true);
  });

  it('Given it open, When closed or Escape is pressed, Then the view goes and the globe shows', async () => {
    const { views, store, controlShower } = mount();
    open(store);
    await settled();
    click('Close');
    expect(store.get().wave).toBeNull();
    expect(views[0]?.view.dispose).toHaveBeenCalled();
    expect(stage().hidden).toBe(true);
    expect(controlShower).toHaveBeenLastCalledWith('uncover');

    open(store);
    await settled();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(store.get().wave).toBeNull();
  });

  it('Given it closed before its code has loaded, Then no view is made', async () => {
    const { views, store } = mount();
    open(store);
    store.set((state) => ({ ...state, wave: null }));
    await settled();
    expect(views).toHaveLength(0);
  });

  it('Given the view cannot be drawn, Then the reader is told and it closes', async () => {
    const { store, notify } = mount('view');
    open(store);
    await settled();
    expect(notify).toHaveBeenCalledWith('Could not draw the wave: no WebGL');
    expect(store.get().wave).toBeNull();
  });

  it('Given the measured wave cannot be fetched, Then the reader is told, and it is asked for again next time', async () => {
    const { store, notify, fetched } = mount('data');
    open(store);
    await settled();
    expect(notify.mock.calls[0]?.[0]).toMatch(
      /^Could not draw the wave: GET \/data\/gw150914\.json failed/,
    );
    open(store);
    await settled();
    expect(fetched).toEqual(['/data/gw150914.json', '/data/gw150914.json']);
  });

  it('Given it open, Then it plays the measured wave, fetched once, and the stage tells what is known of it', async () => {
    const { views, store, fetched } = mount();
    open(store);
    await settled();
    expect(views[0]?.options.wave.peak).toBeGreaterThan(0.8e-21);
    click('About GW150914');
    expect(known()).toContain(said(GW150914_CARD));
    expect(document.querySelector('dialog')).toBeNull();
    // The button that opened it folds it away, and so does Escape, before it closes the story.
    click('About GW150914');
    expect(known()).toBeNull();
    click('About GW150914');
    const escape = () =>
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    escape();
    expect(known()).toBeNull();
    expect(store.get().wave).toBe('gw150914');
    click('Close');
    open(store);
    await settled();
    expect(fetched).toEqual(['/data/gw150914.json']);
  });

  it('Given it open, When Livingston is chosen, Then the detector shows with both detectors plotted, the clock following', async () => {
    const { views, store } = mount();
    open(store);
    await settled();
    expect(stage().dataset['chapter']).toBe('source');
    const plot = stage().querySelector<HTMLElement>('.wave-plot');
    expect(plot?.hidden).toBe(true);
    click('At Livingston');
    expect(views[0]?.view.setChapter).toHaveBeenLastCalledWith('detector');
    expect(stage().dataset['chapter']).toBe('detector');
    expect(plot?.hidden).toBe(false);
    expect(plot?.querySelector('[data-testid="strain-h1"]')).not.toBeNull();
    views[0]?.options.onTime?.(0);
    expect(plot?.querySelector('[data-testid="strain-clock"]')?.textContent).toMatch(
      /^09:50:45\.4\d\d UTC$/,
    );
    click('Space');
    expect(views[0]?.view.setChapter).toHaveBeenLastCalledWith('space');
    click('The source');
    expect(views[0]?.view.setChapter).toHaveBeenLastCalledWith('source');
    expect(stage().textContent).toContain('not to scale');
  });

  it('Given what is known of it open, When the story is asked for from there, Then the story plays from its start', async () => {
    const { views, store } = mount();
    store.set((state) => ({ ...state, wave: 'gw150914', waveChapter: 'detector' }));
    await settled();
    click('About GW150914');
    click('Play the story from its start');
    expect(known()).toBeNull();
    expect(store.get().waveChapter).toBe('source');
    expect(views[0]?.view.setChapter).toHaveBeenLastCalledWith('source');
    expect(views[0]?.view.restart).toHaveBeenCalled();
  });

  it('Given the sound, Then it plays only when asked, and says so if it cannot', async () => {
    const { store, played, notify } = mount();
    click('Hear it');
    expect(played).not.toHaveBeenCalled();
    open(store);
    await settled();
    expect(played).not.toHaveBeenCalled();
    expect(stage().textContent).toContain('plays the chirp slowed 10 times and raised two octaves');
    click('Hear it');
    expect(played).toHaveBeenCalledTimes(1);
    expect(notify).toHaveBeenCalledWith('Could not play the sound: no sound here');
  });

  it('Given the story open, When it is stepped or a chapter ends, Then it goes on, and the link says where', async () => {
    const { views, store } = mount();
    open(store);
    await settled();
    expect(views[0]?.options.chapter).toBe('source');
    click('Next');
    expect(store.get().waveChapter).toBe('journey');
    expect(views[0]?.view.setChapter).toHaveBeenLastCalledWith('journey');
    click('Back');
    click('Back');
    expect(store.get().waveChapter).toBe('source');
    views[0]?.options.onChapterEnd?.();
    expect(store.get().waveChapter).toBe('journey');
    store.set((state) => ({ ...state, waveChapter: 'detector' }));
    views[0]?.options.onChapterEnd?.();
    click('Next');
    expect(store.get().waveChapter).toBe('detector');
    expect(views[0]?.options.atLivingston).toBeGreaterThan(0.4);
    expect(views[0]?.options.explorer).toBeDefined();
  });

  it('Given a link to a chapter, Then the story opens there', async () => {
    const { views, store } = mount();
    store.set((state) => ({ ...state, wave: 'gw150914', waveChapter: 'journey' }));
    await settled();
    expect(views[0]?.options.chapter).toBe('journey');
    expect(stage().dataset['chapter']).toBe('journey');
    views[0]?.options.onMoment('1.30 billion years to go', true);
    click('See Earth');
    expect(views[0]?.view.toggleJourney).toHaveBeenCalledOnce();
    views[0]?.options.onMoment('Reaching Earth', false);
    click('See origin');
    expect(views[0]?.view.toggleJourney).toHaveBeenCalledTimes(2);
    expect(store.get().waveChapter).toBe('journey');
  });

  it('Given GW170817 named (#990), Then its story opens with its neutron stars, its own words and card, fetching only what was recorded', async () => {
    const { views, store, fetched, played } = mount();
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'journey' }));
    await settled();
    expect(fetched).toEqual(['/data/gw170817.json']);
    expect(views[0]?.options.bodies.kind).toBe('neutron stars');
    expect(views[0]?.options.chapter).toBe('journey');
    expect(views[0]?.options.journey.heard).toEqual(['V1', 'L1', 'H1']);
    expect(views[0]?.options.wave.end).toBe(0);
    expect(views[0]?.options.atLivingston).toBeCloseTo(4.4155, 9);
    expect(stage().querySelector('.wave-title')?.textContent).toContain('neutron stars');
    expect(stage().dataset['wave']).toBe('gw170817');
    expect(stage().textContent).toContain('two neutron stars');
    expect(stage().textContent).toContain('at its own pitch');
    const shown = [...stage().querySelectorAll<HTMLButtonElement>('.wave-chapter')]
      .filter((button) => button.hidden === false)
      .map((button) => button.textContent);
    expect(shown).toEqual(['The source', 'The kilonova', 'The journey', 'Space', 'At Livingston']);
    click('Next');
    expect(store.get().waveChapter).toBe('space');
    click('At Livingston');
    // What the three detectors recorded, as time against frequency (#1000).
    const plot = stage().querySelector<HTMLElement>('.wave-plot');
    expect(plot?.hidden).toBe(false);
    for (const detector of ['h1', 'l1', 'v1']) {
      expect(plot?.querySelector(`[data-testid="recorded-${detector}"]`)).not.toBeNull();
    }
    expect(plot?.querySelectorAll('[data-testid="recorded-gate"]')).toHaveLength(1);
    views[0]?.options.onTime?.(0);
    expect(plot?.querySelector('[data-testid="strain-clock"]')?.textContent).toMatch(
      /^12:41:04\.41\d UTC$/,
    );
    click('About GW170817');
    expect(known()).toContain(said(GW170817_CARD));
    // Read on as the story goes to its next chapter by itself.
    views[0]?.options.onChapterEnd?.();
    expect(known()).toContain(said(GW170817_CARD));
    click('Hear it');
    expect(played).toHaveBeenCalledTimes(1);
  });

  it('Given GW170817 open, When GW150914 is named, Then the black holes and their plot come back', async () => {
    const { views, store } = mount();
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'detector' }));
    await settled();
    store.set((state) => ({ ...state, wave: 'gw150914' }));
    await settled();
    expect(views[0]?.view.dispose).toHaveBeenCalled();
    expect(views[1]?.options.bodies.kind).toBe('black holes');
    expect(views[1]?.options.chapter).toBe('detector');
    expect(stage().querySelector<HTMLElement>('.wave-plot')?.hidden).toBe(false);
    expect(stage().querySelector('.wave-title')?.textContent).toContain('GW150914');
  });

  it('keeps the cloud time while exploring separate nuclei, playing or paused', async () => {
    const { views, store } = mount();
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'kilonova' }));
    await settled();
    const view = views[0];
    const show = (ms: number) => view?.options.onGlow?.(ms);
    const caption = document.querySelector('.glow-caption');
    const choices = document.querySelector<HTMLElement>('.element-choices');
    const jump = document.querySelector<HTMLButtonElement>('.nucleus-jump');
    const time = FIRST_HOUR_MS + 7000;
    show(time);
    jump?.click();
    expect(view?.view.seek).toHaveBeenLastCalledWith(0, undefined);
    show(0);
    expect(caption?.textContent).toContain('Time scales vary');
    show(4200);
    expect(choices?.hidden).toBe(false);
    choices?.querySelectorAll('button')[1]?.click();
    expect(view?.view.seek).toHaveBeenLastCalledWith(13600, undefined);
    expect(view?.view.setPlaying).toHaveBeenLastCalledWith(true);
    show(16000);
    expect(caption?.textContent).toContain('Strontium-88');
    expect(caption?.textContent).toContain('minutes');
    expect(choices?.querySelector('[aria-pressed=true]')?.textContent).toBe('Strontium');
    click('Pause');
    choices?.querySelectorAll('button')[2]?.click();
    expect(view?.view.seek).toHaveBeenLastCalledWith(19800, undefined);
    expect(view?.view.setPlaying).toHaveBeenLastCalledWith(false);
    show(23000);
    expect(caption?.textContent).toContain('Gold-197');
    expect(caption?.textContent).toContain('79 protons');
    jump?.click();
    expect(view?.view.seek).toHaveBeenLastCalledWith(time, undefined);
    show(time);
    expect(choices?.hidden).toBe(true);
    jump?.click();
    expect(view?.view.seek).toHaveBeenLastCalledWith(3900, undefined);
    show(27000);
    expect(caption?.textContent).toContain('first hour');
  });

  it('Given GW170817’s kilonova (#992), Then its gold and platinum card is offered there, and only there', async () => {
    const { views, store } = mount();
    const more = (): HTMLButtonElement | undefined =>
      [...stage().querySelectorAll('button')].find(
        (made) => made.textContent === 'Gold and platinum',
      );
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'kilonova' }));
    await settled();
    expect(views[0]?.options.chapter).toBe('kilonova');
    const slider = stage().querySelector<HTMLInputElement>('.glow-clock input');
    if (!slider) throw new Error('Missing kilonova clock');
    const view = views[0];
    view?.options.onGlow?.(FIRST_HOUR_MS);
    expect(document.querySelector('.glow-caption')?.textContent).toContain('Radioactive decay');
    view?.options.onGlow?.(FIRST_HOUR_MS + 26000);
    expect(slider.value).toBe(String(FIRST_HOUR_MS + 24000));
    expect(document.querySelector('.glow-caption')?.textContent).toContain('red glow');
    slider.value = '10000';
    slider.dispatchEvent(new Event('input'));
    expect(view?.view.setPlaying).toHaveBeenCalledWith(false);
    expect(view?.view.seek).toHaveBeenCalledWith(10000, undefined);
    view?.options.onGlow?.(10000);
    expect(document.querySelector('.glow-caption')?.textContent).toContain('Copper-78');
    expect(document.querySelector('.nucleus-key')?.textContent).toContain('29 protons');
    view?.options.onGlow?.(FIRST_HOUR_MS + 10000);
    expect(document.querySelector('.glow-caption')?.textContent).toContain('polar plumes');
    view?.options.onGlow?.(FIRST_HOUR_MS + 15000);
    expect(document.querySelector('.glow-caption')?.textContent).toContain('blue light fades');
    expect(stage().textContent).toContain('AT 2017gfo');
    expect(more()?.hidden).toBe(false);
    expect(stage().querySelector<HTMLElement>('[data-testid="wave-scale"]')?.hidden).toBe(true);
    click('Gold and platinum');
    expect(known()).toContain(said(HEAVY_ELEMENTS_CARD));
    click('The source');
    expect(more()?.hidden).toBe(true);
    // Its facts go with the chapter that offers them.
    expect(known()).toBeNull();
    expect(slider.parentElement?.hidden).toBe(false);
    expect(document.querySelector<HTMLElement>('.glow-caption')?.hidden).toBe(false);
    view?.options.onGlow?.(-2000);
    expect(store.get().waveChapter).toBe('kilonova');
    view?.options.onGlow?.(-2050);
    expect(store.get().waveChapter).toBe('source');
    click('Next');
    expect(store.get().waveChapter).toBe('kilonova');
    view?.options.onChapterEnd?.();
    expect(store.get().waveChapter).toBe('journey');
    expect(slider.parentElement?.hidden).toBe(true);
    click('Kilonova');
    expect(store.get().waveChapter).toBe('kilonova');
    store.set((state) => ({ ...state, wave: 'gw150914', waveChapter: 'source' }));
    await settled();
    expect(more()).toBeUndefined();
    // GW150914 has no second card: its button, hidden, does nothing.
    [...stage().querySelectorAll('button')].find((made) => made.textContent === '')?.click();
    expect(known()).toBeNull();
  });

  it('Given what GW170817’s detectors recorded cannot be fetched (#1000), Then the story plays without it, and says so', async () => {
    const { views, store, notify } = mount('data');
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'detector' }));
    await settled();
    expect(views).toHaveLength(1);
    expect(notify).toHaveBeenCalledWith(
      expect.stringContaining('Could not draw what the detectors recorded'),
    );
    expect(stage().querySelector<HTMLElement>('.wave-plot')?.hidden).toBe(true);
    expect(store.get().wave).toBe('gw170817');
  });

  it('Given GW170817 left for GW150914 before what it recorded has come (#1000), Then GW150914’s plot stays', async () => {
    const { store } = mount();
    store.set((state) => ({ ...state, wave: 'gw170817', waveChapter: 'detector' }));
    store.set((state) => ({ ...state, wave: 'gw150914' }));
    await settled();
    await settled();
    const plot = stage().querySelector<HTMLElement>('.wave-plot');
    expect(plot?.querySelector('[data-testid="strain-h1"]')).not.toBeNull();
    expect(plot?.querySelector('[data-testid="recorded-h1"]')).toBeNull();
  });
});

it('keeps the galaxy card and camera through the wave and a visit to early humanity', async () => {
  const { store, views } = mount();
  const before = { ...store.get(), cosmos: 'galaxy-ngc4993' };
  store.set({ ...before, wave: 'gw170817', waveChapter: 'journey' });
  await settled();
  expect(store.get().cosmos).toBeNull();
  click('Earth history & evidence');
  click('Early humans · 315 ka');
  expect(store.get().ma).toBe(0.315);
  expect(store.get().layers.has('humans')).toBe(true);
  expect(store.get().humanSpecies).toBe('sapiens');
  expect(stage().hidden).toBe(true);
  expect(views[0]?.view.visit).toHaveBeenLastCalledWith(true);
  document.querySelector<HTMLButtonElement>('.wave-return')?.click();
  expect(store.get().ma).toBeNull();
  expect(stage().hidden).toBe(false);
  expect(views[0]?.view.setPlaying).toHaveBeenLastCalledWith(false);
  click('At Livingston');
  click('Trace back to origin');
  expect(store.get().waveChapter).toBe('journey');
  expect(views[0]?.view.trace).toHaveBeenCalledOnce();
  click('Close');
  expect(store.get()).toEqual(before);
  document.body.replaceChildren();
});

describe('following the explorer camera', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });
  it.each(['gw150914', 'gw170817'] as const)(
    'visits the merger and impact during %s',
    async (wave) => {
      const { store, views } = mount();
      store.set((s) => ({ ...s, wave, waveChapter: 'journey' }));
      await settled();
      const visit = (label: string) => {
        click('Earth history & evidence');
        click(label);
        expect(stage().hidden).toBe(true);
      };
      const resume = () => document.querySelector<HTMLButtonElement>('.wave-return')?.click();
      visit(wave === 'gw150914' ? 'Merger · 1.3 Ga' : 'Merger · 130 Ma');
      expect(store.get().deepScale).toBe(wave === 'gw150914' ? 'eons' : 'all');
      expect(store.get().ma).toBe(wave === 'gw150914' ? 1300 : 130);
      resume();
      visit('Chicxulub · 66 Ma');
      expect(store.get().layers.has('impacts')).toBe(true);
      expect(store.get().ma).toBe(66);
      resume();
      expect(views[0]?.view.seek).toHaveBeenCalledTimes(2);
      expect(stage().classList.contains('expanded')).toBe(false);
      click('Close');
    },
  );

  it('pauses when the reader takes the rail, and allows scrubbing or choosing a stop', async () => {
    const { store, views } = mount();
    store.set((s) => ({ ...s, wave: 'gw170817', waveChapter: 'journey' }));
    await settled();
    const rail = document.createElement('div');
    rail.className = 'zoom-rail';
    document.body.append(rail);
    const first = views[0];
    if (!first) throw new Error('missing view');
    first.options.onProgress?.(-5000);
    expect(stage().textContent).toContain('Follow wave now');
    click('Follow wave now');
    expect(first.view.seek).toHaveBeenLastCalledWith(0, undefined);
    expect(first.view.setPlaying).toHaveBeenLastCalledWith(true);
    first.options.onProgress?.(750);
    expect(stage().textContent).toContain('Trace back to origin');
    const slider = stage().querySelector<HTMLInputElement>('input');
    if (!slider) throw new Error('no transport');
    expect(slider.value).toBe('750');
    rail.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(first.view.setPlaying).toHaveBeenLastCalledWith(false);
    slider.value = '2020';
    slider.dispatchEvent(new Event('input'));
    expect(first.view.seek).toHaveBeenLastCalledWith(2020, undefined);
    click('Milky Way');
    expect(first.view.seek).toHaveBeenLastCalledWith(8400, 'glide');
    first.options.onOrigin?.();
    first.options.onMoment('At the source', true);
    first.options.onMoment('At the source', true);
    expect(slider.getAttribute('aria-valuetext')).toBe('At the source');
    click('Earth history & evidence');
    click('Next');
    expect(stage().classList.contains('expanded')).toBe(false);
    first.view.setPlaying.mockClear();
    rail.dispatchEvent(new WheelEvent('wheel', { bubbles: true }));
    expect(first.view.setPlaying).not.toHaveBeenCalled();
    click('Close');
  });
});
