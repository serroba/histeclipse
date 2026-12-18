// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import dinosaurs from '../../../public/data/time-tree/dinosaurs.json';
import { parseLineages } from '../../data/lineages';
import { arrange } from './lineagesTree';
import { createDepthView } from './depthView';
import { treeControls } from './lineagesControls';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('offers all four groups and keeps the projection switch separate', () => {
  const choose = vi.fn(),
    change = vi.fn();
  const controls = treeControls(choose, change);
  expect(controls.groupButtons.size).toBe(4);
  controls.groupButtons.get('ammonoids')?.click();
  expect(choose).toHaveBeenCalledWith('ammonoids');
  controls.toggle.click();
  expect(change).toHaveBeenCalledOnce();
});

it('projects finds, exposes dates without a pointer and distinguishes a gap from a find', () => {
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo = vi.fn();
      lineTo = vi.fn();
      arc = vi.fn();
      closePath = vi.fn();
    },
  );
  const data = arrange(parseLineages(dinosaurs));
  const picked = data.lineages.nodes.findIndex((n) => n.pbdb === 38613);
  const now = { data, picked, at: 70.5, site: undefined, pickedPath: null, living: [] };
  const select = vi.fn();
  const view = createDepthView(select);
  const { canvas, context } = mockCanvas(view.root);
  const touch = new Event('touchend', { cancelable: true });
  canvas.dispatchEvent(touch);
  expect(touch.defaultPrevented).toBe(true);
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
  expect(context.fillRect).not.toHaveBeenCalled();
  view.prepare(now);
  view.draw(now);
  expect(context.fillRect).toHaveBeenCalledWith(0, 0, 400, 350);
  expect(context.fillText).toHaveBeenCalledWith(
    'Tyrannosaurus',
    expect.any(Number),
    expect.any(Number),
  );
  expect(view.root.querySelector('[aria-pressed=true]')?.textContent).toBe('70 Ma');
  view.draw({ ...now, at: 75 });
  expect(view.root.querySelector('[aria-pressed=true]')).toBeNull();
  view.root.querySelector<HTMLButtonElement>('[data-bin="80"]')?.click();
  expect(select).toHaveBeenCalledWith(picked, 80);
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  expect(canvas.dataset['yaw']).toBe('-0.900');
  expect(view.prepare(now).root.name).toBe('Tyrannosauridae');
  const picker = view.root.querySelector('select');
  if (!picker) throw new Error('Missing picker');
  picker.value = '';
  picker.dispatchEvent(new Event('change'));
  picker.value = String(picked);
  picker.dispatchEvent(new Event('change'));
  expect(select).toHaveBeenCalledWith(picked);
  const relative = data.lineages.nodes.findIndex((n) => n.name === 'Albertosaurus');
  const other = { ...now, picked: relative };
  view.prepare(other);
  view.draw(other);
  expect(view.root.querySelector('.depth-selection strong')?.textContent).toBe('Albertosaurus');
  expect(view.root.querySelector('.depth-selection svg')).not.toBeNull();
  expect(view.root.querySelectorAll('.depth-records [aria-pressed]').length).toBeGreaterThan(0);
  view.prepare(now);
  view.draw({ ...now, at: 150 });
  expect(view.root.textContent).toContain('Outside');
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
  view.draw(now);
  const label = context.fillText.mock.calls.find((call) => call[0] === 'Tyrannosaurus');
  if (!label) throw new Error('Label missing');
  const point = { clientX: Number(label[1]) + 2, clientY: Number(label[2]) - 5, pointerId: 1 };
  canvas.setPointerCapture = vi.fn();
  for (const type of ['pointermove', 'pointermove', 'pointerdown', 'pointerup', 'pointerleave'])
    canvas.dispatchEvent(new PointerEvent(type, point));
  expect(select).toHaveBeenLastCalledWith(picked, undefined);
  canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1 }));
  canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1 }));
  canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -2000 }));
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
  const all = { ...now, picked: -1 };
  const whole = view.prepare(all);
  view.draw(all);
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
  view.draw(all);
  expect(context.fillText.mock.calls.map((call) => String(call[0]))).toEqual(
    expect.arrayContaining(['T', 'J', 'K']),
  );
  expect(view.root.textContent).toContain('Sample · 48');
  expect(picker.querySelectorAll('optgroup[label="Genera"] option')).toHaveLength(48);
  expect(picker.querySelectorAll('option')).toHaveLength(whole.branches.length + 1);
  expect(picker.querySelector('optgroup[label="Groups"]')?.textContent).toContain('Dinosauria');
});

it('keeps the selected genus in the wider 3D tree over a transparent sky without a fan', () => {
  const lineages = parseLineages(dinosaurs);
  const picked = lineages.nodes.findIndex((n) => n.pbdb === 38613);
  const now = { lineages, picked, at: 69.1, whole: true };
  const select = vi.fn();
  const view = createDepthView(select, { sky: true });
  const { canvas, context } = mockCanvas(view.root);
  expect(view.root.classList.contains('depth-sky')).toBe(true);
  expect(canvas.dataset['testid']).toBe('sky-depth-canvas');
  const crown = view.prepare(now);
  expect(crown.root.name).toBe('Dinosauria');
  expect(crown.tips).toHaveLength(48);
  expect(crown.tips.some((tip) => tip.node.index === picked)).toBe(true);
  view.draw(now);
  expect(context.clearRect).toHaveBeenCalledWith(0, 0, 400, 350);
  expect(context.fillRect).not.toHaveBeenCalledWith(0, 0, 400, 350);
  expect(canvas.dataset['ma']).toBe('69.1');
  expect(view.root.querySelector('select')?.value).toBe(String(picked));
  expect(view.root.querySelector('.depth-selection strong')?.textContent).toBe('Tyrannosaurus');
  view.root.querySelector<HTMLButtonElement>('[data-bin="80"]')?.click();
  expect(select).toHaveBeenCalledWith(picked, 80);
  const older = { ...now, at: 80 };
  expect(view.prepare(older)).toBe(crown);
  view.draw(older);
  expect(view.root.querySelector('[aria-pressed=true]')?.textContent).toBe('80 Ma');
  expect(view.prepare({ ...older, whole: false }).root.name).toBe('Tyrannosauridae');
});

it('accumulates touch motion into one paint and lets the clock use a pending camera change', () => {
  let frame: FrameRequestCallback = vi.fn();
  const request = vi.fn((cb: FrameRequestCallback) => {
    frame = cb;
    return 7;
  });
  const cancel = vi.fn();
  vi.stubGlobal('requestAnimationFrame', request);
  vi.stubGlobal('cancelAnimationFrame', cancel);
  const lineages = parseLineages(dinosaurs);
  const now = { lineages, picked: -1, at: 70, whole: true };
  const view = createDepthView(vi.fn(), { sky: true });
  const { canvas, context } = mockCanvas(view.root);
  canvas.setPointerCapture = vi.fn();
  view.prepare(now);
  view.draw(now);
  function touch(type: string, clientX: number) {
    canvas.dispatchEvent(new PointerEvent(type, { pointerType: 'touch', pointerId: 1, clientX }));
  }
  touch('pointerdown', 50);
  touch('pointermove', 60);
  touch('pointermove', 80);
  expect(request).toHaveBeenCalledOnce();
  expect(context.clearRect).toHaveBeenCalledOnce();
  frame(16);
  expect(canvas.dataset['yaw']).toBe('-0.430');
  expect(context.clearRect).toHaveBeenCalledTimes(2);
  touch('pointermove', 90);
  touch('pointerup', 90);
  view.draw({ ...now, at: 75 });
  expect(cancel).toHaveBeenCalledWith(7);
  expect(canvas.dataset['yaw']).toBe('-0.340');
  expect(canvas.dataset['ma']).toBe('75.0');
  expect(context.clearRect).toHaveBeenCalledTimes(3);
});

function mockCanvas(root: HTMLElement) {
  const canvas = root.querySelector('canvas');
  if (!canvas) throw new Error('Canvas missing');
  const context = {
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    ellipse: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    bezierCurveTo: vi.fn(),
    setLineDash: vi.fn(),
    strokeText: vi.fn(),
    fillText: vi.fn(),
    measureText: () => ({ width: 70 }),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
  };
  Object.defineProperties(canvas, {
    getContext: { value: () => context },
    clientWidth: { value: 400 },
    clientHeight: { value: 350 },
  });
  return { canvas, context };
}
