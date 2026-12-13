// @vitest-environment happy-dom
import { PerspectiveCamera, Scene } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import pictures from '../../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Capability, FeatureContext } from '../feature';
import { milkyWayFeature } from '.';

const off = defaultViewState(new Date('2026-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'milkyWay', true) };
const JD = 2451545;

function mounted() {
  const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
  const show = vi.fn<(card: MarkerCardContent) => void>();
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const context = {
    base: '/',
    fetchJson: vi.fn(),
    globe: {
      // A globe's host: the panel's container, and the 3D Galaxy's scene, camera and hooks.
      addLayer: (factory: (host: LayerHost) => unknown) =>
        factory({
          container,
          scene: new Scene(),
          camera: new PerspectiveCamera(),
          afterRender: () => undefined,
          pickable: () => undefined,
          layOutNames: () => undefined,
          requestRender: () => undefined,
          spaceToScene: () => null,
        } as unknown as LayerHost),
    },
    notify: vi.fn(),
    refresh: vi.fn(),
    change,
    cards: { show, open: () => false },
  } as unknown as FeatureContext<Capability>;
  const shown = milkyWayFeature.mount(context, context);
  const panel = () => container.querySelector<HTMLElement>('.galaxy-panel');
  const said = () => container.querySelector('.galaxy-said')?.textContent ?? '';
  return { shown, panel, said, context, change, show };
}

describe('the Milky Way beside the globe', () => {
  it('Given the layer off, Then no panel, and nothing is fetched', () => {
    const { shown, panel, context } = mounted();
    shown.show?.(off, JD);
    expect(panel()?.hidden).toBe(true);
    expect(context.fetchJson).not.toHaveBeenCalled();
  });

  it('Given it on in the years, Then the Galaxy, its seven arms, the bar and the Sun; in deep time it rests', () => {
    const { shown, panel, said } = mounted();
    shown.show?.(on, JD);
    expect(panel()?.hidden).toBe(false);
    expect(panel()?.querySelectorAll('.galaxy-arm')).toHaveLength(7);
    expect(panel()?.querySelectorAll('.galaxy-arm-line.is-extended')).toHaveLength(4);
    expect(panel()?.querySelector('.galaxy-bar')).not.toBeNull();
    expect(panel()?.querySelector('.galaxy-sun')).not.toBeNull();
    expect(said()).toMatch(/^The Sun: 26,600 light-years from the centre/);
    expect(panel()?.classList.contains('is-past')).toBe(false);
  });

  it('Given deep time, Then the Sun’s orbit and its place on it then, the arms today’s; back in the years, gone', () => {
    const { shown, panel, said } = mounted();
    shown.show?.({ ...on, ma: 66, deepScale: 'all' }, JD);
    expect(panel()?.hidden).toBe(false);
    expect(panel()?.classList.contains('is-past')).toBe(true);
    expect(said()).toMatch(
      /^66 million years ago: the Sun was 117° back round its orbit .* drawn as they are today\.$/,
    );
    const then = panel()?.querySelector('.galaxy-sun.is-then');
    const at66 = then?.getAttribute('cx');
    shown.show?.({ ...on, ma: 100, deepScale: 'all' }, JD);
    expect(then?.getAttribute('cx')).not.toBe(at66);
    // An arm picked says itself, in deep time too.
    panel()?.querySelector('.galaxy-arm[data-arm="perseus"]')?.dispatchEvent(new Event('click'));
    expect(said()).toMatch(/^Perseus arm:/);
    panel()?.querySelector('.galaxy-arm[data-arm="perseus"]')?.dispatchEvent(new Event('click'));
    expect(said()).toMatch(/^100 million years ago:/);
    shown.show?.(on, JD);
    expect(panel()?.classList.contains('is-past')).toBe(false);
    expect(said()).toMatch(/^The Sun:/);
    // Today in deep time is the Sun where it is.
    shown.show?.({ ...on, ma: 0, deepScale: 'all' }, JD);
    expect(panel()?.classList.contains('is-past')).toBe(false);
  });

  it('Given an arm’s name picked from the menu, Then it is picked and said; none picked, let go', () => {
    const { shown, panel, said } = mounted();
    shown.show?.(on, JD);
    const menu = panel()?.querySelector<HTMLSelectElement>('.galaxy-pick');
    if (menu === null || menu === undefined) throw new Error('no menu');
    expect(menu.options).toHaveLength(8);
    menu.value = 'local';
    menu.dispatchEvent(new Event('change'));
    expect(panel()?.querySelector('.galaxy-arm.is-picked')?.getAttribute('data-arm')).toBe('local');
    expect(said()).toBe('Local arm: traced by the parallaxes of young stars.');
    // Shown again at another moment, it stays picked; picked on the map, the menu follows.
    shown.show?.(on, JD + 1);
    expect(menu.value).toBe('local');
    panel()?.querySelector('.galaxy-arm[data-arm="local"]')?.dispatchEvent(new Event('click'));
    expect(menu.value).toBe('');
    expect(said()).toMatch(/^The Sun:/);
    menu.value = 'outer';
    menu.dispatchEvent(new Event('change'));
    menu.value = '';
    menu.dispatchEvent(new Event('change'));
    expect(said()).toMatch(/^The Sun:/);
  });

  it('Given an arm tapped on the map, Then it is picked; with the layer off, a tap changes nothing shown', () => {
    const { shown, panel, said } = mounted();
    shown.show?.(on, JD);
    panel()?.querySelector('.galaxy-arm[data-arm="norma"]')?.dispatchEvent(new Event('click'));
    expect(said()).toMatch(/^Norma arm: .*carried on \(dashed\)/);
    shown.show?.(off, JD);
    panel()?.querySelector('.galaxy-arm[data-arm="perseus"]')?.dispatchEvent(new Event('click'));
    expect(panel()?.hidden).toBe(true);
    // Back on, the arm last picked shows.
    shown.show?.(on, JD);
    expect(said()).toMatch(/^Perseus arm:/);
  });

  it('Given an arm tapped before anything is shown, or the sky view, Then the panel stays hidden', () => {
    const { shown, panel } = mounted();
    panel()?.querySelector('.galaxy-arm[data-arm="norma"]')?.dispatchEvent(new Event('click'));
    shown.show?.({ ...on, mode: 'sky' }, JD);
    expect(panel()?.hidden).toBe(true);
  });

  it('Given a Galaxy name tapped, Then its card opens, the black hole’s with its pictures', async () => {
    const { shown, context, change, show } = mounted();
    vi.mocked(context.fetchJson).mockResolvedValue(Response.json(pictures));
    shown.show?.(on, JD);
    shown.pick?.('centre');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(1);
    });
    const centre = show.mock.calls[0]?.[0];
    expect(centre?.title).toBe('Sagittarius A*, the Milky Way’s black hole');
    expect(centre?.pictures?.pictures).toHaveLength(4);
    // Its steps fly the camera: towards the centre, and face on.
    centre?.related?.[0]?.run();
    centre?.related?.[1]?.run();
    const viewed = change.mock.calls.map(([update]) => update(on));
    expect(viewed.map((state) => state.camera.distance > 1e13)).toEqual([true, true]);
    // The Sun's card goes back to the Solar System; an arm's picks it on the map.
    shown.pick?.('sun');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(2);
    });
    show.mock.calls[1]?.[0].related?.[0]?.run();
    expect(change.mock.calls.at(-1)?.[0](on).camera.distance).toBe(3_750_000);
    shown.pick?.('norma');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(3);
    });
    show.mock.calls[2]?.[0].related?.[0]?.run();
    expect(change.mock.calls.at(-1)?.[0](off).layers.has('milkyWay')).toBe(true);
    shown.pick?.('nowhere');
    await Promise.resolve();
    expect(show).toHaveBeenCalledTimes(3);
  });

  it('Given the pictures not loading, Then the black hole’s card shows without them', async () => {
    const { shown, context, change, show } = mounted();
    vi.mocked(context.fetchJson).mockRejectedValue(new Error('offline'));
    shown.pick?.('centre');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(1);
    });
    expect(show.mock.calls[0]?.[0].pictures).toBeUndefined();
    // Before any moment is shown there is no turned Earth to fly past: the step waits.
    show.mock.calls[0]?.[0].related?.[0]?.run();
    expect(change).not.toHaveBeenCalled();
  });
});
