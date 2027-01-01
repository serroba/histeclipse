// @vitest-environment happy-dom
import { PerspectiveCamera, Scene } from 'three';
import { describe, expect, it, vi } from 'vitest';

import type { LayerHost } from '../../globe/layerHost';
import {
  defaultViewState,
  withLayer,
  type GlobeCamera,
  type ViewState,
} from '../../state/viewState';
import blackHoles from '../../../public/data/black-holes.json' with { type: 'json' };
import pictures from '../../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import depths from '../../../public/data/figure-depths.json' with { type: 'json' };
import sky from '../../../public/data/sky.json' with { type: 'json' };
import sStars from '../../../public/data/s-stars.json' with { type: 'json' };
import chinese from '../../../public/skycultures/chinese/index.json' with { type: 'json' };
import type { SkyCulture } from '../../data/skyCultures';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { WayOut } from '../../ui/zoomWayOut';
import type { Capability, FeatureContext } from '../feature';
import { milkyWayFeature } from '.';

const off = defaultViewState(new Date('2026-06-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'milkyWay', true) };
const JD = 2451545;

function mounted() {
  const change = vi.fn<(update: (state: ViewState) => ViewState) => void>();
  const show = vi.fn<(card: MarkerCardContent) => void>();
  const setCamera = vi.fn<(camera: GlobeCamera) => void>();
  const notify = vi.fn<(message: string) => void>();
  const setWayOut = vi.fn<(way: WayOut | null) => void>();
  const container = document.createElement('div');
  document.body.replaceChildren(container);
  const context = {
    base: '/',
    overPage: {
      add(node: HTMLElement) {
        document.body.append(node);
      },
    },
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
          holdPoint: () => undefined,
          frameGalaxy: () => undefined,
        } as unknown as LayerHost),
    },
    notify,
    refresh: vi.fn(),
    change,
    cards: { show, open: () => false },
    camera: { setCamera, onCameraChange: vi.fn(), zoomTo: vi.fn() },
    zoomRail: { setGalaxyStop: vi.fn(), setWayOut, setPoint: vi.fn() },
  } as unknown as FeatureContext<Capability>;
  const shown = milkyWayFeature.mount(context, context);
  const panel = () => container.querySelector<HTMLElement>('.galaxy-panel');
  const said = () => container.querySelector('.galaxy-said')?.textContent ?? '';
  const wayOut = () => setWayOut.mock.calls.at(-1)?.[0] ?? null;
  return { shown, panel, said, context, change, show, setCamera, notify, wayOut };
}

describe('the Milky Way beside the globe', () => {
  it('fetches the black holes when their list is opened, and goes to the one chosen', async () => {
    const { shown, panel, context, change, show } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify(blackHoles))),
    );
    shown.show?.(on, JD);
    expect(context.fetchJson).not.toHaveBeenCalled();
    // The side panel's Black holes lists them, as a phone's drawer does (#2333).
    panel()?.querySelector<HTMLButtonElement>('[data-topic="black-holes"]')?.click();
    const listing = change.mock.calls.at(-1)?.[0](on) ?? on;
    expect(listing).toEqual({ ...on, topic: 'black-holes' });
    shown.show?.(listing, JD);
    expect(panel()?.querySelector('[data-topic="black-holes"]')?.getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(panel()?.querySelector('h2')?.textContent).toBe('Black holes');
    await vi.waitFor(() => {
      expect(panel()?.querySelectorAll('[data-hole]')).toHaveLength(83);
    });
    expect(context.fetchJson).toHaveBeenCalledOnce();
    panel()?.querySelector<HTMLButtonElement>('[data-hole="gaia-bh27"]')?.click();
    // All the way in, with its own ring to come back out to.
    expect(change.mock.calls.at(-1)?.[0](on)).toMatchObject({
      galactic: 'gaia-bh27',
      hole: 'gaia-bh27',
    });
    document.querySelector<HTMLButtonElement>('[aria-label="About Gaia BH27"]')?.click();
    const card = show.mock.calls.at(-1)?.[0];
    expect(card?.title).toBe('Gaia BH27');
    // Its close-up opens from its card.
    card?.related?.[0]?.run();
    expect(change.mock.calls.at(-1)?.[0](on).hole).toBe('gaia-bh27');
    // The way back to the list from a card: the panel's, while it is there to read (#2343).
    card?.related?.[1]?.run();
    expect(change.mock.calls.at(-1)?.[0](on).topic).toBe('black-holes');
    expect(document.querySelector('.black-holes')).toBeNull();
    // Folded away, the list opens by itself.
    panel()?.classList.add('is-folded');
    card?.related?.[1]?.run();
    expect(document.querySelector<HTMLDialogElement>('.black-holes')?.open).toBe(true);
  });

  it('leads from a phone’s row to the list of black holes, and to a star’s planets (#2322)', () => {
    const { shown, change } = mounted();
    shown.show?.(off, JD);
    shown.pick?.('black-holes');
    expect(document.querySelector<HTMLDialogElement>('.black-holes')?.open).toBe(true);
    shown.pick?.('system-70890');
    expect(change.mock.calls.at(-1)?.[0](off)).toEqual({ ...off, exo: '70890' });
    // Both shortcuts at the top of Black holes, in the drawer (#2333).
    shown.pick?.('gas-stream');
    expect(change.mock.calls.at(-1)?.[0](off)).toMatchObject({
      galactic: 'v616-mon',
      hole: 'v616-mon',
      time: off.time,
    });
    shown.pick?.('winds');
    expect(change.mock.calls.at(-1)?.[0](off).outflow).toBe('padma');
  });

  it('lays out the black holes’ names after the Galaxy’s own, which find room first', () => {
    mounted();
    const labels = [
      ...document.querySelectorAll('[data-testid$="-labels"], [data-testid$="-names"]'),
    ]
      .map((layer) => layer.getAttribute('data-testid'))
      .filter((id) => id === 'galaxy-labels' || id === 'black-hole-names');
    expect(labels).toEqual(['galaxy-labels', 'black-hole-names']);
  });

  it('opens a link to a black hole, saying how its file stands if asked before it is here', async () => {
    const { shown, context, show, notify } = mounted();
    vi.mocked(context.fetchJson).mockRejectedValue(new Error('offline'));
    shown.show?.({ ...off, galactic: 'gaia-bh28' }, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(
        expect.stringContaining('black holes'),
        expect.any(Function),
      );
    });
    document.querySelector<HTMLButtonElement>('[aria-label="About Gaia BH28"]')?.click();
    expect(show).not.toHaveBeenCalled();
    expect(document.querySelector('.black-holes')?.textContent).toContain('Try again');
  });

  it('compares measured radii and errors on one scale and visits the selected galaxy', () => {
    const { shown, change, setCamera } = mounted();
    shown.show?.(on, JD);
    expect(document.querySelector('.wind-comparison')).toBeNull();
    // The line at the top of Black holes.
    shown.pick?.('winds');
    expect(change.mock.calls.at(-1)?.[0](on).outflow).toBe('padma');
    shown.show?.({ ...on, outflow: 'padma' }, JD);
    const dialog = document.querySelector<HTMLDialogElement>('.wind-comparison');
    expect(dialog?.open).toBe(true);
    expect(dialog?.textContent).toContain('1,710 ± 6 km/s');
    expect(dialog?.textContent).toContain('29%');
    const radius = () => Number(dialog?.querySelector('.wind-reach')?.getAttribute('r'));
    const padma = radius();
    const buttons = dialog?.querySelectorAll<HTMLButtonElement>('.wind-row');
    expect(buttons).toHaveLength(4);
    buttons?.[3]?.click();
    expect(change.mock.calls.at(-1)?.[0](on).outflow).toBe('harry');
    const harry = { ...on, outflow: 'harry' as const };
    shown.show?.(harry, JD);
    expect(radius()).toBeCloseTo(padma / 4);
    expect(Number(dialog?.querySelector('.wind-band')?.getAttribute('stroke-width'))).toBeCloseTo(
      radius(),
    );
    expect(dialog?.textContent).toContain('0.6 ± 0.3 kpc');
    expect(dialog?.textContent).toContain('836 ± 28 km/s');
    expect(buttons?.[3]?.getAttribute('aria-pressed')).toBe('true');
    dialog?.querySelector<HTMLButtonElement>('.wind-visit')?.click();
    const next = change.mock.calls.at(-1)?.[0](harry);
    expect(next).toMatchObject({ cosmos: 'famous-smethurst-harry', outflow: null, ageGyr: null });
    expect(next?.layers.has('milkyWay')).toBe(false);
    expect(setCamera).toHaveBeenCalledWith(next?.camera);
    shown.show?.(next ?? off, JD);
    expect(dialog?.isConnected).toBe(false);
  });

  it('closes a linked comparison with Escape or the close button without moving the camera', () => {
    const { shown, change, setCamera } = mounted();
    const state = { ...off, outflow: 'theodore' as const };
    shown.show?.(state, JD);
    const dialog = document.querySelector<HTMLDialogElement>('.wind-comparison');
    expect(dialog?.textContent).toContain('675 ± 18 km/s');
    dialog?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    dialog?.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(change.mock.calls.at(-1)?.[0](state)).toEqual(off);
    dialog?.querySelector<HTMLButtonElement>('.wind-close')?.click();
    expect(change.mock.calls.at(-1)?.[0](state)).toEqual(off);
    shown.show?.(off, JD);
    expect(setCamera).not.toHaveBeenCalled();
    expect(dialog?.open).toBe(false);
  });

  it('gives the zoom its way out, which releases the Moon viewpoint before flying to the Local Group (#2337)', async () => {
    const { shown, panel, change, setCamera, wayOut } = mounted();
    const state = { ...on, view: 'moon-from-earth' as const };
    shown.show?.(state, JD);
    // Beside the zoom's −, until the view is among the galaxies; never loose over the picture.
    expect(wayOut()).toMatchObject({ label: 'Beyond the Milky Way', until: 5e14 });
    expect(document.querySelector('.galaxy-beyond')?.parentElement).toBe(panel());
    shown.show?.(off, JD);
    expect(document.querySelector('.galaxy-beyond')?.parentElement).toBe(panel());
    shown.show?.(state, JD);
    wayOut()?.go();
    const next = change.mock.calls.at(-1)?.[0](state);
    expect(next).toMatchObject({ view: 'free', focus: 'earth', camera: { distance: 1.6e16 } });
    expect(setCamera).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(next?.camera);
  });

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
    expect(panel()?.querySelector('.galaxy-where')?.classList.contains('is-past')).toBe(false);
  });

  it('Given deep time, Then the Sun’s orbit and its place on it then, the arms today’s; back in the years, gone', () => {
    const { shown, panel, said } = mounted();
    shown.show?.({ ...on, ma: 66, deepScale: 'all' }, JD);
    expect(panel()?.hidden).toBe(false);
    expect(panel()?.querySelector('.galaxy-where')?.classList.contains('is-past')).toBe(true);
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
    expect(panel()?.querySelector('.galaxy-where')?.classList.contains('is-past')).toBe(false);
    expect(said()).toMatch(/^The Sun:/);
    // Today in deep time is the Sun where it is.
    shown.show?.({ ...on, ma: 0, deepScale: 'all' }, JD);
    expect(panel()?.querySelector('.galaxy-where')?.classList.contains('is-past')).toBe(false);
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

  it('preserves the arm and its geological age across a detour to the Sun', () => {
    const { shown, change } = mounted();
    const start: ViewState = {
      ...on,
      ma: 66,
      deepScale: 'all',
      camera: { ...on.camera, distance: 3.6e14 },
    };
    let current = start;
    change.mockImplementation((update) => {
      current = update(current);
      shown.show?.(current, JD);
    });
    shown.show?.(current, JD);
    shown.pick?.('local');
    const arm = current;
    expect(arm).toMatchObject({ galactic: 'local', ma: 66 });
    shown.pick?.('sun');
    expect(current).toMatchObject({ galactic: null, focus: 'sun', ma: null });
    const back = document.querySelector<HTMLButtonElement>('.galaxy-visit button');
    back?.click();
    expect(current).toEqual(arm);
    back?.click();
    expect(current).toEqual(start);
  });

  it('keeps Back beside the magnetar and offers Go in only at a black hole', () => {
    const { shown, change } = mounted();
    change.mockImplementation((update) => {
      update(on);
    });
    shown.show?.(on, JD);
    shown.pick?.('flare');
    const visible = () =>
      [...document.querySelectorAll('.galaxy-visit button:not([hidden])')].map(
        (b) => b.textContent,
      );
    expect(visible()).toEqual(['← Back', 'SGR 1806−20 ⓘ']);
    shown.pick?.('gaia-bh3');
    expect(visible()).toEqual(['← Back', 'Gaia BH3 ⓘ', 'Go in']);
  });

  it('names Omega Centauri with no card to open: its story is in the view', () => {
    const { shown, change, show } = mounted();
    change.mockImplementation((update) => {
      update(on);
    });
    shown.show?.(on, JD);
    shown.pick?.('omega-centauri');
    const bar = document.querySelector('.galaxy-visit');
    const seen = [...(bar?.children ?? [])].filter((each) => !each.hasAttribute('hidden'));
    expect(seen.map(({ textContent }) => textContent)).toEqual([
      '← Back',
      'Omega Centauri',
      'Go in',
    ]);
    expect(bar?.querySelector('[aria-haspopup]:not([hidden])')).toBeNull();
    expect(show).not.toHaveBeenCalled();
  });

  it('goes in to a black hole on one tap and back to the same view, its evidence apart', () => {
    const { shown, change, show, setCamera } = mounted();
    const start = { ...off, camera: { ...off.camera, distance: 3.6e14 } };
    let current: ViewState = start;
    change.mockImplementation((update) => {
      current = update(current);
      shown.show?.(current, JD);
    });
    shown.show?.(start, JD);
    shown.pick?.('gaia-bh3');
    // One step for browser Back, straight home.
    expect(change).toHaveBeenCalledOnce();
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    expect(current).toMatchObject({ galactic: 'gaia-bh3', hole: 'gaia-bh3' });
    expect(current.camera.distance).toBeLessThan(start.camera.distance);
    expect(setCamera).toHaveBeenCalledOnce();
    expect(show).not.toHaveBeenCalled();
    document.querySelector<HTMLButtonElement>('[aria-label="About Gaia BH3"]')?.click();
    expect(show.mock.calls[0]?.[0].title).toContain('Gaia BH3');
    // An arm or the flare has nothing further in.
    document.querySelector<HTMLButtonElement>('.galaxy-visit button')?.click();
    expect(current).toEqual(start);
    shown.pick?.('local');
    expect(current).toMatchObject({ galactic: 'local', hole: null });
    // Omega Centauri is a whole cluster to arrive at, with its own way further in.
    shown.pick?.('omega-centauri');
    expect(current).toMatchObject({ galactic: 'omega-centauri', hole: null });
  });

  it('zooms back to the Sun when the camera already orbits the Sun at galactic distance', () => {
    const { shown, change, setCamera } = mounted();
    const start: ViewState = { ...off, focus: 'sun', camera: { ...off.camera, distance: 3e12 } };
    change.mockImplementation((update) => {
      update(start);
    });
    shown.show?.(start, JD);
    shown.pick?.('sun');
    expect(setCamera).toHaveBeenCalledWith({ ...start.camera, distance: 4 });
    document.querySelector<HTMLButtonElement>('.galaxy-visit button')?.click();
    expect(setCamera).toHaveBeenLastCalledWith(start.camera);
  });

  it('switches between the telescope and orbit views without losing the way back', async () => {
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockImplementation((url) =>
      Promise.resolve(Response.json(url.includes('pictures') ? pictures : sStars)),
    );
    let current = on;
    change.mockImplementation((update) => {
      current = update(current);
      shown.show?.(current, JD);
    });
    shown.show?.(on, JD);
    shown.pick?.('centre');
    document.querySelector<HTMLButtonElement>('[aria-label="About Sagittarius A*"]')?.click();
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledOnce();
    });
    const centre = show.mock.calls[0]?.[0];
    centre?.related?.[1]?.run();
    expect(current.centre).toBe('eht');
    expect(setCamera).toHaveBeenLastCalledWith(current.camera);
    centre?.related?.[0]?.run();
    expect(current.centre).toBe('sgra');
    document.querySelector<HTMLButtonElement>('.galaxy-visit button')?.click();
    expect(current).toEqual(on);
  });

  it('flies on the first tap, with the cards and the way back available separately', async () => {
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockImplementation((url) =>
      Promise.resolve(Response.json(url.includes('pictures') ? pictures : sStars)),
    );
    const start = { ...on, camera: { ...on.camera, distance: 3.6e14 } };
    const tap = (selector: string) => document.querySelector<HTMLButtonElement>(selector)?.click();
    let current = start;
    change.mockImplementation((update) => {
      current = update(current);
      shown.show?.(current, JD);
    });
    shown.show?.(start, JD);
    shown.pick?.('centre');
    expect(current.centre).toBe('sgra');
    expect(current.camera.distance).toBeCloseTo(1.17e8, -6);
    expect(setCamera).toHaveBeenCalledWith(current.camera);
    expect(show).not.toHaveBeenCalled();
    tap('[aria-label="About Sagittarius A*"]');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledOnce();
    });
    const centre = show.mock.calls[0]?.[0];
    expect(centre?.title).toBe('Sagittarius A*, the Milky Way’s black hole');
    expect(centre?.pictures?.pictures).toHaveLength(4);
    tap('.galaxy-visit button');
    expect(current).toEqual(start);
    expect(setCamera).toHaveBeenLastCalledWith(start.camera);
    shown.pick?.('sun');
    expect(current.focus).toBe('sun');
    expect(show).toHaveBeenCalledOnce();
    tap('[aria-label="About Sun"]');
    show.mock.calls[1]?.[0].related?.[0]?.run();
    expect(current.focus).toBe('earth');
    expect(current.camera.distance).toBe(3_750_000);
    shown.pick?.('norma');
    expect(current.galactic).toBe('norma');
    expect(setCamera).toHaveBeenLastCalledWith(current.camera);
    tap('[aria-label="About Norma arm"]');
    show.mock.calls[2]?.[0].related?.[0]?.run();
    expect(current.layers.has('milkyWay')).toBe(true);
    centre?.related?.[2]?.run();
    expect(current.galactic).toBeNull();
    expect(current.camera.distance).toBeGreaterThan(1e13);
    centre?.related?.[3]?.run();
    expect(current.camera.distance).toBeGreaterThan(2e14);
    change.mockClear();
    shown.pick?.('nowhere');
    expect(change).not.toHaveBeenCalled();
    expect(show).toHaveBeenCalledTimes(3);
  });
});

describe('returning from a galactic visit', () => {
  function journey(start: ViewState) {
    const { shown, change, context, setCamera, show } = mounted();
    let current = start;
    change.mockImplementation((update) => {
      current = update(current);
      shown.show?.(current, JD);
    });
    shown.show?.(current, JD);
    const move = vi.mocked(context.camera.onCameraChange).mock.calls.at(-1)?.[0];
    if (!move) throw new Error('No camera listener');
    return {
      zoom: (distance: number) => {
        move({ ...current.camera, distance }, current.focus);
      },
      back: () => document.querySelector<HTMLButtonElement>('.galaxy-visit button')?.click(),
      shown,
      setCamera,
      show,
      change,
      state: () => current,
    };
  }

  it('leaves the flare timeline and restores the Stars view with Back', () => {
    const start: ViewState = {
      ...on,
      topic: 'stars',
      camera: { ...on.camera, distance: 1e14 },
    };
    const { shown, state, back, setCamera, show } = journey(start);
    shown.pick?.('flare');
    expect(state()).toMatchObject({ galactic: 'flare', flare: -180 });
    expect(show).not.toHaveBeenCalled();
    const timeline = document.querySelector<HTMLElement>('.flare-journey');
    expect(timeline?.hidden).toBe(false);
    timeline?.querySelector<HTMLButtonElement>('[aria-label="Next stop"]')?.click();
    expect(state().flare).toBe(-100);
    back();
    expect(timeline?.hidden).toBe(true);
    expect(state()).toEqual(start);
    expect(setCamera).toHaveBeenLastCalledWith(start.camera);
  });

  it('cancels a pending close-up when Back interrupts the flight to the gas stream', () => {
    const start: ViewState = {
      ...off,
      topic: 'black-holes',
      camera: { ...off.camera, distance: 1e14 },
    };
    const { shown, state, back } = journey(start);
    shown.pick?.('gas-stream');
    expect(state().hole).toBe('v616-mon');
    back();
    expect(state()).toEqual(start);
  });

  it('steps from Gaia BH1 to the stream and back through the same orbit to the list', () => {
    const start: ViewState = {
      ...on,
      topic: 'black-holes',
      camera: { ...on.camera, distance: 3.6e14 },
    };
    const { shown, state, change, show, back, setCamera } = journey(start);
    shown.pick?.('gaia-bh1');
    // Back out at its ring, where its card is.
    change((view) => ({ ...view, hole: null, camera: { ...view.camera, distance: 4e12 } }));
    const quiet = state();
    document.querySelector<HTMLButtonElement>('[aria-label="About Gaia BH1"]')?.click();
    show.mock.calls[0]?.[0].related?.find((step) => step.label.includes('V616'))?.run();
    expect(state()).toMatchObject({ galactic: 'v616-mon', hole: 'v616-mon' });
    change((view) => ({ ...view, hole: null }));
    back();
    expect(state()).toEqual(quiet);
    expect(setCamera).toHaveBeenLastCalledWith(quiet.camera);
    back();
    expect(state()).toEqual(start);
    expect(setCamera).toHaveBeenLastCalledWith(start.camera);
  });

  it('returns through the previous arm and restores the original angle', () => {
    const start = { ...off, camera: { ...off.camera, distance: 3.6e14 } };
    const { shown, state, back } = journey(start);
    shown.pick?.('outer');
    shown.pick?.('local');
    expect(state().galactic).toBe('local');
    back();
    expect(state().galactic).toBe('outer');
    back();
    expect(state()).toEqual(start);
  });

  it('uses the whole Galaxy when opening a shared arm link without a previous view', () => {
    const { state, back } = journey({ ...off, galactic: 'local' });
    back();
    expect(state().galactic).toBeNull();
    expect(state().camera.distance).toBeGreaterThan(2e14);
  });

  it('converts solar radii when zooming out and frames the Galaxy after a visit from near Earth', async () => {
    const { shown, state, zoom } = journey(on);
    shown.pick?.('sun');
    zoom(1e12);
    await Promise.resolve();
    expect(state().focus).toBe('sun');
    zoom(4e12);
    await Promise.resolve();
    expect(state().focus).toBe('earth');
    expect(state().camera.distance).toBeGreaterThan(2e14);
  });

  it('hides visit controls on a spacecraft and releases it for a visit to nearby systems', () => {
    const { shown, state, change } = journey({ ...on, on: { kind: 'craft', id: 'd01093' } });
    expect(document.querySelector<HTMLElement>('.galaxy-visit')?.hidden).toBe(true);
    shown.pick?.('nearby');
    expect(change).toHaveBeenCalledWith(expect.any(Function), 'step');
    expect(state().on).toBeNull();
    expect(state().camera.distance).toBeGreaterThan(off.camera.distance);
  });

  it('colours by how we know it from the side panel’s Stars, and back, the camera unmoved (#2339)', () => {
    const { state, shown } = journey({ ...on, topic: 'stars' });
    const pressed = () =>
      document.querySelector('.galaxy-panel .star-colours [aria-pressed="true"]')?.textContent;
    expect(pressed()).toBe('True colours');
    // Each button is a pick, as a line of a list is.
    shown.pick?.('colour-known');
    expect(state()).toEqual({ ...on, topic: 'stars', colourBy: 'known' });
    expect(pressed()).toBe('How we know it');
    expect(document.querySelector('.galaxy-panel .galaxy-drawer-key')?.textContent).toContain(
      'Modelled',
    );
    shown.pick?.('colour-light');
    expect(state()).toEqual({ ...on, topic: 'stars' });
    expect(pressed()).toBe('True colours');
  });

  it('lights a kind of star from the chart in the side panel’s Stars, the camera unmoved (#2341)', async () => {
    const { state, shown } = journey({ ...on, topic: 'stars' });
    const chart = () => document.querySelector<HTMLElement>('.galaxy-panel .star-chart');
    const pressed = () => chart()?.querySelector('[aria-pressed="true"]')?.textContent;
    expect(chart()?.hidden).toBe(false);
    expect(pressed()).toBeUndefined();
    // Each button is a pick; the one lit, picked again, is put out.
    shown.pick?.('lit-orange-giants');
    expect(state()).toEqual({ ...on, topic: 'stars', lit: 'orange-giants' });
    expect(pressed()).toBe('Orange giants');
    shown.pick?.('lit-red-dwarfs');
    expect(pressed()).toBe('Red dwarfs');
    // With "how we know it" the chart is away, and the kind is kept for when it is back.
    shown.pick?.('colour-known');
    expect(chart()?.hidden).toBe(true);
    expect(state().lit).toBe('red-dwarfs');
    shown.pick?.('colour-light');
    expect(pressed()).toBe('Red dwarfs');
    shown.pick?.('lit-red-dwarfs');
    expect(state()).toEqual({ ...on, topic: 'stars' });
    // The file asked for by the chart cannot be had here: the chart says so in words.
    await vi.waitFor(() => {
      expect(chart()?.querySelector('.star-chart-said')?.textContent).toContain('did not load');
    });
  });

  it('opens a topic in the side panel, and the map again, without moving the camera or the time', () => {
    const { state } = journey(on);
    const pressed = (): string[] =>
      [...document.querySelectorAll('.galaxy-panel-topics [aria-pressed="true"]')].map(
        (button) => button.textContent,
      );
    expect(pressed()).toEqual(['Where am I?']);
    document.querySelector<HTMLButtonElement>('.galaxy-panel [data-topic="stars"]')?.click();
    expect(state()).toEqual({ ...on, topic: 'stars' });
    expect(pressed()).toEqual(['Stars']);
    expect(document.querySelector('.galaxy-panel')?.textContent).toContain('Hipparcos');
    // Its × and "Where am I?" both go back to the map.
    document.querySelector<HTMLButtonElement>('.galaxy-panel .galaxy-drawer-close')?.click();
    expect(state()).toEqual(on);
    document.querySelector<HTMLButtonElement>('.galaxy-panel .galaxy-drawer-size')?.click();
    document.querySelector<HTMLButtonElement>('.galaxy-panel [data-topic="arms"]')?.click();
    document.querySelector<HTMLButtonElement>('.galaxy-panel [data-topic="where"]')?.click();
    expect(state()).toEqual(on);
    expect(pressed()).toEqual(['Where am I?']);
  });
});

describe('a constellation in 3D', () => {
  const files: Record<string, unknown> = {
    '/data/figure-depths.json': depths,
    '/data/sky.json': sky,
    '/skycultures/chinese/index.json': chinese,
  };
  const serve = (url: string) =>
    url in files
      ? Promise.resolve(Response.json(files[url]))
      : Promise.reject(new Error('offline'));
  const globe = (constellation: string | null, culture: SkyCulture = 'modern'): ViewState => ({
    ...off,
    mode: 'globe',
    culture,
    constellation,
  });
  const titles = (show: { mock: { calls: [MarkerCardContent][] } }) =>
    show.mock.calls.map(([card]) => card.title);

  it('explores a link and a second culture in place, with a separate flight to the full map', async () => {
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    // Nothing yet to open a card for.
    shown.pick?.('figure');
    shown.show?.(globe('Ori'), JD);
    // Found, but not flown to: its name, tapped, opens its card.
    await vi.waitFor(() => {
      shown.pick?.('figure');
      expect(titles(show)).toEqual(['Orion in 3D']);
    });
    expect(setCamera).not.toHaveBeenCalled();
    // Another culture replaces the explorer without taking over the globe.
    shown.show?.(globe('001', 'chinese'), JD);
    await vi.waitFor(() => {
      expect(document.querySelector('.figure-explorer h2')?.textContent).toContain('Net');
    });
    expect(setCamera).not.toHaveBeenCalled();
    document.querySelector<HTMLButtonElement>('.figure-explorer details button')?.click();
    expect(document.querySelector('.figure-explorer')).toBeNull();
    shown.pick?.('figure');
    expect(titles(show)).toEqual(['Orion in 3D', 'Net in 3D']);
    expect(setCamera).toHaveBeenCalledOnce();
    expect(change.mock.calls.at(-1)?.[0](on).camera).toEqual(setCamera.mock.calls[0]?.[0]);
    // Its steps: back to the sky, and put away.
    const [toSky, beside, away] = show.mock.calls[1]?.[0].related ?? [];
    toSky?.run();
    expect(change.mock.calls.at(-1)?.[0](globe('001', 'chinese'))).toMatchObject({
      mode: 'sky',
      constellation: null,
    });
    away?.run();
    expect(change.mock.calls.at(-1)?.[0](globe('001', 'chinese')).constellation).toBeNull();
    beside?.run();
    expect(setCamera).toHaveBeenCalledTimes(2);
    // Shown again, as time passes: drawn, not fetched or flown to again.
    const fetched = vi.mocked(context.fetchJson).mock.calls.length;
    shown.show?.(globe('001', 'chinese'), JD);
    expect(vi.mocked(context.fetchJson).mock.calls.length).toBe(fetched);
    // Put away and back, or in deep time: not flown to twice.
    shown.show?.(globe(null), JD);
    shown.show?.({ ...globe('001', 'chinese'), ma: 66, deepScale: 'all' }, JD);
    shown.show?.(globe('001', 'chinese'), JD);
    await vi.waitFor(() => {
      shown.pick?.('figure');
      expect(titles(show)).toHaveLength(3);
    });
    expect(setCamera).toHaveBeenCalledTimes(2);
    expect(document.querySelector('.figure-explorer h2')?.textContent).toContain('Net');
    shown.show?.(off, JD);
    expect(document.querySelector('.figure-explorer')).toBeNull();
  });

  it('resumes a shared star visit in the figure without opening a second modal over the star', async () => {
    const { shown, context, change } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    const state = globe('Ori');
    shown.show?.({ ...state, exo: '24436~star' }, JD);
    expect(document.querySelector('.figure-explorer')).toBeNull();
    shown.show?.(state, JD);
    await vi.waitFor(() => {
      expect(document.querySelector('.figure-explorer')).not.toBeNull();
    });
    document.querySelector<HTMLButtonElement>('.figure-explorer header button')?.click();
    expect(change.mock.calls.at(-1)?.[0](state)).toEqual({
      ...state,
      mode: 'sky',
      constellation: null,
    });
    shown.show?.(off, JD);
  });

  it('when quickly changing figures opens only the last one', async () => {
    const { shown, context } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(off, JD);
    shown.show?.(globe('Cyg'), JD);
    shown.show?.(globe('Lyr'), JD);
    await vi.waitFor(() => {
      expect(document.querySelector('.figure-explorer h2')?.textContent).toContain('Lyra');
    });
  });

  it('Given one that is not there, or whose file cannot be had, Then the reader is told', async () => {
    const { shown, context, show, notify } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(globe('Nope'), JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(expect.stringContaining('No figure Nope to show in 3D'));
    });
    shown.show?.(globe('001', 'egyptian'), JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(expect.stringContaining('No figure 001 to show in 3D'));
    });
    expect(show).not.toHaveBeenCalled();
  });
});

describe('going in to the black hole', () => {
  const serve = (url: string) =>
    url === '/data/s-stars.json'
      ? Promise.resolve(Response.json(sStars))
      : Promise.reject(new Error('offline'));
  const inside: ViewState = { ...off, mode: 'globe', centre: 'sgra' };
  const titles = (show: { mock: { calls: [MarkerCardContent][] } }) =>
    show.mock.calls.map(([card]) => card.title);

  it('flies directly to the orbits and leaves the sky unobscured until a star is tapped', async () => {
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(off, JD);
    change.mockImplementation((update) => {
      update(off);
    });
    shown.pick?.('centre');
    const next = change.mock.calls.at(-1)?.[0]({ ...off, focus: 'mars', ma: 66 });
    expect(next).toMatchObject({ mode: 'globe', focus: 'earth', centre: 'sgra', ma: null });
    shown.show?.(inside, JD);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(show).not.toHaveBeenCalled();
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(next?.camera);
    // A star's name tapped: their card again. Back to Earth: gone in no more.
    shown.pick?.('centre-S2');
    expect(titles(show).at(-1)).toBe('The stars round Sagittarius A*');
    const leave = show.mock.calls.at(-1)?.[0].related?.at(-1);
    leave?.run();
    expect(change.mock.calls.at(-1)?.[0](inside).centre).toBeNull();
    shown.show?.(off, JD);
  });

  it('Given a link gone in, Then it stays where the link put the camera; unloadable, the reader is told', async () => {
    const first = mounted();
    vi.mocked(first.context.fetchJson).mockImplementation(serve);
    first.shown.show?.(inside, JD);
    await vi.waitFor(() => {
      expect(vi.mocked(first.context.fetchJson)).toHaveBeenCalled();
    });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(first.setCamera).not.toHaveBeenCalled();
    expect(first.show).not.toHaveBeenCalled();
    first.shown.show?.(off, JD);
    const offline = mounted();
    vi.mocked(offline.context.fetchJson).mockRejectedValue(new Error('offline'));
    offline.shown.show?.(inside, JD);
    await vi.waitFor(() => {
      expect(offline.notify).toHaveBeenCalledWith(
        'The stars round the black hole could not be loaded',
      );
    });
    offline.shown.show?.(off, JD);
  });
});
