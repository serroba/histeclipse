// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import { loadMekong, SIDE } from '../../data/mekong';
import { mekong } from './mekong';

// The loader separately verifies the 1800 × 1800 grid. Exercise every pixel class
// and the centre pin here without repainting millions of identical cells per selection.
vi.mock('../../data/mekong', () => ({ loadMekong: vi.fn(), SIDE: 16 }));

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.mocked(loadMekong).mockReset();
});

function setup(cm?: number) {
  const classes = new Uint8Array(SIDE * SIDE).fill(5);
  classes.set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const centre = 8 * SIDE + 8;
  classes[centre] = 10;
  vi.mocked(loadMekong).mockResolvedValue(classes);

  const data = new Uint8ClampedArray(classes.length * 4);
  const putImageData = vi.fn();
  const context = { createImageData: () => ({ data }), putImageData };
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
  getContext.mockReturnValue(context as unknown as CanvasRenderingContext2D);

  const pilot = mekong();
  document.body.append(pilot.root);
  pilot.update(cm, true);
  return { ...pilot, classes, centre, data, putImageData, getContext };
}

function controls() {
  const dialog = document.querySelector('dialog');
  const back = dialog?.querySelector('header button');
  const retry = dialog?.querySelector('.mekong-body button');
  const canvas = dialog?.querySelector('canvas');
  const [rise, zoom] = dialog?.querySelectorAll('select') ?? [];
  if (
    !dialog ||
    !(back instanceof HTMLButtonElement) ||
    !(retry instanceof HTMLButtonElement) ||
    !canvas ||
    !rise ||
    !zoom
  )
    throw new Error('Missing Mekong comparison');
  return { dialog, back, retry, canvas, rise, zoom };
}

function change(select: HTMLSelectElement, value: number) {
  select.value = String(value);
  select.dispatchEvent(new Event('change'));
}

it('only loads on demand, keeps controls local and restores focus on return', async () => {
  const { root, update, putImageData } = setup(50);
  expect(root.textContent).toBe('Mekong Delta · 30 m');
  expect(loadMekong).not.toHaveBeenCalled();
  expect(document.querySelector('dialog')).toBeNull();
  root.click();
  const { dialog, back, canvas, rise, zoom } = controls();
  expect(dialog.open).toBe(true);
  expect(document.activeElement).toBe(back);
  expect(rise.disabled).toBe(true);
  expect(dialog.textContent).toContain('Loading terrain');
  root.click();
  await Promise.resolve();
  expect(loadMekong).toHaveBeenCalledOnce();
  expect(rise.disabled).toBe(false);
  expect(rise.value).toBe('50');
  expect(canvas.getAttribute('aria-label')).toContain('no connection');
  expect(dialog.textContent).toContain('10 km');
  change(zoom, 2);
  expect(canvas.style.transform).toBe('scale(2)');
  expect(dialog.textContent).toContain('5 km');
  change(zoom, 4);
  expect(canvas.style.transform).toBe('scale(4)');
  expect(dialog.textContent).toContain('2 km');
  expect(putImageData).toHaveBeenCalledOnce();
  change(rise, 100);
  update(0, true);
  expect(rise.value).toBe('100');
  expect(canvas.getAttribute('aria-label')).toContain('connects to the sea');
  expect(loadMekong).toHaveBeenCalledOnce();
  back.click();
  expect(dialog.isConnected).toBe(false);
  expect(document.activeElement).toBe(root);
  expect(canvas.width).toBe(0);

  root.click();
  expect(controls().rise.value).toBe('0');
  controls().dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
  expect(document.querySelector('dialog')).toBeNull();
  expect(document.activeElement).toBe(root);
});

it('maps the first connected height without reclassifying water, baseline or uncertain cells', async () => {
  const { root, data, classes, centre } = setup(0);
  root.click();
  await Promise.resolve();
  const { rise, canvas } = controls();
  const water = [18, 57, 83, 255];
  const missing = [115, 121, 132, 255];
  const dry = [230, 216, 171, 255];
  const baseline = [247, 175, 114, 255];
  const connected = [66, 221, 208, 255];
  for (const [index, level] of [0, 20, 50, 100, 200, 500].entries()) {
    change(rise, level);
    const fixed = [water, water, water, missing, dry, baseline, missing];
    const newly = Array.from({ length: 5 }, (_, i) => (i < index ? connected : dry));
    expect([...data.slice(0, 12 * 4)]).toEqual([...fixed, ...newly].flat());
  }
  for (const [code, text] of [
    [1, 'water'],
    [4, 'uncertain'],
    [6, 'even at 0 cm'],
    [7, 'uncertain'],
  ] as const) {
    classes[centre] = code;
    change(rise, 0);
    expect(canvas.getAttribute('aria-label')).toContain(text);
  }
});

it('shows independent levels, the uncertainty and the two separate licences', async () => {
  const { root } = setup(49);
  root.click();
  await Promise.resolve();
  const { dialog, rise } = controls();
  expect(rise.value).toBe('200');
  expect(dialog.textContent).toContain('Hypothetical rise');
  expect(dialog.textContent).toContain('55 cm root mean square difference at 500 m');
  expect(dialog.textContent).toContain('54.6 km square in UTM zone 48N');
  expect(dialog.textContent).toContain('CC BY-NC-SA 4.0');
  expect(dialog.textContent).toContain('produced using Copernicus WorldDEM-30');
  expect(dialog.textContent).toContain('do not incur any liability');
  expect(dialog.querySelectorAll('a.cite')).toHaveLength(4);
});

it('keeps Coasts available through failed loads and retries only by request', async () => {
  const { root, getContext } = setup();
  vi.mocked(loadMekong)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce(new Uint8Array(1));
  getContext.mockReturnValueOnce(null);
  root.click();
  const { dialog, retry, rise, canvas } = controls();
  for (let i = 1; i <= 3; i++) {
    await Promise.resolve();
    expect(dialog.textContent).toContain('Terrain unavailable.');
    expect(retry.hidden).toBe(false);
    expect(rise.disabled).toBe(true);
    expect(canvas.parentElement?.hidden).toBe(true);
    expect(loadMekong).toHaveBeenCalledTimes(i);
    retry.click();
  }
  await Promise.resolve();
  expect(retry.hidden).toBe(true);
  expect(rise.disabled).toBe(false);
  expect(rise.value).toBe('200');
  expect(canvas.parentElement?.hidden).toBe(false);
});

it('leaves without painting or reopening if the response arrives after closing', async () => {
  const { root, update, putImageData } = setup(100);
  root.click();
  const { dialog } = controls();
  const outside = vi.fn();
  document.body.addEventListener('keydown', outside);
  dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  document.body.removeEventListener('keydown', outside);
  expect(outside).not.toHaveBeenCalled();
  update(undefined, false);
  await Promise.resolve();
  expect(putImageData).not.toHaveBeenCalled();
  expect(dialog.isConnected).toBe(false);
});
