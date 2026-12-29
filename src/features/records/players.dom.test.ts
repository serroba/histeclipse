// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../public/data/sky.json' with { type: 'json' };
import { testSky } from '../../tablets/testSky';
import { createStore } from '../../state/store';
import { parseViewState } from '../../state/url';
import { studyStop, describeStudy } from '../studyStops';
import { defaultViewState, initialInvestigation, type Investigation } from '../../state/viewState';
import { recordBanner } from './recordBanner';
import { studyCases } from './studyCase';
import { createStudy } from './study';
import { investigations, type StudyContext } from './investigations';
// Keep the real ephemerides, sky controls and clocks. Only replace the WebGL canvas.
vi.mock('../../sky/skyScene', () => ({
  createSkyScene: (field: HTMLElement) => ({
    setVisible: (show: boolean) => {
      field.hidden = !show;
    },
    setLook: (look: unknown) => {
      field.dataset['look'] = JSON.stringify(look);
    },
    setMoment: vi.fn(),
    setMarks: vi.fn(),
    onLookChange: (fn: (value: unknown) => void) => {
      field.addEventListener('look', (e) => {
        fn((e as CustomEvent<unknown>).detail);
      });
    },
    onTap: (fn: (value: unknown) => void) => {
      field.addEventListener('tap', (e) => {
        fn((e as CustomEvent<unknown>).detail);
      });
    },
  }),
}));

function setup() {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const store = createStore(defaultViewState(new Date()));
  const root = document.createElement('div');
  const bottom = document.createElement('div');
  const hud = document.createElement('div');
  const container = document.createElement('div');
  root.append(hud, container, bottom);
  document.body.append(root);
  const notify = vi.fn<(message: string, retry: () => void) => void>();
  const context = {
    root,
    store,
    notify,
    layout: () => ({ hud, bottom }),
    stop: vi.fn(),
    join: vi.fn(),
    flush: vi.fn(),
    globe: { setCamera: vi.fn(), addLayer: () => ({ update: vi.fn() }) },
    sky: { container, setMarks: vi.fn(), setMoment: vi.fn(), setInsets: vi.fn() },
    base: '/',
    fetchJson: () => Promise.resolve(Response.json(catalogue)),
    deltaT: () => ({
      seconds: testSky.deltaT.bind(testSky),
      uncertaintySeconds: testSky.uncertaintySeconds.bind(testSky),
    }),
    ephemerides: {
      moon: () => testSky.moon,
      loadPlanets: () => Promise.resolve(testSky.planets),
      planetsSeen: () => [{ name: 'Mars', magnitude: 1, direction: [1, 0, 0] }],
    },
  } as unknown as StudyContext;
  return { context, store, root, notify };
}
async function mounted(id: Investigation['id']) {
  const { context, store, root } = setup();
  const check = vi.fn();
  const study = await createStudy(context, testSky, check);
  store.subscribe((state) => {
    study.render(state);
  });
  study.enter(initialInvestigation(id));
  return { store, root, check, study };
}
afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, '', '/');
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function find<T extends HTMLElement = HTMLElement>(selector: string, kind?: new () => T): T {
  const node = document.querySelector<T>(selector);
  if (!node || (kind && !(node instanceof kind))) throw new Error(selector);
  return node;
}
function click(name: string) {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === name);
  if (!button) throw new Error(name);
  button.click();
}
function choose(name: string, value: string) {
  const select = find('[aria-label="' + name + '"]', HTMLSelectElement);
  select.value = value;
  select.dispatchEvent(new Event('change'));
}
function scrub(value: string) {
  const slider = find('input[type=range]', HTMLInputElement);
  slider.value = value === 'end' ? slider.max : value;
  slider.dispatchEvent(new Event('input'));
}
it('keeps the app on the selected night from Jerusalem to both cameras and back', async () => {
  const { store, root } = await mounted('herod');
  const first = store.get();
  expect(first.mode).toBe('sky');
  expect(first.time.date.year).toBe(-3);
  expect(root.querySelector('dialog')).toBeNull();
  click('Compare');
  expect(find('.lift-pair').textContent).toMatch(/Partial eclipse.*Total eclipse/);
  click('1 BCE');
  expect(store.get().time.date.year).toBe(0);
  choose('Align nights', 'sunset');
  expect(store.get().investigation?.minute).toBe(0);
  scrub('end');
  expect(store.get().investigation?.minute).toBeGreaterThan(600);
  choose('Align nights', 'peak');
  scrub('30');
  expect(find('.study-clock output').textContent).toContain('before');
  scrub('330');
  expect(find('.study-clock output').textContent).toContain('after');
  click('Peak');
  find('[data-year="4"] .lift-visit', HTMLButtonElement).click();
  expect(store.get().mode).toBe('sky');
  expect(store.get().time).toEqual(first.time);
  store.set((s) => ({ ...s, look: { ...s.look, fov: 25 } }));
  expect(store.get().investigation?.view).toBe('observer');
  click('Earth');
  expect(store.get().mode).toBe('globe');
  store.set((s) => ({ ...s, location: null }));
  await Promise.resolve();
  expect(store.get().investigation).toBeNull();
  expect(root.classList.contains('in-study')).toBe(false);
});
it('changes the day in both timelines, keeps edits, and restores the original night', async () => {
  const { store } = await mounted('herod');
  const original = store.get().time;
  click('Evidence');
  expect(find('.case-body').textContent).toContain('Josephus');
  find('.case-guide footer .case-next', HTMLButtonElement).click();
  scrub('29');
  expect(store.get().investigation?.day).toEqual(29);
  expect(store.get().time).not.toEqual(original);
  click('Evidence');
  const nights = find('.case-guide footer button', HTMLButtonElement);
  expect(nights.textContent).toContain('Eclipse maximum');
  expect(find('.case-guide footer .case-next').textContent).toContain('Day 29');
  nights.click();
  expect(document.activeElement).toBe(find('.study-clock input'));
  expect(store.get().investigation).toMatchObject({ view: 'compare', minute: 180, day: 29 });
  click('Days to Passover');
  click('Edit durations');
  const field = find('.pass-event input', HTMLInputElement);
  field.value = '7';
  field.dispatchEvent(new Event('input'));
  expect(store.get().investigation?.durations).toContain(7);
  expect(find('.pass-event input')).toBe(field);
  find('.pass-choices button', HTMLButtonElement).click();
  expect(store.get().investigation?.durations).toBeUndefined();
  click('Sky');
  expect(store.get().time).toEqual(original);
  click('World timeline');
  expect(store.get().mode).toBe('sky');
  expect(store.get().investigation).toBeNull();
});
it('synchronises the night and pauses on scrubbing, timeline changes and the end', async () => {
  const { store } = await mounted('herod');
  vi.useFakeTimers();
  click('Compare');
  click('▶');
  find('.lift-field').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
  vi.advanceTimersByTime(500);
  expect(store.get().investigation?.pan?.altitude).toBeCloseTo(0.85 / 8);
  expect(store.get().investigation?.minute).toBeGreaterThan(180);
  click('Ⅱ');
  const previous = store.get();
  click('1 BCE');
  click('▶');
  vi.advanceTimersByTime(500);
  store.set(previous);
  vi.advanceTimersByTime(500);
  expect(store.get().investigation).toEqual(previous.investigation);
  expect(find('.study-clock button').getAttribute('aria-label')).toBe('Play');
  scrub('359');
  click('▶');
  vi.advanceTimersByTime(500);
  expect(store.get().investigation?.minute).toBe(360);
  click('▶');
  vi.advanceTimersByTime(100);
  expect(store.get().investigation?.minute).toBeLessThan(3);
  click('→');
  vi.advanceTimersByTime(500);
  expect(store.get().investigation?.minute).toBe(0);
  click('▶');
  vi.advanceTimersByTime(100);
  expect(store.get().investigation?.minute).toBeGreaterThan(357);
  scrub('172');
  vi.advanceTimersByTime(500);
  expect(store.get().investigation?.minute).toBe(172);
  click('←');
  click('Days to Passover');
  click('▶');
  vi.advanceTimersByTime(600);
  expect(store.get().investigation?.day).toBeGreaterThan(0);
  click('Shorter example');
  expect(find('.study-clock button').getAttribute('aria-label')).toBe('Play');
});
it(
  'compares tablet readings, centres planets and restores the evidence',
  { timeout: 120000 },
  async () => {
    const { store, check } = await mounted('jerusalem');
    expect(store.get().years).toBe('babylonian');
    click('Compare');
    const pair = find('.lift-pair');
    expect(pair.textContent).toContain('10 May 588 BCE');
    choose('Centre both skies on', 'Mars');
    const field = find('.lift-field');
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    const look = field.dataset['look'];
    const saved = store.get().investigation;
    if (!saved) throw new Error('Missing comparison');
    expect(describeStudy(saved)).toContain('Following Mars · Adjusted skies');
    const query = studyStop(saved).query;
    expect(query).toMatch(/:aim:Mars,-4.5,0,36$/);
    choose('Centre both skies on', 'Moon');
    expect(find('.lift-recentre').hidden).toBe(true);
    store.set(parseViewState(query, new Date()).state);
    await Promise.resolve();
    expect(field.dataset['look']).toBe(look);
    click('Evidence');
    click('Compare');
    expect(find('[aria-label="Centre both skies on"]', HTMLSelectElement).value).toBe('Mars');
    expect(find('.lift-recentre').hidden).toBe(false);
    expect(field.dataset['look']).toBe(look);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    expect(store.get().investigation?.target).toBe('Mars');
    expect(store.get().investigation?.pan).toBeUndefined();
    choose('Nisannu night', '8');
    expect(store.get().investigation?.reading).toBe(8);
    expect(pair.textContent).toContain('Too far west');
    click('Tablet');
    expect(pair.textContent).not.toContain('target');
    click('Tablet');
    scrub('end');
    expect(pair.textContent).toContain('below horizon');
    click('Evidence');
    click('Explore the evidence');
    click('Compare the skies');
    const eighth = find('.case-body input', HTMLInputElement);
    expect(eighth.checked).toBe(true);
    eighth.click();
    expect(store.get().investigation?.reading).toBe(9);
    find('.case-body input', HTMLInputElement).click();
    await vi.waitFor(() => {
      expect(find('.case-body').textContent).toContain('Too far west');
    });
    click('Play both skies together');
    expect(store.get().investigation).toMatchObject({ view: 'compare', reading: 8 });
    click('Evidence');
    await vi.waitFor(() => {
      expect(find('.case-body').textContent).toContain('Too far west');
    });
    click('Enter sky');
    expect(store.get().investigation).toMatchObject({ view: 'observer', candidate: 588 });
    choose('Follow a body', 'β Virginis');
    expect(store.get().investigation?.follow).toBe('β Virginis');
    click('568 BCE');
    expect(store.get().investigation?.follow).toBeUndefined();
    choose('Follow a body', 'Moon');
    click('Evidence');
    expect(store.get().investigation?.follow).toBeUndefined();
    click('Check the other records');
    await vi.waitFor(() => {
      expect(find('.case-body').textContent).toContain('20 of 21 fit');
    });
    click('Test the assumptions');
    click('Test the May dates');
    click('Inspect all 21 records');
    expect(check.mock.calls).toEqual([[true], [false]]);
    click('What can we conclude?');
    click('Back');
    expect(find('.case-body').dataset['chapter']).toBe('assumptions');
  },
);
it('withholds an eclipse visibility claim if the Moon is below the horizon', () => {
  const { context } = setup();
  const model = studyCases.herod(
    {
      ...testSky,
      moon: {
        position: (tt) => {
          const [x, y, z] = testSky.moon.position(tt);
          return [-x, -y, -z];
        },
      },
    },
    context.ephemerides,
  );
  const first = model.frames(initialInvestigation('herod'))[0];
  expect(first?.phase).toBe('Moon below horizon');
  expect(first?.detail).toBe('Not visible');
});
it('translates earlier links and retries after a failed load', async () => {
  const { context, store, notify } = setup();
  const fetchJson = vi.fn(context.fetchJson).mockRejectedValueOnce(new Error('offline'));
  const studies = investigations({ ...context, fetchJson }, vi.fn());
  store.subscribe((state) => {
    studies.render(state);
  });
  history.replaceState(null, '', '#investigations/herod/timelines');
  studies.followLinks();
  await vi.waitFor(() => {
    expect(notify).toHaveBeenCalled();
  });
  expect(store.get().investigation).toBeNull();
  notify.mock.calls[0]?.[1]();
  await vi.waitFor(() => {
    expect(find('.day-tracks').textContent).toContain('Passover');
  });
  expect(location.hash).toBe('');
  expect(store.get().investigation?.view).toBe('days');
  history.replaceState(null, '', '#investigations/jerusalem/tablet');
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  expect(find('.case-body').dataset['chapter']).toBe('tablet');
  studies.open('herod');
  expect(store.get().investigation?.view).toBe('observer');
});
it('does not reclaim the screen after leaving during a pending load', async () => {
  const { context, store, root } = setup();
  const studies = investigations(context, vi.fn());
  store.subscribe((state) => {
    studies.render(state);
  });
  studies.open('herod');
  store.set((s) => ({ ...s, investigation: null }));
  await vi.waitFor(() => {
    expect(root.querySelector('.night-loading')).toBeNull();
  });
  expect(root.classList.contains('in-study')).toBe(false);
});

it('keeps the return action separate from clearing an individual tablet record', () => {
  const { banner, mark, text, back, close } = recordBanner();
  expect(banner.hidden).toBe(true);
  expect(banner.contains(mark) && banner.contains(text)).toBe(true);
  expect(back.textContent).toBe('Back to the tablet');
  expect(close.getAttribute('aria-label')).toBe('Stop pointing out the record');
});
