import { Matrix4, Vector3 } from 'three';
import { HORIZON } from '../../astro/expansion';
import { retryUniverse } from '../../data/scientificSources';
import { SOUTH } from '../../data/skyTiles';
import { loadGalaxyContext } from '../../data/survey';
import type { Fetch } from '../../util/fetchJson';
import type { LayerHost } from '../../globe/layerHost';
import type { Projection } from '../../globe/galaxyProjection';
import { localCloud } from './galaxyField';
import { galaxyPoints } from './galaxyPoints';
import { tileField, TILES_FROM_MLY } from './tileField';
import type { FigureFrame } from './figureProjection';

// Change units, keeping the constellation observer, including roll. At and
// beyond the Milky Way the projection is rectilinear and centred.
export function universeView(frame: FigureFrame, width: number, height: number): Projection {
  const view = frame.view.clone();
  const eye = new Vector3().setFromMatrixPosition(view.clone().invert()).multiplyScalar(1e-6);
  view.setPosition(new Vector3().setFromMatrixPosition(view).multiplyScalar(1e-6));
  const x = width / (2 * frame.scale),
    y = height / (2 * frame.scale);
  const matrix = new Matrix4().makePerspective(-x, x, y, -y, 1, 1e6).multiply(view);
  return {
    width,
    height,
    matrix,
    eye,
    stretch: 1,
    closer: 1,
    horizonMly: HORIZON * 1000,
    project(point) {
      const p = point.clone().applyMatrix4(view);
      if (p.z >= 0) return null;
      const scale = -frame.scale / p.z;
      return { x: frame.offset.x + p.x * scale, y: frame.offset.y - p.y * scale, scale };
    },
  };
}

interface Survey {
  readonly failed: boolean;
  paint(view: Projection): string;
  retry(): void;
  dispose(): void;
}

// Like the universe journey, use only the overview tiles. Keep them through
// reversals and never ask for finer cells while crossing scales.
export function figureSurvey(
  fetchJson: Fetch,
  drawOver: LayerHost['drawOver'],
  redraw: () => void,
): Survey {
  let frame = 0;
  let closed = false;
  function invalidate() {
    if (!closed && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        redraw();
      });
  }
  const points = galaxyPoints({ drawOver });
  const desi = tileField(fetchJson, points, invalidate);
  const south = tileField(fetchJson, points, invalidate, SOUTH, 1 / 8);
  let local: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
  async function load() {
    local = 'loading';
    try {
      const data = await loadGalaxyContext(fetchJson);
      if (closed) return;
      points.put('local', localCloud(data));
      local = 'ready';
    } catch {
      local = 'failed';
    }
    invalidate();
  }
  let failed = false;
  function paint(view: Projection) {
    failed = false;
    const range = view.eye.length();
    if (range < 1.6) return 'Nearby galaxies · Selected landmarks';
    if (local === 'idle') void load();
    const now = performance.now();
    const fading = desi.update(view, range, now, true);
    if (south.update(view, range, now, true) || fading) invalidate();
    // The whole sky converges into a few pixels at the horizon.
    const brightness = Math.min(1, 30000 / range);
    points.draw(view, range, brightness, (key) => {
      if (key === 'local') return Math.min(1, 1200 / range);
      return (key.startsWith(SOUTH.id + '/') ? south : desi).opacity(key, now);
    });
    const deep = range >= TILES_FROM_MLY;
    failed = local === 'failed' || (deep && (desi.failed || south.failed));
    if (failed) return 'Some galaxy data unavailable';
    if (local === 'loading' || (deep && (!desi.totals || !south.totals)))
      return 'Loading galaxy surveys…';
    if (!deep) return 'HECATE · Nearby galaxy sample';
    return range >= 1000
      ? 'DESI + 6dF · Partial sky coverage'
      : 'HECATE + DESI + 6dF · Partial sky';
  }
  return {
    paint,
    get failed() {
      return failed;
    },
    retry() {
      retryUniverse(fetchJson);
      if (local === 'failed') local = 'idle';
      desi.retry();
      south.retry();
      invalidate();
    },
    dispose() {
      closed = true;
      cancelAnimationFrame(frame);
      desi.dispose();
      south.dispose();
      points.dispose();
    },
  };
}
