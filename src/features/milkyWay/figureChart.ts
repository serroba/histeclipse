import type { DepthStar } from '../../data/figureDepths';
import { element } from '../../ui/dom';
import type { FigureInSpace } from './figureInSpace';
import { figureProjection, type Spot } from './figureProjection';
import type { Vector3 } from '../../astro/matrix';

export interface Landmark {
  star: DepthStar;
  name: string;
  visit: boolean;
  belt: boolean;
}

export function distance(star: DepthStar): string {
  const prefix =
    star.certainty === 'least' ? 'at least ' : star.certainty === 'rough' ? 'roughly ' : 'about ';
  return prefix + Number(star.lightYears.toPrecision(3)).toLocaleString('en') + ' light-years';
}

interface Box extends Spot {
  width: number;
  height: number;
}

function placeName(
  spot: Spot,
  width: number,
  height: number,
  label: HTMLSpanElement,
  size: { w: number; h: number },
  taken: Box[],
) {
  const { w, h } = size;
  for (const [left, top] of [
    [12, -h / 2],
    [-w - 12, -h / 2],
    [-w / 2, -h - 10],
    [-w / 2, 10],
  ] as const) {
    const x = spot.x + left;
    const y = spot.y + top;
    if (x < 2 || y < 1 || x + w > width - 2 || y + h > height - 1) continue;
    if (
      taken.some(
        (box) => x < box.x + box.width && x + w > box.x && y < box.y + box.height && y + h > box.y,
      )
    )
      continue;
    taken.push({ x: x - 4, y: y - 3, width: w + 8, height: h + 6 });
    label.style.transform = 'translate(' + String(left) + 'px,' + String(top) + 'px)';
    return true;
  }
  return false;
}

function marker(field: HTMLElement, item: Landmark, pick: (item: Landmark) => void) {
  const { star, name, belt } = item;
  const label = element('span', {}, name);
  const button = element(
    'button',
    {
      type: 'button',
      class: 'figure-dot',
      'aria-label': name + ', ' + distance(star),
    },
    label,
  );
  button.style.setProperty('--size', String(Math.max(4, 10 - star.vmag * 1.4)) + 'px');
  button.classList.toggle('is-belt', belt);
  button.addEventListener('click', () => {
    pick(item);
  });
  field.append(button);
  return { button, label, item, size: { w: 0, h: 0 } };
}

function spot(points: Map<number, Spot>, star: DepthStar): Spot {
  const position = points.get(star.hip);
  if (!position) throw new Error('Missing projected star');
  return position;
}

// Use the closest position for touches in the halo. The actual points
// and their labels remain buttons with keyboard activation.
function touch(field: HTMLElement, stars: Landmark[], pick: (item: Landmark) => void) {
  let spots = new Map<number, Spot>();
  field.addEventListener('click', (event) => {
    if (event.target !== field) return;
    const box = field.getBoundingClientRect();
    let nearest: Landmark | undefined;
    let radius = 24;
    for (const item of stars) {
      const point = spot(spots, item.star);
      const d = Math.hypot(event.clientX - box.left - point.x, event.clientY - box.top - point.y);
      if (d < radius) {
        radius = d;
        nearest = item;
      }
    }
    if (nearest) pick(nearest);
  });
  return (points: Map<number, Spot>) => {
    spots = points;
  };
}

/** Keep the real stars and their hit targets in one coordinate system. */
export function figureChart(
  field: HTMLElement,
  figure: FigureInSpace,
  zenith: Vector3,
  stars: Landmark[],
  pick: (item: Landmark) => void,
) {
  const project = figureProjection(figure, zenith);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  const belt = document.createElementNS(svg.namespaceURI, 'path');
  svg.append(path, belt);
  field.append(svg);
  const marks = stars.map((item) => marker(field, item, pick));
  const update = touch(field, stars, pick);
  const gold = new Set(stars.filter((s) => s.belt).map((s) => s.star.hip));
  return (angle: number, selected: Landmark | undefined): void => {
    const { clientWidth: width, clientHeight: height } = field;
    const points = project(angle, width, height);
    update(points);
    for (const { size, label } of marks) {
      size.w = label.offsetWidth;
      size.h = label.offsetHeight;
    }
    const taken = [...points.values()].map(({ x, y }) => ({
      x: x - 9,
      y: y - 9,
      width: 18,
      height: 18,
    }));
    let lines = '';
    let highlight = '';
    for (const [a, b] of figure.segments) {
      const from = spot(points, a);
      const to = spot(points, b);
      const line =
        'M' + String(from.x) + ' ' + String(from.y) + 'L' + String(to.x) + ' ' + String(to.y);
      if (gold.has(a.hip) && gold.has(b.hip)) highlight += line;
      else lines += line;
    }
    path.setAttribute('d', lines);
    belt.setAttribute('d', highlight);
    let left = 8;
    for (const { button, label, item, size } of marks) {
      const point = spot(points, item.star);
      button.style.transform = 'translate(' + String(point.x) + 'px,' + String(point.y) + 'px)';
      button.setAttribute('aria-pressed', String(selected === item));
      const named = item.visit || item.belt || item.star.vmag < 1;
      const show = named && left > 0 && placeName(point, width, height, label, size, taken);
      if (show) left--;
      label.classList.toggle('is-muted', !show);
    }
  };
}
