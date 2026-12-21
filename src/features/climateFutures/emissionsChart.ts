/** Five RCMIP pathways on one fixed scale, with the chosen path and slider year in front. */
import { emissionsAt, type Pathways } from '../../data/emissions';
import { SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import { svg } from '../../ui/storyTreeDrawing';

const FIRST = 2020;
const LAST = 2100;

/** Leave room for labels and for net removals below zero. The paths span −13.89 to 130.58. */
const x = (year: number): string => (28 + (235 * (year - FIRST)) / (LAST - FIRST)).toFixed(2);
const y = (annual: number): string => (60 - 0.4 * annual).toFixed(2);

function axes(): SVGGElement {
  const group = svg('g', { 'font-size': '11', fill: 'var(--ink-muted)' });
  group.append(svg('text', { x: x(FIRST), y: '15' }, 'Gt CO₂/yr'));
  for (const annual of [0, 60, 120]) {
    group.append(
      svg('line', {
        x1: annual === 120 ? '90' : x(FIRST),
        x2: x(LAST),
        y1: y(annual),
        y2: y(annual),
        stroke: 'var(--ink-muted)',
        'stroke-opacity': annual === 0 ? '0.85' : '0.28',
      }),
      svg('text', { x: '21', y: y(annual), dy: '4', 'text-anchor': 'end' }, String(annual)),
    );
  }
  for (const year of [FIRST, 2060, LAST]) {
    group.append(svg('text', { x: x(year), y: '81', 'text-anchor': 'middle' }, String(year)));
  }
  return group;
}

/** Connect the nine decadal inputs with the same straight segments used by emissionsAt. */
function points(data: Pathways, id: ScenarioId): string {
  const series: string[] = [];
  for (let year = FIRST; year <= LAST; year += 10) {
    series.push(`${x(year)},${y(emissionsAt(data, id, year).annual)}`);
  }
  return series.join(' ');
}

interface Chart {
  readonly root: SVGSVGElement;
  update(data: Pathways, id: ScenarioId, year: number): void;
}

export function emissionsChart(): Chart {
  const lines = svg('g', { fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const paths = SCENARIOS.map((id) => ({ id, line: svg('polyline', { 'data-scenario': id }) }));
  const dot = svg('circle', {
    r: '3.5',
    fill: 'var(--accent)',
    stroke: 'var(--space)',
    'stroke-width': '1.5',
  });
  const root = svg(
    'svg',
    { class: 'emissions-chart', viewBox: '0 0 280 84', width: '100%', height: '84', role: 'img' },
    axes(),
    lines,
    dot,
  );
  let drawn: Pathways | undefined;
  let selected: ScenarioId | undefined;
  return {
    root,
    update(data, id, year) {
      const { annual, estimated } = emissionsAt(data, id, year);
      if (data !== drawn || id !== selected) {
        for (const path of paths) {
          const active = path.id === id;
          if (data !== drawn) path.line.setAttribute('points', points(data, path.id));
          path.line.setAttribute('stroke', active ? 'var(--accent)' : '#819bc4');
          path.line.setAttribute('stroke-width', active ? '2.5' : '1.2');
          if (active) lines.append(path.line);
          else lines.prepend(path.line);
        }
        drawn = data;
        selected = id;
      }
      dot.setAttribute('cx', x(year));
      dot.setAttribute('cy', y(annual));
      root.setAttribute(
        'aria-label',
        `Global CO₂ emissions under five scenarios from 2020 to 2100. ${id} in ${String(year)}, ${annual.toFixed(1)} Gt CO₂/yr${estimated ? ' (interpolated)' : ''}.`,
      );
    },
  };
}
