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
    render = gpu.draw;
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
