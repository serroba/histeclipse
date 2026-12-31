import type { Quaternion } from 'three';
import type { StarFile } from './starFile';
import { HOME } from './figureScale';
import type { FigureSource } from './figureSources';
import { figureBackdrop } from './figureBackdrop';
import type { Move } from './figureCamera';
import type { FigureFrame } from './figureProjection';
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
    [12, 4],
    [12, -h - 4],
    [-w - 12, 4],
    [-w - 12, -h - 4],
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
    if (event.target !== field || !spots.size) return;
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

function place(target: HTMLElement, point: Spot) {
  target.style.transform = 'translate(' + String(point.x) + 'px,' + String(point.y) + 'px)';
}

function hideCore(field: HTMLElement, frame: FigureFrame) {
  return (
    frame.step < 1.5 ||
    frame.core.x < 62 ||
    frame.core.x > field.clientWidth - 62 ||
    frame.core.y < 40 ||
    frame.core.y > field.clientHeight ||
    Math.hypot(frame.core.x - frame.sun.x, frame.core.y - frame.sun.y) < 55
  );
}

function anchors(field: HTMLElement, figure: FigureInSpace, focus: () => void) {
  const sun = element('div', { class: 'figure-sun' }, element('span', {}, 'Sun'));
  const core = element('div', { class: 'figure-core' }, 'Galactic centre');
  const label = element('span');
  const locator = element('button', { class: 'figure-locator', type: 'button' }, label);
  locator.addEventListener('click', focus);
  field.append(sun, core, locator);
  return (frame: FigureFrame, selected: Landmark | undefined) => {
    const grouped = frame.grouped;
    const distant = frame.step > HOME / 90;
    sun.hidden = frame.step < 0.31 || distant;
    place(sun, frame.sun);
    core.hidden = distant || hideCore(field, frame);
    place(core, frame.core);
    locator.hidden = !grouped;
    if (grouped) {
      const values = [...frame.stars.values()];
      const centre = { x: 0, y: 0 };
      for (const point of values) {
        centre.x += point.x / values.length;
        centre.y += point.y / values.length;
      }
      const aim = selected ? spot(frame.stars, selected.star) : centre;
      label.textContent = distant ? 'Milky Way' : (selected?.name ?? figure.name);
      locator.classList.toggle('is-home', distant);
      if (distant) locator.setAttribute('aria-label', 'Return to the Milky Way');
      else locator.removeAttribute('aria-label');
      const t = Math.max(0, Math.min(1, (frame.step - 2) * 2.25));
      place(locator, {
        x: aim.x + (frame.core.x - aim.x) * t,
        y: aim.y + (frame.core.y - aim.y) * t,
      });
    }
    return grouped;
  };
}

function names(
  marks: ReturnType<typeof marker>[],
  frame: FigureFrame,
  width: number,
  height: number,
  selected: Landmark | undefined,
) {
  const points = frame.stars;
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
  if (frame.step >= 0.31)
    taken.push({ x: frame.sun.x - 20, y: frame.sun.y - 9, width: 40, height: 42 });
  let left = 8;
  const ordered = selected
    ? [...marks].sort((a, b) => Number(b.item === selected) - Number(a.item === selected))
    : marks;
  for (const { button, label, item, size } of ordered) {
    const point = spot(points, item.star);
    place(button, point);
    button.setAttribute('aria-pressed', String(selected === item));
    const named = item === selected || item.visit || item.belt || item.star.vmag < 1;
    const show = named && left > 0 && placeName(point, width, height, label, size, taken);
    if (show) left--;
    label.classList.toggle('is-muted', !show);
  }
}

/** Keep the real stars and their hit targets in one coordinate system. */
interface Chart {
  backdrop: ReturnType<typeof figureBackdrop>;
  draw: (
    value: number,
    selected: Landmark | undefined,
    spin: Quaternion,
    move?: Move,
  ) => FigureFrame | undefined;
  dispose: () => void;
}

export function figureChart(
  field: HTMLElement,
  figure: FigureInSpace,
  zenith: Vector3,
  stars: Landmark[],
  pick: (item: Landmark) => void,
  load: StarFile['stars'],
  focus: () => void,
  source: FigureSource,
): Chart {
  const backdrop = figureBackdrop(field, load, source);
  const project = figureProjection(figure, zenith);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  const belt = document.createElementNS(svg.namespaceURI, 'path');
  const cluster = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  cluster.setAttribute('stroke', '#9ff');
  cluster.setAttribute('stroke-linecap', 'round');
  cluster.setAttribute('stroke-width', '3');
  svg.append(cluster, path, belt);
  field.append(svg);
  const marks = stars.map((item) => marker(field, item, pick));
  const update = touch(field, stars, pick);
  const gold = new Set(stars.filter((s) => s.belt).map((s) => s.star.hip));

  const locate = anchors(field, figure, focus);
  function draw(value: number, selected: Landmark | undefined, spin: Quaternion, move?: Move) {
    const { clientWidth: width, clientHeight: height } = field;
    if (!width || !height) return;
    const frame = project(
      value,
      width,
      height,
      spin,
      move ? { move, box: field.getBoundingClientRect() } : undefined,
    );
    backdrop?.paint(frame, width, height);
    const grouped = locate(frame, selected);
    const points = frame.stars;
    update(grouped ? new Map<number, Spot>() : points);
    for (const { button } of marks) button.hidden = grouped;
    cluster.setAttribute(
      'd',
      grouped
        ? [...points.values()].map((p) => 'M' + String(p.x) + ' ' + String(p.y) + 'h0.01').join('')
        : '',
    );
    if (grouped) {
      path.setAttribute('d', '');
      belt.setAttribute('d', '');
      return frame;
    }
    path.setAttribute('opacity', String(Math.max(0.16, 1 - frame.step)));
    names(marks, frame, width, height, selected);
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

    return frame;
  }
  return {
    backdrop,
    draw,
    dispose: () => {
      backdrop?.dispose();
    },
  };
}
