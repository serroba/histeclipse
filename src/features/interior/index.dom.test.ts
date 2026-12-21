// @vitest-environment happy-dom
import type * as Three from 'three';
import { Texture, type OrthographicCamera } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createStore } from '../../state/store';
import { defaultViewState } from '../../state/viewState';
import { useManualFrames } from '../../test/fakes';
import { loadPicture } from '../../globe/pictureTexture';
import { mountInterior } from './index';
import { ORDER, radius, RADIUS, SHELLS } from './model';

const frames = useManualFrames();
const gpu = vi.hoisted(() => ({
  draw: vi.fn<(_scene: unknown, camera: OrthographicCamera) => void>(),
  dispose: vi.fn(),
  available: true,
  maxTextureSize: 8192,
}));
vi.mock('../../globe/pictureTexture', () => ({ loadPicture: vi.fn() }));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    constructor() {
      if (!gpu.available) throw new Error('WebGL unavailable');
    }
    domElement = document.createElement('canvas');
    debug = {};
    capabilities = { maxTextureSize: gpu.maxTextureSize, getMaxAnisotropy: () => 4 };
    setClearColor = vi.fn();
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    render = gpu.draw;
    dispose = gpu.dispose;
    forceContextLoss = vi.fn();
  },
}));

function mount() {
  const state = defaultViewState(new Date());
  const store = createStore(state);
  const pause = vi.fn();
  const part = mountInterior({ base: '/', store }, pause);
  store.subscribe(part.render);
  document.body.replaceChildren(...part.elements);
  part.render(state);
  part.open();
  function button(selector: string) {
    const found = document.querySelector<HTMLButtonElement>(selector);
    if (!found) throw new Error(selector);
    found.click();
  }
  return { store, pause, part, button, state };
}

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  gpu.maxTextureSize = 8192;
  gpu.available = true;
  vi.clearAllMocks();
});

describe('Inside Earth', () => {
  it('ignores a visit closed during load and reads the latest layer on reopening', async () => {
    const { store, part, state, button, pause } = mount();
    button('.inside-exit');
    part.open();
    store.set({ ...state, interior: 'lower-mantle' });
    await vi.dynamicImportSettled();
    expect(pause).toHaveBeenCalledTimes(2);
    expect(document.querySelectorAll('canvas')).toHaveLength(1);
    expect(document.querySelector('h3')?.textContent).toBe('Lower mantle');
    expect(part.watches(store.get())).toEqual(['lower-mantle']);
    document.querySelector('dialog')?.dispatchEvent(new Event('cancel'));
    expect(store.get()).toEqual(state);
    expect(gpu.dispose).toHaveBeenCalledOnce();
    expect(frames.disconnected()).toBe(1);
  });

  it('fits each shell, moves the orbit pivot for a close-up, and resets it', async () => {
    const { button, store } = mount();
    await vi.dynamicImportSettled();
    const host = document.querySelector('.inside-globe');
    const canvas = document.querySelector('canvas');
    if (!host || !canvas) throw new Error(document.body.textContent);
    Object.defineProperties(host, { clientWidth: { value: 800 }, clientHeight: { value: 600 } });
    Object.defineProperty(canvas, 'clientWidth', { value: 800 });
    frames.resize();
    const draw = () => {
      frames.next(performance.now() + 600);
      return gpu.draw.mock.lastCall?.[1].zoom ?? 0;
    };
    const legend = document.querySelector<HTMLElement>('.inside-magnified');
    const links: Record<(typeof ORDER)[number], string> = {
      crust: 'https://www.nps.gov/yose/learn/nature/granite.htm',
      'upper-mantle': 'https://naturalhistory.si.edu/explore/collections/geogallery/10026173',
      'lower-mantle': 'https://doi.org/10.1038/s41586-023-06215-0',
      'outer-core': 'https://www.usgs.gov/faqs/how-does-earths-core-generate-a-magnetic-field',
      'inner-core': 'https://doi.org/10.1038/s41561-021-00761-w',
    };
    expect(draw()).toBe(1);
    for (const id of ORDER) {
      const select = '[data-shell="' + id + '"]';
      button(select);
      expect(draw()).toBeCloseTo(RADIUS / radius(id));
      expect(document.querySelector('h3')?.textContent).toBe(SHELLS[id].name);
      expect(legend?.hidden).toBe(RADIUS / radius(id) <= 1.02);
      expect(document.querySelector('.inside-material a')?.getAttribute('href')).toBe(links[id]);
      button('.inside-heading button');
      expect(draw()).toBeGreaterThan(RADIUS / radius(id));
      expect(legend?.hidden).toBe(false);
      button('[aria-label="Reset view"]');
      expect(draw()).toBeCloseTo(RADIUS / radius(id));
      expect(legend?.hidden).toBe(RADIUS / radius(id) <= 1.02);
      button(select);
      expect(draw()).toBeGreaterThan(RADIUS / radius(id));
      expect(store.get().interior).toBe(id);
    }
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '-', '=', '+', 'Home']) {
      canvas.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }
    expect(draw()).toBeCloseTo(RADIUS / radius('inner-core'));
    button('[data-shell="whole"]');
    button('[data-shell="whole"]');
    expect(draw()).toBe(1);
    expect(loadPicture).not.toHaveBeenCalled();
    button('.inside-exit');
  });

  it('keeps a heat and neutral comparison in the same close-up and can zoom right out of it', async () => {
    const { store, button } = mount();
    await vi.dynamicImportSettled();
    button('[data-shell="crust"]');
    button('.inside-heading button');
    frames.next(performance.now() + 600);
    const camera = gpu.draw.mock.lastCall?.[1];
    const zoom = camera?.zoom;
    expect(zoom).toBe(200);
    const host = document.querySelector('.inside-content');
    expect(host?.hasAttribute('data-heat')).toBe(true);
    button('[aria-label="Materials"]');
    expect(host?.hasAttribute('data-heat')).toBe(false);
    button('[aria-label="Heat"]');
    expect(host?.hasAttribute('data-heat')).toBe(true);
    expect(camera?.zoom).toBe(zoom);
    for (let n = 0; n < 10 && store.get().interior !== null; n++) {
      button('[aria-label="Zoom out"]');
      frames.next(performance.now() + 600);
      await Promise.resolve();
    }
    expect(store.get().interior).toBeNull();
  });

  it('can travel through the entire cutaway without selecting a layer', async () => {
    const { part, store, button, state } = mount();
    button('.inside-exit');
    const canvas = document.createElement('canvas');
    part.connect({ canvas, tileLimits: null });
    store.set({ ...state, camera: { ...state.camera, distance: 1.05 } });
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120 }));
    await vi.dynamicImportSettled();
    const dialog = document.querySelector('dialog');
    const key = (key: string) => {
      dialog?.dispatchEvent(new KeyboardEvent('keydown', { key }));
      frames.next(performance.now() + 600);
    };
    vi.mocked(loadPicture).mockResolvedValue(new Texture());
    key('Tab');
    key('=');
    for (const id of [
      'crust',
      'upper-mantle',
      'lower-mantle',
      'outer-core',
      'outer-core',
      'inner-core',
    ]) {
      key('+');
      expect(store.get().interior).toBe(id);
    }
    // The core's texture stays sharp when zooming into it from the mantle.
    frames.next(performance.now() + 600);
    expect(document.querySelector('.inside-magnified')?.hasAttribute('hidden')).toBe(false);
    for (let n = 0; n < 7; n++) key('-');
    expect(store.get().interior).toBe('whole');
    const plot = document.querySelector('canvas');
    plot?.dispatchEvent(new WheelEvent('wheel', { deltaY: 120 }));
    frames.next(performance.now() + 600);
    await Promise.resolve();
    expect(store.get().interior).toBeNull();
  });

  it('reports the model depth, ignores drags and cancelled gestures, and picks on a tap', async () => {
    const { store, button } = mount();
    await vi.dynamicImportSettled();
    const canvas = document.querySelector('canvas');
    const label = document.querySelector<HTMLElement>('.inside-probe');
    if (!canvas || !label) throw new Error('missing cutaway');
    Object.assign(canvas, {
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
      getBoundingClientRect: () => new DOMRect(0, 0, 400, 400),
    });
    Object.defineProperties(canvas, { clientWidth: { value: 400 }, clientHeight: { value: 400 } });
    frames.next(performance.now());
    gpu.draw.mock.lastCall?.[1].updateMatrixWorld();
    const point = (type: string, x: number, y: number, init?: PointerEventInit) => {
      const event = new PointerEvent(type, {
        bubbles: true,
        pointerType: 'mouse',
        isPrimary: true,
        pointerId: 1,
        clientX: x,
        clientY: y,
        ...init,
      });
      Object.defineProperties(event, { offsetX: { value: x }, offsetY: { value: y } });
      canvas.dispatchEvent(event);
    };
    canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
    vi.useFakeTimers();
    point('pointermove', 200, 200);
    vi.advanceTimersByTime(100);
    expect(label.textContent).toContain('Inner core');
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -30, bubbles: true }));
    expect(label.hidden).toBe(true);
    point('pointermove', 200, 20);
    vi.advanceTimersByTime(100);
    expect(label.hidden).toBe(false);
    point('pointermove', 1, 1);
    vi.advanceTimersByTime(100);
    expect(label.hidden).toBe(true);
    point('pointerdown', 1, 1);
    point('pointerup', 1, 1);
    point('pointerdown', 190, 200);
    point('pointermove', 200, 200, { buttons: 1 });
    point('pointerup', 200, 200);
    point('pointerdown', 200, 200, { isPrimary: false });
    point('pointercancel', 200, 200);
    point('pointerup', 200, 200);
    expect(store.get().interior).toBe('whole');
    button('[aria-label="Reset view"]');
    frames.next(performance.now());
    gpu.draw.mock.lastCall?.[1].updateMatrixWorld();
    point('pointerdown', 200, 200, { pointerType: 'touch' });
    point('pointermove', 201, 200, { pointerType: 'touch' });
    point('pointerup', 201, 200, { pointerType: 'touch' });
    expect(store.get().interior).toBe('inner-core');
    button('.inside-exit');
  });

  it('requests the smaller sharp map once on a limited GPU and disposes it with the scene', async () => {
    gpu.maxTextureSize = 4096;
    const { button } = mount();
    await vi.dynamicImportSettled();
    const sharp = new Texture();
    const release = vi.spyOn(sharp, 'dispose');
    vi.mocked(loadPicture).mockResolvedValueOnce(sharp);
    button('[aria-label="Zoom in"]');
    frames.next(performance.now() + 600);
    await Promise.resolve();
    expect(loadPicture).toHaveBeenCalledWith('/textures/earth-blue-marble-4096.jpg');
    expect(release).not.toHaveBeenCalled();
    button('[aria-label="Zoom in"]');
    frames.next(performance.now() + 600);
    expect(loadPicture).toHaveBeenCalledOnce();
    button('.inside-exit');
    expect(release).toHaveBeenCalledOnce();
  });

  it('keeps the cutaway usable if the larger surface texture fails', async () => {
    const { button } = mount();
    await vi.dynamicImportSettled();
    vi.mocked(loadPicture).mockRejectedValueOnce(new Error('offline'));
    button('[aria-label="Zoom in"]');
    frames.next(performance.now() + 600);
    await Promise.resolve();
    button('[data-shell="outer-core"]');
    frames.next(performance.now() + 600);
    expect(document.querySelector('h3')?.textContent).toBe('Outer core');
    expect(gpu.draw.mock.lastCall?.[1].zoom).toBeCloseTo(RADIUS / radius('outer-core'));
    button('.inside-exit');
  });

  it('loads a sharp surface on zoom and releases it if it arrives after closing', async () => {
    const { button } = mount();
    await vi.dynamicImportSettled();
    const sharp = new Texture();
    const release = vi.spyOn(sharp, 'dispose');
    vi.mocked(loadPicture).mockResolvedValueOnce(sharp);
    button('[aria-label="Zoom in"]');
    frames.next(performance.now() + 600);
    expect(loadPicture).toHaveBeenCalledOnce();
    button('[aria-label="Zoom out"]');
    button('.inside-exit');
    await Promise.resolve();
    expect(release).toHaveBeenCalledOnce();
  });

  it('eases successive wheel steps and keeps the enclosing rock until explicitly exposed', async () => {
    gpu.maxTextureSize = 2048;
    const { button, store } = mount();
    await vi.dynamicImportSettled();
    const canvas = document.querySelector('canvas');
    const zoom = () => gpu.draw.mock.lastCall?.[1].zoom ?? 0;
    const shells = () =>
      (gpu.draw.mock.lastCall?.[0] as Three.Scene).children[0]?.children.filter(
        (child) => child.visible,
      ).length;
    frames.next(performance.now());
    expect(zoom()).toBe(1);
    const wheel = (deltaY: number, deltaMode = 0) => {
      canvas?.dispatchEvent(new WheelEvent('wheel', { deltaY, deltaMode }));
    };
    wheel(0);
    wheel(-120);
    wheel(-3, 1);
    frames.next(performance.now() + 22);
    expect(zoom()).toBeGreaterThan(1);
    expect(zoom()).toBeLessThan(Math.exp(0.00122 * 168));
    const part = zoom();
    wheel(1, 2);
    frames.next(performance.now() + 10);
    expect(zoom()).toBeLessThan(part);
    wheel(-120);
    button('[aria-label="Reset view"]');
    frames.next(performance.now() + 600);
    expect(zoom()).toBe(1);
    for (let n = 0; n < 7; n++) button('[aria-label="Zoom in"]');
    frames.next(performance.now() + 600);
    expect(store.get().interior).toBe('inner-core');
    expect(shells()).toBe(6);
    button('.inside-heading button:last-child');
    frames.next(performance.now() + 600);
    expect(shells()).toBe(1);
    button('.inside-heading button:last-child');
    frames.next(performance.now() + 600);
    expect(shells()).toBe(6);
    button('.inside-exit');
  });

  it('still offers the depth list and sources when WebGL is unavailable', async () => {
    gpu.available = false;
    const { button } = mount();
    await vi.dynamicImportSettled();
    button('[data-shell="crust"]');
    expect(document.body.textContent).toContain('3D needs WebGL');
    expect(document.querySelector('.inside-heading button')).toBeNull();
    expect(document.querySelector('.inside-detail > p a')?.getAttribute('href')).toBe(
      'https://doi.org/10.3133/7000097',
    );
    button('.inside-exit');
  });
});
