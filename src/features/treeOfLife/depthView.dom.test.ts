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
  const canvas = view.root.querySelector('canvas');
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
  view.prepare(now);
  view.draw(now);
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
  const all = { ...now, picked: -1 };
  view.prepare(all);
  view.draw(all);
  expect(view.root.textContent).toContain('Sample · 48');
  expect(view.root.querySelectorAll('option')).toHaveLength(49);
});
