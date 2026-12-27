/** Keep the scale fixed across all pairs, including the highest 95th percentile (6.22°C). */
import type { WarmingPoint, WarmingSeries } from '../../data/warmingSeries';
import type { ClimateShown } from './shown';
import { svg } from '../../ui/storyTreeDrawing';
import { element } from '../../ui/dom';
import { pathName } from './pathName';

const x = (year: number) => (26 + (year - 2020) * 3).toFixed(1);
const y = (degrees: number) => (111 - degrees * 16).toFixed(2);

function axes() {
  const root = svg('g', { 'font-size': '10', fill: 'var(--ink-muted)' });
  for (const degrees of [0, 2, 4, 6]) {
    root.append(
      svg('line', {
        x1: x(2020),
        x2: x(2099),
        y1: y(degrees),
        y2: y(degrees),
        stroke: 'currentColor',
        'stroke-opacity': '0.22',
      }),
      svg('text', { x: '0', y: y(degrees), dy: '3' }, String(degrees) + '°C'),
    );
  }
  for (const year of [2020, 2040, 2060, 2080, 2099]) {
    root.append(svg('text', { x: x(year), y: '125', 'text-anchor': 'middle' }, String(year)));
  }
  return root;
}

function path(color: string, dashed: boolean) {
  const band = svg('polygon', { fill: color, 'fill-opacity': '0.16' });
  const line = svg('polyline', {
    fill: 'none',
    stroke: color,
    'stroke-width': '2',
    'stroke-dasharray': dashed ? '5 2' : 'none',
  });
  const dot = svg('circle', {
    r: '3.5',
    fill: color,
    stroke: 'var(--space)',
    'stroke-width': '1.5',
  });
  const root = svg('g', {}, band, line, dot);
  let last: readonly WarmingPoint[] | undefined;
  return {
    root,
    update(points: readonly WarmingPoint[] | undefined, year: number) {
      root.setAttribute('visibility', points ? 'visible' : 'hidden');
      if (!points) {
        dot.setAttribute('visibility', 'hidden');
        return;
      }
      if (last !== points) {
        const visible = points.filter(([stamp]) => stamp >= 2020);
        const pairs = (index: 1 | 2 | 3) => visible.map((row) => x(row[0]) + ',' + y(row[index]));
        line.setAttribute('points', pairs(1).join(' '));
        band.setAttribute('points', [...pairs(2), ...pairs(3).reverse()].join(' '));
        last = points;
      }
      const point = points[year - 2015];
      dot.setAttribute('visibility', point ? 'visible' : 'hidden');
      if (point) {
        dot.setAttribute('cx', x(year));
        dot.setAttribute('cy', y(point[1]));
      }
    },
  };
}

export function warmingChart(): {
  root: HTMLElement;
  update(data: WarmingSeries | null, selection: ClimateShown): void;
} {
  const a = path('var(--accent)', false);
  const b = path('#81dbec', true);
  const cursor = svg('line', {
    y1: '6',
    y2: '111',
    stroke: 'currentColor',
    'stroke-opacity': '0.65',
  });
  const plot = svg(
    'svg',
    { role: 'img', viewBox: '0 0 280 132', width: '100%', height: '132' },
    axes(),
    cursor,
    a.root,
    b.root,
  );
  const note = element('p', { class: 'climate-fine' });
  const root = element(
    'div',
    { class: 'warming-trend' },
    plot,
    note,
    element(
      'p',
      { class: 'climate-fine' },
      'Shading shows the 5th–95th percentiles. Each year marks a 20-year global average above 1850–1900. ',
      element(
        'a',
        {
          href: 'https://doi.org/10.5285/98af2184e13e4b91893ab72f301790db',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC Figure SPM.8a',
      ),
    ),
  );
  return {
    root,
    update(data: WarmingSeries | null, { scenario, compare, year }: ClimateShown) {
      root.hidden = !data;
      if (!data) return;
      // Each line by its path's name and code (#2418), in the key and in the picture's words.
      note.replaceChildren(...pathName(scenario), ' solid');
      if (compare) note.append(' · ', ...pathName(compare), ' dashed');
      plot.setAttribute('aria-label', 'Global warming from 2020 to 2099, ' + note.textContent);
      if (year === 2100)
        note.append('. Curves end in 2099. The summary shows the 2081–2100 average.');
      cursor.setAttribute('visibility', year === 2100 ? 'hidden' : 'visible');
      cursor.setAttribute('x1', x(year));
      cursor.setAttribute('x2', x(year));
      a.update(data.get(scenario), year);
      b.update(compare ? data.get(compare) : undefined, year);
    },
  };
}
