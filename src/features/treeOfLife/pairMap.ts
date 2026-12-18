import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { createMomentMap } from './lineagesMap';
import { bindMap, worldControls } from './lineageWorldControls';
import { pairMoment, pairSites, type Pair } from './organismPair';
import type { Project } from './lineageWorld';

interface Pin {
  x: number;
  y: number;
  index: number;
  site: number;
}
function markers(ctx: CanvasRenderingContext2D, project: Project, pair: Pair, ma: number) {
  const pins: Pin[] = [];
  pairSites(pair, ma).forEach((sites, index) => {
    for (const [site, p] of sites.entries()) {
      const pixel = project(p);
      if (!pixel) continue;
      const [x, y] = pixel;
      pins.push({ x, y, index, site });
      ctx.beginPath();
      if (index === 0) ctx.arc(x, y, 6, 0, Math.PI * 2);
      else ctx.rect(x - 3.5, y - 3.5, 7, 7);
      ctx.fillStyle = index === 0 ? '#ffbe64' : '#61e4ec';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#061224';
      ctx.stroke();
    }
  });
  return pins;
}
export function pairMap(
  floor: (ma: number) => string,
  pair: Pair,
  ma: number,
  globe: boolean,
): {
  root: HTMLElement;
  globe: () => boolean;
  dispose: () => void;
  update: (pair: Pair, age: number, scrub: boolean) => void;
} {
  const canvas = element('canvas', { class: 'lineages-map', 'data-testid': 'pair-map' });
  const note = element('p', { class: 'lineages-map-caption' });
  const detail = element('div', { role: 'status' });
  const root = element(
    'div',
    { class: 'lineages-side' },
    element('div', { class: 'lineages-map-frame' }, canvas),
    note,
    detail,
  );
  let now = pairMoment(pair, ma);
  let pins: Pin[] = [];
  const controls = worldControls(
    canvas,
    (g) => {
      globe = g;
      controls.show(g, now);
    },
    draw,
    () => now,
  );
  const map = createMomentMap(canvas, floor, draw, controls.camera, (ctx, project) => {
    pins = markers(ctx, project, pair, now.at);
  });
  function draw() {
    if (root.isConnected) map.draw(now);
  }
  bindMap(
    canvas,
    (x, y) => pins.findLast((p) => Math.hypot(x - p.x, y - p.y) < 10),
    () => undefined,
    ({ index, site }) => {
      const point = elementAt(elementAt(pairSites(pair, now.at), index), site);
      detail.textContent =
        elementAt(pair, index).node.name +
        ' · ' +
        String(point.finds) +
        (point.finds === 1 ? ' find' : ' finds') +
        ' · reconstructed position ' +
        String(point.latitude) +
        '°, ' +
        String(point.longitude) +
        '°';
    },
  );
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  return {
    root,
    globe: () => globe,
    dispose: () => {
      observer.disconnect();
      map.reset();
    },
    update(next: Pair, age: number, scrub: boolean) {
      if (next !== pair) map.reset();
      pair = next;
      now = pairMoment(pair, age);
      detail.textContent = '';
      note.textContent = siteCounts(pair, age);
      // Keep the camera still during a drag, even as the nearest fossil changes.
      if (!scrub) controls.show(globe, now);
      map.load(age);
      draw();
    },
  };
}

function siteCounts(pair: Pair, age: number) {
  return pairSites(pair, age)
    .map((sites, i) => {
      const symbol = i === 0 ? '● ' : '■ ';
      const count = sites.length;
      const text =
        count === 0 ? 'no recorded sites' : String(count) + (count === 1 ? ' site' : ' sites');
      return symbol + elementAt(pair, i).node.name + ' · ' + text;
    })
    .join('  /  ');
}
