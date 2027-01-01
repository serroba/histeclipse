import { fmt } from '../../data/energyTables';
import type { Point, Metric } from '../../data/societyRates';

const left = 60;
const right = 23;
export function calendarYear(fraction: number, first: number, last: number): number {
  const at = (fraction * 336 - left) / (336 - left - right);
  return Math.round(first + Math.min(1, Math.max(0, at)) * (last - first));
}

export interface Track {
  name: string;
  points: Point[];
  origin: number;
}
export function plot(
  tracks: Track[],
  metric: Metric,
  first: number,
  last: number,
  focus: number,
  unit: string,
  compact = false,
): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const width = compact || window.innerWidth < 650 ? 336 : 760;
  const height = compact ? 122 : width === 336 ? 175 : 220;
  svg.setAttribute('viewBox', '0 0 ' + String(width) + ' ' + String(height + 34));
  svg.setAttribute('role', 'img');
  svg.setAttribute(
    'aria-label',
    tracks.map((t) => t.name).join(' and ') + ' · ' + unit + ' · Gaps are left open',
  );
  const add = (tag: string, attrs: Record<string, string | number>, text = '') => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    node.textContent = text;
    svg.append(node);
  };
  const values = tracks.flatMap((t) => t.points.map((row) => row[metric] ?? 0));
  const high = Math.max(...values) || 1;
  const base = 10 ** Math.floor(Math.log10(high / 4));
  const step = Math.ceil(high / 4 / base) * base;
  const x = (year: number) => left + ((width - left - right) * (year - first)) / (last - first);
  const y = (value: number) => height - ((height - 14) * value) / (4 * step);
  for (let i = 0; i <= 4; i++) {
    const cy = y(step * i);
    add('line', { class: 'grid', x1: left, x2: width - right, y1: cy, y2: cy });
    add('text', { x: 53, y: cy + 4, 'text-anchor': 'end' }, fmt(i * step, 3));
  }
  const ticks = width === 336 ? 3 : 5;
  const labels = new Set(
    Array.from({ length: ticks }, (_, i) => Math.round(first + (i * (last - first)) / (ticks - 1))),
  );
  for (const t of labels)
    add('text', { x: x(t), y: height + 22, 'text-anchor': 'middle' }, String(t));
  add('line', { class: 'cursor', x1: x(focus), x2: x(focus), y1: 7, y2: height });
  for (const [i, track] of tracks.entries()) {
    const cls = i === 0 ? 'left' : 'right';
    const { path, marks } = curve(track, metric, focus, x, y);
    if (path) add('path', { class: cls, d: path });
    for (const [cx, cy, r] of marks) add('circle', { class: cls, cx, cy, r });
  }
  return svg;
}

function connected(before: Point | undefined, after: Point | undefined, metric: Metric) {
  return (
    before !== undefined &&
    before.year + 1 === after?.year &&
    !after.breakBefore &&
    before[metric] !== null &&
    after[metric] !== null
  );
}

function curve(
  track: Track,
  metric: Metric,
  focus: number,
  x: (n: number) => number,
  y: (n: number) => number,
) {
  let path = '';
  const marks: [number, number, number][] = [];
  for (const [j, row] of track.points.entries()) {
    const value = row[metric];
    if (value === null) continue;
    const year = row.year - track.origin;
    const px = x(year),
      py = y(value);
    const join = connected(track.points[j - 1], row, metric);
    path += (join ? 'L' : 'M') + String(px) + ' ' + String(py);
    if (year === focus || (!join && !connected(row, track.points[j + 1], metric)))
      marks.push([px, py, year === focus ? 5 : 2.5]);
  }
  return { path, marks };
}
