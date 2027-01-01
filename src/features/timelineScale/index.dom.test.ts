// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { railScale } from '../../ui/railScale';
import { mountTimelineScale } from './index';

const NOW = new Date('2026-12-20T00:00:00Z');
const base = defaultViewState(NOW);
/** Out at the cosmic web, in Earth radii. */
const FAR = 3.3e19;

function setup(state: Partial<ViewState> = {}) {
  const panel = document.createElement('div');
  const hud = document.createElement('header');
  hud.append(Object.assign(document.createElement('p'), { className: 'hud-when' }));
  document.body.replaceChildren(hud, panel);
  const store = createStore<ViewState>({ ...base, ...state });
  const stop = vi.fn();
  const scale = mountTimelineScale(panel, hud, stop, store);
  const render = (next: Partial<ViewState>) => {
    store.set((now) => ({ ...now, ...next }));
    scale.render(store.get());
  };
  return { panel, hud, store, stop, render };
}

const far = (more: Partial<ViewState> = {}): Partial<ViewState> => ({
  view: 'free',
  camera: { ...base.camera, distance: FAR },
  ...more,
});

afterEach(() => {
  document.body.replaceChildren();
});

it('gives the universe’s age in the header and its clock in the panel among the galaxies', () => {
  const { panel, hud, stop, render } = setup();
  render(far({ ageGyr: 1 }));
  expect(panel.dataset['shape']).toBe('cosmic');
  expect(hud.dataset['shape']).toBe('cosmic');
  expect(hud.querySelector('.hud-cosmic-age')?.textContent).toBe(
    '1.0 billion years since the Big Bang',
  );
  expect(hud.querySelector('.hud-cosmic-note a')?.textContent).toBe('Planck');
  expect(panel.querySelector('.cosmic-bar')).not.toBeNull();
  expect(stop).toHaveBeenCalled();
});

it.each(['earth', 'moon', 'jupiter'] as const)(
  'shows the age and player together from the Milky Way stop outward around %s',
  (focus) => {
    const { panel, hud, render } = setup({ focus });
    const { galaxy } = railScale(focus, 1.05);
    const zoom = (distance: number) => {
      render({ camera: { ...base.camera, distance } });
      expect(hud.dataset['shape']).toBe(panel.dataset['shape']);
      return panel.dataset['shape'];
    };
    expect(zoom(galaxy * 0.99)).toBe('none');
    expect(zoom(galaxy)).toBe('cosmic');
    expect(zoom(galaxy * 2)).toBe('cosmic');
    expect(zoom(galaxy * 0.99)).toBe('none');
  },
);

it('gives an eclipse its clock on the globe, leaving it behind in deep time', () => {
  const { panel, render } = setup();
  render({ selection: { kind: 'solar', date: base.time.date } });
  expect(panel.hasAttribute('data-eclipse')).toBe(true);
  render({ ma: 0.021 });
  expect(panel.hasAttribute('data-eclipse')).toBe(false);
  render({ ma: null, selection: null });
  expect(panel.hasAttribute('data-eclipse')).toBe(false);
});

it('makes the universe today’s again back among the stars', async () => {
  const { panel, store, render } = setup();
  render(far({ ageGyr: 1 }));
  render({ camera: { ...base.camera, distance: 4.5 } });
  expect(panel.dataset['shape']).toBe('full');
  await Promise.resolve();
  expect(store.get().ageGyr).toBeNull();
});

it('keeps the age of a light followed from its link, before the view is out there', async () => {
  const { store, render } = setup();
  render({ cosmos: 'jades-gs-z14-0', ageGyr: 0.29 });
  await Promise.resolve();
  expect(store.get().ageGyr).toBe(0.29);
});
