// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import catalogue from '../../../public/data/sky.json' with { type: 'json' };
import { testSky } from '../../tablets/testSky';
import type { PartContext } from '../part';
import { createNightPlayer } from './nightPlayer';
import { investigations } from './investigations';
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
  } as unknown as PartContext;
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

it(
  'compares the diary readings and returns to the original evidence',
  { timeout: 120000 },
  async () => {
    const check = vi.fn(),
      visit = vi.fn();
    const guide = jerusalemGuide(() => Promise.resolve(testSky), check, visit);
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
it('pauses at both ends, restarts and can reverse mid-playback', async () => {
  const player = await createNightPlayer(context(), testSky);
  player.open('both', false);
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
  click('Back to guide');
});
