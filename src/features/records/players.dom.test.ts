// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../public/data/sky.json' with { type: 'json' };
import { testSky } from '../../tablets/testSky';
import type { JourneyContext } from './journey';
import { defaultViewState } from '../../state/viewState';
import { createNightPlayer } from './nightPlayer';
import { eclipsePlayer } from './eclipsePlayer';
import { investigations, jerusalemStage } from './investigations';
import { jerusalemGuide } from './jerusalem';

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

function context() {
  return {
    openView: vi.fn(),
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
  } as unknown as JourneyContext;
}
afterEach(() => {
  document.body.replaceChildren();
  history.replaceState(null, '', '/');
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
it('keeps Jerusalem clocks separate through midnight and restores both cameras at peak', async () => {
  const show = await eclipsePlayer(context(), testSky);
  show(document.body);
  const player = find('.night-player');
  expect(player.textContent).toContain('Total eclipse');
  click('Start');
  expect(player.textContent).toContain('9 Jan 1 BCE');
  expect(player.textContent).toContain('Outside the shadow');
  scrub('60');
  expect(player.textContent).toContain('Penumbral eclipse');
  scrub('240');
  expect(player.textContent).toContain('60 min after maximum');
  vi.spyOn(performance, 'now').mockReturnValue(100);
  let step: FrameRequestCallback = vi.fn();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
    step = fn;
    return 42;
  });
  click('Wide sky');
  step(performance.now() + 450);
  expect(find('.night-field').dataset['look']).toMatch(/"fov":[7-9]\./);
  step(performance.now() + 1000);
  expect(find('.night-field').dataset['look']).toContain('"fov":108');
  click('−');
  click('+');
  const field = find('.night-field');
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
  const fixed = field.dataset['look'];
  scrub('250');
  expect(field.dataset['look']).toBe(fixed);
  field.dispatchEvent(new CustomEvent('tap', { detail: { body: 'moon' } }));
  click('−');
  click('Moon close-up');
  step(performance.now() + 1000);
  expect(field.dataset['look']).toContain('"fov":1');
  choose('Synchronise by', 'sunset');
  expect(player.textContent).toContain('12 Mar 4 BCE');
  scrub('end');
  expect(player.textContent).toContain('First sunrise');
  click('Peak');
  expect(player.textContent).toContain('Entire Moon');
  player.dispatchEvent(new Event('close'));
  expect(find('.night-field').hidden).toBe(true);
});

it('shares look direction and zoom, then switches between calendar readings and years', async () => {
  const player = await createNightPlayer(context(), testSky);
  player.open('both', false);
  const root = find('.night-player');
  expect(root.textContent).toContain('Wrong side');
  find('input[type=checkbox]').click();
  expect(find('.night-fields').classList.contains('hide-tablet')).toBe(true);
  player.open('both', true);
  expect(root.textContent).toContain('Fits the distance');
  choose('Follow a body', 'Mars');
  expect(root.textContent).toContain('Mars');
  choose('Follow a body', '');
  click('Wide sky');
  click('−');
  click('+');
  const field = find('.night-field');
  for (const key of ['Enter', 'ArrowDown', 'ArrowRight'])
    field.dispatchEvent(new KeyboardEvent('keydown', { key }));
  for (const detail of [null, { body: 'sun', azimuth: 90, altitude: 5 }, { body: 'moon' }])
    field.dispatchEvent(new CustomEvent('tap', { detail }));
  const look = JSON.parse(field.dataset['look'] ?? '{}') as { azimuth: number; altitude: number };
  for (const detail of [
    { ...look, fov: 10 },
    { ...look, altitude: look.altitude + 1, fov: 10 },
    { azimuth: 20, altitude: 20, fov: 12 },
  ])
    field.dispatchEvent(new CustomEvent('look', { detail }));
  expect(field.dataset['look']).toContain('"azimuth":20');
  scrub('end');
  expect(root.textContent).toContain('First sunrise');
  choose('Candidate year', '588');
  scrub('end');
  expect(root.textContent).toContain('Sunrise');
  click('Sunset');
  choose('Nisannu night', '9');
  choose('Candidate year', '568');
  choose('Nisannu night', '8');
  expect(root.textContent).toContain('29 Apr 568 BCE');
  click('Back to guide');
});

it.each(['Babylon', 'Jerusalem'])(
  '%s pauses at both ends, restarts and can reverse mid-playback',
  async (city) => {
    if (city === 'Babylon') {
      const player = await createNightPlayer(context(), testSky);
      player.open('both', false);
    } else {
      const show = await eclipsePlayer(context(), testSky);
      show(document.body);
    }
    const slider = find('input[type=range]', HTMLInputElement);
    let tick: FrameRequestCallback = vi.fn();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((fn) => {
      tick = fn;
      return 42;
    });
    choose('Playback speed', '60');
    scrub(String(Number(slider.max) - 1));
    click('Play');
    tick(performance.now() + 250);
    expect(slider.value).toBe(slider.max);
    click('Play');
    tick(performance.now() + 120);
    expect(Number(slider.value)).toBeLessThan(10);
    click('Pause');
    click('Reverse');
    scrub('1');
    click('Play');
    tick(performance.now() + 250);
    expect(slider.value).toBe('0');
    click('Play');
    expect(slider.value).toBe(slider.max);
    click('Reverse');
    click('Pause');
    document.dispatchEvent(new Event('visibilitychange'));
    click('Play');
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(find('.night-row').textContent).toContain('Play');
    if (city === 'Babylon') click('Back to guide');
    else find('.night-player').dispatchEvent(new Event('close'));
  },
);
it('retries failed skies and keeps a pending load from opening over another chapter', async () => {
  const ctx = context();
  const fetchJson = vi.fn(ctx.fetchJson).mockRejectedValueOnce(new Error('offline'));
  const { guide } = investigations(
    { ...ctx, fetchJson, ephemerides: { ...ctx.ephemerides, moon: () => null } },
    vi.fn(),
  );
  document.body.append(guide.dialog);
  guide.open();
  click('Look up from Babylon');
  await vi.waitFor(() => {
    expect(guide.dialog.textContent).toContain('Could not open the sky over Babylon');
  });

  click('Look up from Babylon');
  click('Explore the evidence →');
  await vi.waitFor(() => {
    expect(find('.night-player', HTMLDialogElement).open).toBe(false);
  });
  guide.open();
  click('Look up from Babylon');
  await vi.waitFor(() => {
    expect(find('.night-player', HTMLDialogElement).open).toBe(true);
  });
  click('Back to guide');
  history.replaceState(null, '', '#investigations/jerusalem/unknown');
  guide.followLink();
  expect(guide.dialog.textContent).toContain('When was Jerusalem destroyed?');
  history.replaceState(null, '', '/');
  guide.followLink();
  expect(guide.dialog.open).toBe(false);
});
it('moves between the two investigations and opens the correct player from each case', async () => {
  const { guide } = investigations(context(), vi.fn());
  document.body.append(guide.dialog);
  const route = (id: string) => {
    history.replaceState(null, '', '#investigations/' + id);
    guide.followLink();
  };
  route('herod');
  await vi.waitFor(() => {
    expect(document.querySelector('.eclipse-player')).toBeTruthy();
  });
  const field = find('.eclipse-player .night-field');
  route('herod/evidence');
  expect(find('.night-field')).toBe(field);
  expect(find('main').textContent).toContain('Passover');
  route('jerusalem');
  expect(field.hidden).toBe(true);
  click('Look up from Babylon');
  await vi.waitFor(() => {
    expect(document.querySelector('.night-player[open]')).toBeTruthy();
  });
  route('jerusalem/unknown');
  expect(guide.dialog.textContent).toContain('When was Jerusalem destroyed?');
  route('elsewhere');
  expect(guide.dialog.open).toBe(false);
  guide.followLink();
});

it(
  'compares the diary readings and returns to the original evidence',
  { timeout: 120000 },
  async () => {
    const check = vi.fn(),
      visit = vi.fn();
    const guide = jerusalemGuide(
      () => Promise.resolve(testSky),
      check,
      visit,
      jerusalemStage(context(), () => Promise.resolve(testSky)),
    );
    document.body.append(guide.dialog);
    guide.open();
    click('Explore the evidence →');
    click('Compare the skies →');
    find('input').click();
    find('input').click();
    await vi.waitFor(() => {
      expect(guide.dialog.textContent).toContain('10 May 588 BCE');
    });
    click('Enter sky');
    expect(visit).toHaveBeenCalledWith(588, false);
    find('input').click();
    await vi.waitFor(() => {
      expect(guide.dialog.textContent).toContain('Too far west');
    });
    click('Play both skies together');
    expect(visit).toHaveBeenCalledWith('both', true);
    click('Check the other records →');
    await vi.waitFor(() => {
      expect(guide.dialog.textContent).toContain('20 of 21 fit');
    });
    click('Test the assumptions →');
    click('Test the May dates');
    click('Inspect all 21 records');
    expect(check.mock.calls).toEqual([[true], [false]]);
    click('What can we conclude? →');
    click('← Back');
    click('Close');
    expect(guide.dialog.open).toBe(false);
  },
);

it('retries Jerusalem after a failed Babylon load and follows its evidence link', async () => {
  const ctx = context();
  const fetchJson = vi
    .fn(ctx.fetchJson)
    .mockRejectedValueOnce(new Error('offline'))
    .mockRejectedValueOnce(new Error('offline'));
  const { guide } = investigations(
    { ...ctx, fetchJson, ephemerides: { ...ctx.ephemerides, moon: () => null } },
    vi.fn(),
  );
  document.body.append(guide.dialog);
  guide.open();
  click('Look up from Babylon');
  await vi.waitFor(() => {
    expect(guide.dialog.textContent).toContain('Could not open the sky over Babylon');
  });
  history.replaceState(null, '', '#investigations/herod');
  guide.followLink();
  await vi.waitFor(() => {
    expect(find('main').textContent).toContain('Could not open the sky over Jerusalem');
  });
  click('Retry sky');
  history.replaceState(null, '', '#investigations/herod/evidence');
  guide.followLink();
  await vi.waitFor(() => {
    expect(find('.eclipse-player').isConnected).toBe(true);
  });
  expect(find('main').textContent).toContain('Passover');
});

it('withholds an eclipse visibility claim if the Moon is below the horizon', async () => {
  const show = await eclipsePlayer(context(), {
    ...testSky,
    moon: {
      position: (tt) => {
        const [x, y, z] = testSky.moon.position(tt);
        return [-x, -y, -z];
      },
    },
  });
  show(document.body);
  expect(find('.night-result').textContent).toContain('Moon below horizon');
  expect(find('.night-result').textContent).toContain('Not visible');
  find('.night-player').dispatchEvent(new Event('close'));
});

it('uses the chosen local night and preserves the comparison on browser Back', async () => {
  let query = '';
  const { guide } = investigations(
    {
      ...context(),
      store: { get: () => defaultViewState(new Date()), set: vi.fn() },
      openView: (change) => {
        query = change('');
      },
    },
    vi.fn(),
  );
  document.body.append(guide.dialog);
  history.replaceState(null, '', '#investigations/herod');
  guide.followLink();
  await vi.waitFor(() => {
    expect(find('.night-field')).toBeTruthy();
  });
  expect(guide.dialog.open).toBe(false);
  scrub('165');
  choose('Eclipse to explore', '1');
  click('Earth');
  expect(query).toContain('mode=globe&t=0000-01-09T22:56Z');
  expect(document.querySelector('main')).toBeNull();
  history.replaceState(null, '', '#investigations/herod');
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await vi.waitFor(() => {
    expect(find('input', HTMLInputElement).value).toBe('165');
  });
  choose('Eclipse to explore', '4');
  click('Sky');
  expect(query).toContain('mode=sky&t=-0003-03-13T00:28Z');
  expect(query).toContain('loc=31.7780,35.2350');
});
