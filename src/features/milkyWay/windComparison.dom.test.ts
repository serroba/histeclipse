// @vitest-environment happy-dom
import { PerspectiveCamera } from 'three';
import { expect, it, vi } from 'vitest';

import { IDENTITY } from '../../astro/matrix';
import type { WindId } from '../../data/galaxyWinds';
import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, type GlobeCamera, type ViewState } from '../../state/viewState';
import type { SpaceContext } from './outerLayer';
import { windComparison } from './windComparison';

const WHOLE = 2.4e14;
const VANTAGE: GlobeCamera = { target: { latitude: 28, longitude: 120 }, distance: WHOLE };

function mounted(vantage: GlobeCamera | null = VANTAGE) {
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const camera = new PerspectiveCamera();
  const hooks: (() => void)[] = [];
  let state: ViewState = defaultViewState(new Date('2026-06-01T00:00:00Z'));
  const setCamera = vi.fn<(camera: GlobeCamera) => void>();
  const resized = vi.fn();
  container.addEventListener('science-resize', resized);
  const layer = windComparison(
    {
      change: (update: (state: ViewState) => ViewState) => {
        state = update(state);
      },
      camera: { setCamera },
    } as unknown as SpaceContext,
    () => vantage,
  )({
    container,
    camera,
    afterRender: (hook: () => void) => hooks.push(hook),
  } as unknown as LayerHost);
  return {
    layer,
    setCamera,
    resized,
    state: () => state,
    show: (wind: WindId | null, distance = WHOLE): void => {
      state = { ...state, outflow: wind };
      layer.update({ wind, turned: IDENTITY, distance });
    },
    at: async (distance: number): Promise<void> => {
      camera.position.set(0, 0, distance);
      for (const hook of hooks) hook();
      await Promise.resolve();
    },
    story: () => container.querySelector<HTMLElement>('.wind-notes'),
    press: (words: RegExp): HTMLButtonElement => {
      const found = [...container.querySelectorAll('button')].find(({ textContent }) =>
        words.test(textContent),
      );
      if (found === undefined) throw new Error(`No button ${String(words)}`);
      found.click();
      return found;
    },
  };
}

it('tells how far a wind would reach beside the Galaxy, with its errors and papers a fold away', async () => {
  const { show, at, story, press, state } = mounted();
  await at(WHOLE);
  show('padma');
  expect(story()?.textContent).toContain('7,800 light-years from our centre, 29% of the way');
  expect(story()?.textContent).toContain('1,710 ± 6 km/s');
  // What is not known is said too.
  expect(story()?.textContent).toContain('not the wind’s shape');
  const how = story()?.querySelector('details');
  expect(how?.open).toBe(false);
  expect([...(how?.querySelectorAll('a') ?? [])].map(({ href }) => href)).toEqual([
    'https://doi.org/10.1093/mnras/stab2340',
    expect.stringContaining('doi.org'),
  ]);
  const harry = press(/^Harry/);
  expect(state().outflow).toBe('harry');
  show('harry');
  expect(harry.getAttribute('aria-pressed')).toBe('true');
  expect(story()?.textContent).toContain('7% of the way');
  expect(story()?.textContent).toContain('0.6 ± 0.3 kiloparsecs');
  expect(story()?.textContent).toContain('836 ± 28 km/s');
});

it('goes out to the galaxy a wind blows in, in one step', async () => {
  const { show, at, press, state, setCamera } = mounted();
  await at(WHOLE);
  show('harry');
  press(/^Find Harry in 3D/);
  expect(state()).toMatchObject({
    cosmos: 'famous-smethurst-harry',
    outflow: null,
    ageGyr: null,
  });
  expect(state().layers.has('milkyWay')).toBe(false);
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(state().camera);
});

it('flies a link from near Earth out to the whole Galaxy, and tells of it on arrival', async () => {
  const { show, at, story, setCamera, resized, layer } = mounted();
  await at(3);
  show('theodore', 3);
  expect(setCamera).toHaveBeenCalledExactlyOnceWith(VANTAGE);
  expect(story()?.hidden).toBe(true);
  resized.mockClear();
  await at(WHOLE);
  expect(story()?.hidden).toBe(false);
  // The page is told once, to make room for it on a phone.
  await at(WHOLE);
  expect(resized).toHaveBeenCalledOnce();
  layer.dispose?.();
  expect(story()).toBeNull();
});

it('keeps a linked view of the Galaxy, and waits where there is no moment to see it from', async () => {
  const kept = mounted();
  kept.show('padma', WHOLE);
  expect(kept.setCamera).not.toHaveBeenCalled();
  const early = mounted(null);
  await early.at(3);
  early.show('padma', 3);
  expect(early.setCamera).not.toHaveBeenCalled();
});

it.each([
  ['in to the planets', 1e9],
  ['out to the galaxies', 1.6e16],
])('leaves the comparison behind on zooming %s', async (_, away) => {
  const { show, at, story, state } = mounted();
  await at(WHOLE);
  show('neville');
  await at(WHOLE);
  expect(state().outflow).toBe('neville');
  await at(away);
  expect(state().outflow).toBeNull();
  show(null);
  expect(story()).toBeNull();
  // Nothing is drawn, so nothing is asked again.
  await at(WHOLE);
  expect(story()).toBeNull();
});
