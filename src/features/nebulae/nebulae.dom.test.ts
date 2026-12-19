// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type * as Three from 'three';
import { openNebulae } from './index';

const gpu = vi.hoisted(() => ({ draw: vi.fn(), dispose: vi.fn() }));
vi.mock('three', async (original) => ({
  ...(await original<typeof Three>()),
  WebGLRenderer: class {
    domElement = document.createElement('canvas');
    setPixelRatio = vi.fn();
    setSize = vi.fn();
    render(scene: Three.Scene, camera: Three.Camera) {
      camera.updateMatrixWorld();
      gpu.draw(scene, camera);
    }
    dispose = gpu.dispose;
    forceContextLoss = vi.fn();
  },
}));

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function click(label: string) {
  const button = [...document.querySelectorAll('button')].find((b) => b.textContent === label);
  if (!button) throw new Error(label);
  button.click();
}

it('keeps the chosen cloud when switching during load and frees each scene', async () => {
  openNebulae();
  const field = document.querySelector('.neb-field');
  if (!field) throw new Error('Missing cloud');
  Object.defineProperties(field, { clientWidth: { value: 400 }, clientHeight: { value: 300 } });
  click('Pillars of Creation');
  await vi.waitFor(() => {
    expect(gpu.draw).toHaveBeenCalled();
  });

  await vi.dynamicImportSettled();
  expect(document.querySelectorAll('canvas')).toHaveLength(1);
  expect(document.querySelector('h2')?.textContent).toBe('Pillars of Creation');
  click('+');
  click('−');
  click('Reset');
  click('Telescope image');
  expect(document.querySelector('img')?.hidden).toBe(false);
  click('Explore in 3D');
  expect(document.querySelector('img')?.hidden).toBe(true);
  click('Lagoon Nebula');
  await vi.waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  expect(gpu.dispose).toHaveBeenCalledOnce();
  document.querySelector('dialog')?.dispatchEvent(new KeyboardEvent('keydown'));
  click('← Back');
  await vi.waitFor(() => {
    expect(gpu.dispose).toHaveBeenCalledTimes(2);
  });
  expect(document.querySelector('dialog')).toBeNull();
});

it('keeps the release link when a picture cannot load', async () => {
  openNebulae();
  await vi.waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  document.querySelector('img')?.dispatchEvent(new Event('error'));
  expect(document.body.textContent).toContain('Telescope image unavailable');
  expect(document.querySelector('canvas')).not.toBeNull();
  expect(document.querySelector<HTMLAnchorElement>('details a')?.href).toContain(
    'science.nasa.gov/asset/roman/',
  );
  click('← Back');
});

it('selects a single landmark and restores the overview on a second click', async () => {
  openNebulae();
  await vi.waitFor(() => {
    expect(document.querySelectorAll('.neb-tag')).toHaveLength(3);
  });
  const selected = () => document.querySelector('.neb-tag[aria-pressed="true"]')?.textContent;
  const title = () => document.querySelector('.neb-panel strong')?.textContent;
  const overview = title();
  click('NGC 3324');
  expect(selected()).toBe('NGC 3324');
  expect(title()).toBe('NGC 3324');
  expect(document.querySelector('.neb-panel')?.textContent).toContain('young cluster');
  click('Gum 31 shell');
  expect(selected()).toBe('Gum 31 shell');
  expect(title()).toBe('Gum 31 shell');
  click('Gum 31 shell');
  expect(selected()).toBeUndefined();
  expect(title()).toBe(overview);
  click('← Back');
});

it('hides near-side markers in the cutaway and returns to the map with reduced motion', async () => {
  vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
  openNebulae(undefined, vi.fn());
  await vi.waitFor(() => {
    expect(document.querySelectorAll('.neb-tag')).toHaveLength(3);
  });
  click('Side');
  click('Cutaway');
  expect(
    [...document.querySelectorAll('.neb-tag[hidden]')].map((tag) => tag.textContent),
  ).toContain('Gum 31 shell');
  click('Cutaway');
  expect(document.querySelectorAll('.neb-tag[hidden]')).toHaveLength(0);
  click('← Back');
  await vi.waitFor(() => {
    expect(document.querySelector('dialog')).toBeNull();
  });
});

it('still opens the model if the telescope photo fails before the scene loads', async () => {
  openNebulae();
  document.querySelector('img')?.dispatchEvent(new Event('error'));
  expect(document.body.textContent).toContain('Image unavailable');
  await vi.waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  expect(document.body.textContent).toContain('Telescope image unavailable');
  expect(document.querySelector('header button:last-child')?.hasAttribute('disabled')).toBe(true);
  click('← Back');
});

it.each([true, false])('handles WebGL failure when the photo failed = %s', async (failed) => {
  const scene = await import('./scene');
  const create = vi.spyOn(scene, 'createModel').mockImplementationOnce(() => {
    throw new Error('WebGL unavailable');
  });
  openNebulae();
  if (failed) document.querySelector('img')?.dispatchEvent(new Event('error'));
  await vi.waitFor(() => {
    expect(create).toHaveBeenCalledOnce();
  });
  expect(document.querySelector('.neb-status')?.textContent).toContain(
    failed ? 'See the NASA release' : 'Showing telescope image',
  );
  expect(document.querySelector('img')?.hidden).toBe(false);
  click('← Back');
});

it('ignores a failed photo from the previous nebula', async () => {
  openNebulae();
  const previous = document.querySelector('img');
  click('Lagoon Nebula');
  await vi.waitFor(() => {
    expect(document.querySelector('canvas')).not.toBeNull();
  });
  previous?.dispatchEvent(new Event('error'));
  click('Telescope image');
  expect(document.querySelector('img')?.hidden).toBe(false);
  click('← Back');
});

it.each([
  ['HH 47', 'hh47', 'Jet knots', 'mp4'],
  ['SN 1987A', 'sn1987a', 'Hot spots', 'webm'],
] as const)(
  'opens %s from the film and keeps its landmark aligned in both views',
  async (name, id, tag, format) => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue(
      format === 'mp4' ? 'probably' : '',
    );
    const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause');
    openNebulae();
    await vi.waitFor(() => {
      expect(document.querySelector('canvas')).not.toBeNull();
    });
    click('Star birth & supernova');
    if (id === 'sn1987a') click('Supernova');
    const film = document.querySelector('video');
    expect(film?.src).toContain(id + '.' + format);
    film?.dispatchEvent(new Event('error'));
    expect(document.querySelector<HTMLParagraphElement>('.neb-films > p')?.hidden).toBe(false);
    click('Explore ' + name + ' in 3D');
    await vi.waitFor(() => {
      expect(document.querySelector('video')).toBeNull();
      expect(document.querySelector('.neb-tag')).not.toBeNull();
    });
    expect(pause).toHaveBeenCalled();
    expect(document.querySelector('h2')?.textContent).toBe(name);
    expect(document.querySelector('.neb-panel')?.textContent).not.toContain('2MASS');
    const field = document.querySelector('.neb-field');
    const photo = document.querySelector('img');
    if (!field || !photo) throw new Error('Missing telescope image');
    Object.defineProperties(field, { clientWidth: { value: 400 }, clientHeight: { value: 300 } });
    Object.defineProperties(photo, {
      naturalWidth: { value: 1000 },
      naturalHeight: { value: 800 },
    });
    photo.dispatchEvent(new Event('load'));
    click('Telescope image');
    expect(photo.style.transform).toContain('scale(1)');
    click(tag);
    expect(photo.style.transform).toContain('scale(3)');
    expect(document.querySelectorAll('.neb-tag:not([hidden])')).toHaveLength(1);
    click('Explore in 3D');
    expect(document.querySelector('.neb-panel strong')?.textContent).toBe(tag);
    click('Reset');
    click('Star birth & supernova');
    expect(document.querySelector('video')?.src).toContain(id + '.' + format);
    click('Close');
    click('← Back');
  },
);
