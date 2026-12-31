// @vitest-environment happy-dom
import { Quaternion, Vector3 } from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import depths from '../../../public/data/figure-depths.json';
import sky from '../../../public/data/sky.json';
import { depthTable, type FigureDepths } from '../../data/figureDepths';
import type { Sky } from '../../data/sky';
import type * as tiles from '../../data/skyTiles';
import { loadTileIndex, loadTile } from '../../data/skyTiles';
import { loadGalaxyContext } from '../../data/survey';
import { limb } from '../../globe/galaxyProjection';
import { modernFigure } from './figureInSpace';
import { figureProjection, galaxyToSky } from './figureProjection';
import { figureStops, spanText } from './figureScale';
import { universeView } from './figureSurvey';
import { figureUniverse, outerGuide } from './figureUniverse';

vi.mock('../../data/skyTiles', async (original) => ({
  ...(await original<typeof tiles>()),
  loadTileIndex: vi.fn(),
  loadTile: vi.fn(),
}));
vi.mock('../../data/survey', () => ({ loadGalaxyContext: vi.fn() }));
afterEach(() => {
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

const orion = modernFigure(sky as Sky, 'Ori', depthTable(depths as unknown as FigureDepths));
if (!orion) throw new Error('No Orion');
const frame = figureProjection(orion, [0, 0, 1]);

it('preserves the rotated frame through the Milky Way and fits the horizon on either phone axis', () => {
  const spin = new Quaternion().setFromAxisAngle(new Vector3(1, 2, 3).normalize(), 1.6);
  for (const [w, h] of [
    [288, 285],
    [380, 502],
    [732, 245],
  ] as const) {
    const start = frame(180, w, h, spin);
    const rotation = new Quaternion().setFromRotationMatrix(start.view);
    let last = start.across;
    for (const value of [
      180.001,
      ...figureStops.filter((s) => s.value > 180).map((s) => s.value),
    ]) {
      const f = frame(value, w, h, spin);
      expect(f.across).toBeGreaterThan(last);
      last = f.across;
      expect(rotation.angleTo(new Quaternion().setFromRotationMatrix(f.view))).toBeLessThan(1e-6);
      const view = universeView(f, w, h);
      const centre = view.project(new Vector3());
      if (!centre) throw new Error('Sun behind camera');
      expect(centre.x).toBeCloseTo(f.sun.x, 6);
      expect(centre.y).toBeCloseTo(f.sun.y, 6);
      const core = new Vector3()
        .setFromMatrixPosition(galaxyToSky)
        .multiplyScalar(1e-6)
        .applyMatrix4(view.matrix);
      expect(((1 + core.x) * w) / 2).toBeCloseTo(f.core.x, 6);
      expect(((1 - core.y) * h) / 2).toBeCloseTo(f.core.y, 6);
      if (value === 180.001)
        expect(Math.hypot(centre.x - start.sun.x, centre.y - start.sun.y)).toBeLessThan(0.1);
      if (value === 540)
        expect(2 * limb(view.horizonMly, view.eye.length(), centre.scale)).toBeLessThan(
          Math.min(w, h),
        );
      expect(view.project(view.eye.clone().multiplyScalar(2))).toBeNull();
    }
    expect(frame(180, w, h, spin)).toEqual(start);
  }
  expect(spanText(3e6)).toContain('3 million');
  expect(spanText(3e9)).toContain('3 billion');
  expect(outerGuide(290)).toContain('Milky Way');
  expect(outerGuide(540)).toContain('horizon');
});

function setup() {
  const field = document.createElement('div'),
    footer = document.createElement('footer');
  const dialog = document.createElement('div');
  dialog.innerHTML = '<h2><span>Orion</span><small>23 Hipparcos stars</small></h2>';
  dialog.append(field, footer);
  Object.defineProperties(field, { clientWidth: { value: 380 }, clientHeight: { value: 502 } });
  const ctx = {
    fillText: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fillRect: vi.fn(),
    fill: vi.fn(),
    setLineDash: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    measureText: (s: string) => ({ width: s.length * 7 }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  const drawOver = vi.fn(),
    redraw = vi.fn(),
    home = vi.fn();
  const outer = figureUniverse(
    field,
    footer,
    { paint: vi.fn(), drawOver, dispose: vi.fn() },
    vi.fn(),
    redraw,
    home,
  );
  const draw = (value: number) => {
    outer.draw(frame(value, 380, 502));
  };
  return { draw, outer, dialog, field, footer, ctx, home, redraw, drawOver };
}
const sample = {
  schemaVersion: 1,
  sources: ['desiDR1', 'hecateV2'],
  total: 1,
  rows: [[0, 0, 0.2]],
  local: { total: 1, rows: [[0, 0, 10]] },
} satisfies Awaited<ReturnType<typeof loadGalaxyContext>>;

it('loads only overview tiles, retains them on reversal, and restores the constellation heading', async () => {
  vi.mocked(loadGalaxyContext).mockResolvedValue(sample);
  vi.mocked(loadTileIndex).mockResolvedValue({
    level: 0,
    kinds: ['BGS_BRIGHT', 'LRG', 'ELG_LOPnotqso', 'QSO'],
    totals: [1, 0, 0, 0],
    chunks: [[0, 1, 0, 0, 0, 'a'.repeat(64)]],
  });
  vi.mocked(loadTile).mockResolvedValue({
    positions: new Float32Array(3),
    distances: new Float32Array([1]),
    kinds: new Uint8Array(1),
  });
  const { draw, outer, dialog, footer, field, ctx, home, drawOver } = setup();
  draw(180);
  draw(216);
  expect(loadGalaxyContext).not.toHaveBeenCalled();
  draw(290);
  expect(footer.textContent).toContain('Loading');
  await Promise.resolve();
  draw(290);
  expect(footer.textContent).toContain('HECATE');
  expect(loadTileIndex).not.toHaveBeenCalled();
  expect(ctx.fillText).toHaveBeenCalled();
  draw(368);
  draw(487);
  await Promise.resolve();
  draw(487);
  await Promise.resolve();
  draw(540);
  expect(drawOver).toHaveBeenCalled();
  expect(ctx.fillText).toHaveBeenCalledWith('Observable horizon', 0, expect.any(Number));
  expect(dialog.querySelector('h2 span')?.textContent).toBe('Observable universe');
  expect(footer.textContent).toContain('Partial sky coverage');
  footer.querySelector<HTMLButtonElement>('button:not([hidden])')?.click();
  expect(home).toHaveBeenCalledOnce();
  draw(90);
  expect(dialog.querySelector('h2 small')?.textContent).toBe('23 Hipparcos stars');
  expect(field.querySelector('canvas')?.hidden).toBe(true);
  draw(540);
  expect(loadGalaxyContext).toHaveBeenCalledOnce();
  expect(vi.mocked(loadTileIndex).mock.calls.map(([, level]) => level)).toEqual([0, 0]);
  expect(loadTile).toHaveBeenCalledTimes(2);
  outer.dispose();
});

it('allows retry without moving and ignores late completions on exit', async () => {
  vi.mocked(loadGalaxyContext)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue(sample);
  const { draw, outer, footer, redraw } = setup();
  draw(290);
  await Promise.resolve();
  draw(290);
  expect(footer.textContent).toContain('unavailable');
  const retry = footer.querySelector('button');
  expect(retry?.hidden).toBe(false);
  retry?.click();
  draw(290);
  expect(retry?.hidden).toBe(true);
  outer.dispose();
  await Promise.resolve();
  expect(loadGalaxyContext).toHaveBeenCalledTimes(2);
  expect(redraw).not.toHaveBeenCalled();
});
