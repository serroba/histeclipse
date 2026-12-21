// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { createStore } from '../state/store';
import { defaultViewState, type ViewState } from '../state/viewState';
import { createMapSheet } from './sheet';
import { earthSurface } from './earth';
import { mountAtlas } from './index';

const state: ViewState = {
  ...defaultViewState(new Date()),
  ma: 70.5,
  deepScale: 'all',
  mode: 'globe',
};
const first = {
  name: 'Tyrannosaurus',
  id: 'a',
  detail: 'Montana',
  point: { latitude: 30, longitude: -110 },
  inspect: vi.fn(),
  lineage: true,
};
const second = { ...first, id: 'b', detail: 'Alberta', inspect: vi.fn() };

function setup() {
  const store = createStore(state);
  const flyTo = vi.fn();
  let active = false;
  const time = {
    playing: () => active,
    step: vi.fn(),
    held: {
      resume() {
        active = true;
      },
    },
    stopPlay() {
      active = false;
    },
    bar: document.createElement('div'),
  };
  const select = vi.fn();
  const host = document.createElement('div');
  const home = document.createElement('div');
  document.body.append(home);
  home.append(host);
  const zoomTo = vi.fn();
  const setInsets = vi.fn();
  const setCamera = vi.fn();
  const earth = earthSurface(host, { flyTo, zoomTo, setInsets, setCamera });
  const sheet = createMapSheet('/', time, store, earth, select);
  const { dialog } = sheet;
  document.body.append(dialog);
  dialog.showModal();
  const stage = dialog.querySelector('.atlas-stage');
  if (!stage) throw Error('No stage');
  Object.defineProperties(stage, { clientWidth: { value: 720 }, clientHeight: { value: 360 } });
  const button = (label: string) =>
    dialog.querySelector<HTMLButtonElement>('[aria-label="' + label + '"]')?.click();
  return {
    store,
    flyTo,
    time,
    sheet,
    dialog,
    button,
    select,
    stage,
    earth,
    host,
    home,
    zoomTo,
    setInsets,
    setCamera,
  };
}
it('selects one record in a cluster and returns to its location', async () => {
  const { sheet, dialog, button, select, stage, setCamera } = setup();
  sheet.render(state, [first, second], null);
  expect(dialog.querySelector('output')?.textContent).toBe('70.5 Ma');
  button('Zoom in');
  stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
  stage.dispatchEvent(new WheelEvent('wheel', { deltaY: 1 }));
  button('Fit world');
  button('Inspect 2 records near Tyrannosaurus');
  expect(dialog.textContent).toContain('2 here');
  button('All finds');
  const search = dialog.querySelector<HTMLInputElement>('input[type=search]');
  if (!search) throw Error('No search');
  search.value = 'unknown';
  search.dispatchEvent(new Event('input'));
  expect(dialog.textContent).toContain('No matching');
  search.value = 'alberta';
  search.dispatchEvent(new Event('input'));
  dialog.querySelector<HTMLButtonElement>('[data-record="b"]')?.click();
  expect(select).toHaveBeenCalledWith('b');
  expect(second.inspect).toHaveBeenCalledOnce();
  expect(dialog.querySelector('[data-selected=true]')).not.toBeNull();
  button('Close explorer');
  await vi.waitFor(() => {
    expect(setCamera).toHaveBeenCalledWith(
      expect.objectContaining({ target: second.point }),
      'instant',
    );
  });
  dialog.remove();
});

it('shares play and scrub with the globe even without geography', () => {
  const { sheet, dialog, button, store, time } = setup();
  sheet.render({ ...state, ma: 3000, deepScale: 'eons' }, [], null);
  expect(dialog.textContent).toContain('No reconstructed geography');
  expect(dialog.textContent).toContain('No finds');
  button('Play');
  expect(time.playing()).toBe(true);
  button('Pause');
  expect(time.playing()).toBe(false);
  const input = dialog.querySelector<HTMLInputElement>('input[type=range]');
  if (!input) throw Error('No slider');
  input.value = '-151.5';
  input.dispatchEvent(new Event('input'));
  expect(store.get().ma).toBe(151.5);
  sheet.render(state, [first], first.id);
  dialog.querySelector<HTMLButtonElement>('.atlas-pin')?.click();
  expect(first.inspect).toHaveBeenCalled();
  dialog.remove();
});

it('opens lazily, marks a globe selection and withdraws the last layer', async () => {
  const { store, time, earth, dialog } = setup();
  dialog.remove();
  time.bar.innerHTML = '<div class="deep-controls"></div>';
  const atlas = mountAtlas(store, time, earth, '/');
  const read = vi.fn(() => [first]);
  atlas.offer('fossils', read);
  atlas.select(first.id);
  await Promise.resolve();
  expect(read).not.toHaveBeenCalled();
  time.bar.querySelector('button')?.click();
  await vi.waitFor(() => {
    expect(document.querySelector('[data-record="a"][aria-pressed=true]')).not.toBeNull();
  });
  atlas.offer('fossils', null);
  await Promise.resolve();
  expect(time.bar.querySelector('button')?.hidden).toBe(true);
  expect(document.querySelector('dialog')?.open).toBe(false);
  document.querySelector('dialog')?.remove();
});

it('paints sea and land and ignores stale terrain responses', async () => {
  const bytes = new Uint8ClampedArray([0, 0, 0, 255, 255, 0, 0, 255]);
  const ctx = {
    drawImage: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    clip: vi.fn(),
    fillRect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    getImageData: () => ({ data: bytes }),
    putImageData: vi.fn(),
  };
  const context = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as unknown as CanvasRenderingContext2D);
  const decode = vi.spyOn(HTMLImageElement.prototype, 'decode').mockResolvedValue(undefined);
  const { sheet, dialog } = setup();
  try {
    sheet.render(state, [first], null);
    sheet.render({ ...state, ma: 0 }, [first], null);
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('present day');
    });
    expect(ctx.putImageData).toHaveBeenCalled();
    expect(bytes[2]).toBeGreaterThan(bytes[0] ?? 0);
    expect(bytes[4]).toBeGreaterThan(bytes[6] ?? 0);
    sheet.render(state, [first], null);
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('70 Ma');
    });
    const lastGrid = ctx.drawImage.mock.calls.at(-1)?.[0] as HTMLCanvasElement;
    expect(lastGrid).toBeInstanceOf(HTMLCanvasElement);
    ctx.drawImage.mockClear();
    decode.mockRejectedValueOnce(new Error('offline'));
    sheet.render({ ...state, ma: 90 }, [], null);
    // The earlier geography remains visible only while the new one is pending.
    expect(ctx.drawImage.mock.calls.at(-1)?.[0]).toBe(lastGrid);
    ctx.drawImage.mockClear();
    await vi.waitFor(() => {
      expect(dialog.textContent).toContain('Geography unavailable');
    });
    expect(ctx.drawImage).not.toHaveBeenCalled();
  } finally {
    dialog.remove();
    context.mockRestore();
    decode.mockRestore();
  }
});

it('only pans during captured drags and does not drag from a pin', () => {
  const { stage, sheet, dialog, button } = setup();
  sheet.render(state, [first], null);
  const capture = vi.fn();
  Object.assign(stage, { setPointerCapture: capture, hasPointerCapture: (id: number) => id === 1 });
  const drag = (type: string, x: number, id = 1) =>
    new PointerEvent(type, { pointerId: id, clientX: x, bubbles: true });
  stage.querySelector('button')?.dispatchEvent(drag('pointerdown', 0));
  expect(capture).not.toHaveBeenCalled();
  const left = () => stage.querySelector('button')?.style.left;
  const start = left();
  stage.dispatchEvent(drag('pointermove', 20));
  stage.dispatchEvent(drag('pointerdown', 0));
  stage.dispatchEvent(drag('pointermove', 30, 2));
  expect(left()).toBe(start);
  stage.dispatchEvent(drag('pointermove', 30));
  expect(left()).not.toBe(start);
  stage.dispatchEvent(drag('lostpointercapture', 30));
  stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  stage.dispatchEvent(new WheelEvent('wheel', { deltaY: -1 }));
  button('Zoom out');
  dialog.remove();
});

it('keeps one camera and timeline and restores the globe when leaving', async () => {
  const { sheet, button, dialog, host, home, earth, setInsets, zoomTo, time } = setup();
  sheet.render(state, [first], first.id);
  const slider = dialog.querySelector('input[type=range]');
  earth.insets(12, 22, 0);
  button('3D globe');
  expect(host.parentElement).toBe(dialog);
  earth.insets(20, 40, 0);
  button('Zoom in');
  button('Fit world');
  expect(zoomTo).toHaveBeenCalledWith(3.2);
  button('3D globe');
  button('2D map');
  expect(host.parentElement).toBe(home);
  expect(setInsets).toHaveBeenLastCalledWith({ top: 20, bottom: 40, left: 0, right: 0 });
  expect(dialog.querySelector('input[type=range]')).toBe(slider);
  button('Play');
  expect(time.playing()).toBe(true);
  button('3D globe');
  expect(host.parentElement).toBe(dialog);
  expect(dialog.querySelector<HTMLButtonElement>('[aria-label="Life through time"]')?.hidden).toBe(
    true,
  );
  button('Close explorer');
  await vi.waitFor(() => {
    expect(host.parentElement).toBe(home);
  });
  home.remove();
  dialog.remove();
});

it('opens the marked lineage at the age under inspection', () => {
  const { sheet, button, dialog, store, time } = setup();
  store.set({ ...state, finds: { group: 'dinosaurs', pbdb: 38613, site: 2 } });
  sheet.render(store.get(), [first], first.id);
  expect(dialog.querySelector<HTMLButtonElement>('[aria-label="Life through time"]')?.hidden).toBe(
    false,
  );
  button('Play');
  button('Life through time');
  expect(dialog.open).toBe(false);
  expect(time.playing()).toBe(false);
  expect(store.get().lineages).toEqual({ group: 'dinosaurs', pick: 38613, site: 2, at: 70.5 });
  dialog.remove();
});

it('returns to the coast under the camera even after leaving a selected fossil', () => {
  const { sheet, button, stage, dialog, store, setCamera } = setup();
  const camera = { target: { latitude: -32, longitude: 179 }, distance: 2.2 };
  store.set({ ...state, camera });
  sheet.render(store.get(), [first], first.id);
  sheet.start();
  button('2D map');
  button('3D globe');
  expect(setCamera).toHaveBeenCalledWith(camera, 'instant');
  button('2D map');
  button('Zoom in');
  for (const key of ['ArrowRight', 'ArrowUp'])
    stage.dispatchEvent(new KeyboardEvent('keydown', { key }));
  button('3D globe');
  const result = setCamera.mock.calls.at(-1)?.[0] as typeof camera;
  expect(result.distance).toBeCloseTo(1.8);
  expect(result.target.longitude).toBeLessThan(-160);
  expect(result.target.latitude).toBeGreaterThan(-32);
  dialog.remove();
});
