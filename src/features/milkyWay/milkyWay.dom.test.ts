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
import pictures from '../../../public/data/galactic-centre-pictures.json' with { type: 'json' };
import depths from '../../../public/data/figure-depths.json' with { type: 'json' };
import sky from '../../../public/data/sky.json' with { type: 'json' };
import sStars from '../../../public/data/s-stars.json' with { type: 'json' };
import chinese from '../../../public/skycultures/chinese/index.json' with { type: 'json' };
import type { SkyCulture } from '../../data/skyCultures';
import type { MarkerCardContent } from '../../ui/markerCard';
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
          holdPoint: () => undefined,
        } as unknown as LayerHost),
    },
    notify,
    refresh: vi.fn(),
    change,
    cards: { show, open: () => false },
    camera: { setCamera },
  } as unknown as FeatureContext<Capability>;
  const shown = milkyWayFeature.mount(context, context);
  const panel = () => container.querySelector<HTMLElement>('.galaxy-panel');
  const said = () => container.querySelector('.galaxy-said')?.textContent ?? '';
  return { shown, panel, said, context, change, show, setCamera, notify };
}

describe('the Milky Way beside the globe', () => {
  it('compares measured radii and errors on one scale and visits the selected galaxy', () => {
    const { shown, panel, change, setCamera } = mounted();
    shown.show?.(on, JD);
    expect(document.querySelector('.wind-comparison')).toBeNull();
    panel()?.querySelector<HTMLButtonElement>('.galaxy-winds')?.click();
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

  it('releases the Moon viewpoint before flying from the panel to the Local Group', async () => {
    const { shown, panel, change, setCamera } = mounted();
    const state = { ...on, view: 'moon-from-earth' as const };
    shown.show?.(state, JD);
    panel()?.querySelector<HTMLButtonElement>('.galaxy-beyond')?.click();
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
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockResolvedValue(Response.json(pictures));
    shown.show?.(on, JD);
    shown.pick?.('centre');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(1);
    });
    const centre = show.mock.calls[0]?.[0];
    expect(centre?.title).toBe('Sagittarius A*, the Milky Way’s black hole');
    expect(centre?.pictures?.pictures).toHaveLength(4);
    // Its steps fly the camera: towards the centre, and face on (after going in to it).
    centre?.related?.[2]?.run();
    centre?.related?.[3]?.run();
    const viewed = change.mock.calls.map(([update]) => update(on));
    expect(viewed.map((state) => state.camera.distance > 1e13)).toEqual([true, true]);
    // The globe's camera, which follows the store only when told, glides there too.
    expect(setCamera.mock.calls.map(([camera]) => camera)).toEqual(
      viewed.map((state) => state.camera),
    );
    // The Sun's card goes back to the Solar System; an arm's picks it on the map.
    shown.pick?.('sun');
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(2);
    });
    show.mock.calls[1]?.[0].related?.[0]?.run();
    expect(change.mock.calls.at(-1)?.[0](on).camera.distance).toBe(3_750_000);
    expect(setCamera.mock.calls.at(-1)?.[0].distance).toBe(3_750_000);
    shown.pick?.('nearby');
    const local = change.mock.calls.at(-1)?.[0](on);
    expect(local?.camera.distance).toBeCloseTo(711986999783.6, 0);
    expect(setCamera).toHaveBeenLastCalledWith(local?.camera);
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
    show.mock.calls[0]?.[0].related?.[2]?.run();
    expect(change).not.toHaveBeenCalled();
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

  it('Given a link to one, Then it is drawn where the link put the camera; one asked for after is flown to, its card opened', async () => {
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
    // Another culture's, tapped in the sky: flown to, and its card opened.
    shown.show?.(globe('001', 'chinese'), JD);
    await vi.waitFor(() => {
      expect(titles(show)).toEqual(['Orion in 3D', 'Net in 3D']);
    });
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
  });

  it('Given one asked for and another before it is found, Then only the last is flown to', async () => {
    const { shown, context, show } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(off, JD);
    shown.show?.(globe('Cyg'), JD);
    shown.show?.(globe('Lyr'), JD);
    await vi.waitFor(() => {
      expect(titles(show)).toEqual(['Lyra in 3D']);
    });
  });

  it('Given one that is not there, or whose file cannot be had, Then the reader is told', async () => {
    const { shown, context, show, notify } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(globe('Nope'), JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('No figure Nope to show in 3D');
    });
    shown.show?.(globe('001', 'egyptian'), JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('No figure 001 to show in 3D');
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

  it('Given the black hole’s card, Then going in flies there among its stars and opens their card', async () => {
    const { shown, context, change, show, setCamera } = mounted();
    vi.mocked(context.fetchJson).mockImplementation(serve);
    shown.show?.(off, JD);
    shown.pick?.('centre');
    await vi.waitFor(() => {
      expect(titles(show)).toEqual(['Sagittarius A*, the Milky Way’s black hole']);
    });
    const goIn = show.mock.calls[0]?.[0].related?.find(
      ({ label }) => label === 'Go in to the black hole',
    );
    goIn?.run();
    const next = change.mock.calls.at(-1)?.[0]({ ...off, focus: 'mars', ma: 66 });
    expect(next).toMatchObject({ mode: 'globe', focus: 'earth', centre: 'sgra', ma: null });
    expect(setCamera).toHaveBeenCalledExactlyOnceWith(next?.camera);
    // Or in with the telescope's picture over it.
    show.mock.calls[0]?.[0].related
      ?.find(({ label }) => label === 'Its picture over the model')
      ?.run();
    const photo = change.mock.calls.at(-1)?.[0](off);
    expect(photo?.centre).toBe('eht');
    expect(setCamera).toHaveBeenLastCalledWith(photo?.camera);
    setCamera.mockClear();
    shown.show?.(inside, JD);
    await vi.waitFor(() => {
      expect(titles(show).at(-1)).toBe('The stars round Sagittarius A*');
    });
    expect(setCamera).not.toHaveBeenCalled();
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
