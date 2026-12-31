import { elementAt } from '../src/util/arrays';
import { fmt } from './helpers';
import type { Point, Metric } from '../src/data/societyRates';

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
): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const width = window.innerWidth < 650 ? 336 : 760;
  const height = width === 336 ? 175 : 220;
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
  const x = (year: number) => 60 + ((width - 83) * (year - first)) / (last - first);
  const y = (value: number) => height - ((height - 14) * value) / (4 * step);
  for (let i = 0; i <= 4; i++) {
    const cy = y(step * i);
    add('line', { class: 'grid', x1: 60, x2: width - 23, y1: cy, y2: cy });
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
    let path = '';
    const marks: [number, number, number][] = [];
    for (const [j, row] of track.points.entries()) {
      const value = row[metric];
      if (value === null) continue;
      const year = row.year - track.origin;
      const px = x(year),
        py = y(value);
      const prev = j > 0 ? elementAt(track.points, j - 1) : null;
      const next = track.points[j + 1];
      const join =
        prev !== null && prev[metric] !== null && !row.breakBefore && prev.year + 1 === row.year;
      path += (join ? 'L' : 'M') + String(px) + ' ' + String(py);
      if (year === focus || (!join && (!next || next.breakBefore || next[metric] === null)))
        marks.push([px, py, year === focus ? 5 : 2.5]);
    }
    if (path) add('path', { class: cls, d: path });
    for (const [cx, cy, r] of marks) add('circle', { class: cls, cx, cy, r });
  }
  return svg;
}
