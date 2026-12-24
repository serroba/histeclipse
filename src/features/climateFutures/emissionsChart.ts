/** The historical estimates run into five SSP paths. Moving the year only moves the marker. */
import { HISTORY_START, pathway, type Pathways, type ScenarioPoint } from '../../data/emissions';
import { SCENARIOS, type ScenarioId } from '../../data/warmingTypes';
import { svg } from '../../ui/storyTreeDrawing';

const SERIES = {
  co2Emissions: {
    title: 'Global CO₂ emissions',
    unit: 'Gt CO₂/yr',
    ticks: [0, 60, 120],
    scale: 0.4,
    css: 'emissions-chart',
  },
  co2: {
    title: 'Atmospheric CO₂',
    unit: 'ppm',
    ticks: [300, 750, 1200],
    scale: 48 / 900,
    css: 'concentration-chart',
  },
  forcing: {
    title: 'Effective radiative forcing',
    unit: 'W/m²',
    ticks: [0, 6, 12],
    scale: 4,
    css: 'forcing-chart',
  },
} as const;
type Variable = keyof typeof SERIES;

const x = (year: number): string =>
  (32 + (231 * (year - HISTORY_START)) / (2100 - HISTORY_START)).toFixed(2);
type Scale = (value: number) => string;

function axes(variable: Variable, y: Scale): SVGGElement {
  const { unit, ticks } = SERIES[variable];
  const group = svg('g', { 'font-size': '11', fill: 'var(--ink-muted)' });
  group.append(svg('text', { x: x(HISTORY_START), y: '15' }, unit));
  for (const tick of ticks) {
    group.append(
      svg('line', {
        x1: tick === ticks[2] ? '90' : x(HISTORY_START),
        x2: x(2100),
        y1: y(tick),
        y2: y(tick),
        stroke: 'var(--ink-muted)',
        'stroke-opacity': tick === 0 ? '0.85' : '0.28',
      }),
      svg('text', { x: '27', y: y(tick), dy: '4', 'text-anchor': 'end' }, String(tick)),
    );
  }
  for (const year of [HISTORY_START, 1850, 1950, 2050, 2100]) {
    group.append(svg('text', { x: x(year), y: '81', 'text-anchor': 'middle' }, String(year)));
  }
  return group;
}

function reading(variable: Variable, point: ScenarioPoint): string {
  switch (variable) {
    case 'co2Emissions':
      return `${point.annual.toFixed(1)} Gt CO₂/yr${point.estimated ? ' (interpolated)' : ''}`;
    case 'co2':
      return `${point.co2.toFixed(0)} ppm`;
    case 'forcing':
      return `${point.forcing.toFixed(2)} W/m², 5th to 95th percentiles ${point.low.toFixed(2)} to ${point.high.toFixed(2)} W/m²`;
  }
}

interface Chart {
  readonly root: SVGSVGElement;
  update(data: Pathways, id: ScenarioId, year: number, point: ScenarioPoint): void;
}

export function emissionsChart(variable: Variable): Chart {
  const { title, ticks, scale, css } = SERIES[variable];
  const y = (value: number) => (60 - (value - ticks[0]) * scale).toFixed(2);
  const coordinate = (year: number, value: number) => `${x(year)},${y(value)}`;
  const lines = svg('g', { fill: 'none', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const history = svg('polyline', { fill: 'none', stroke: 'var(--ink)', 'stroke-width': '2' });
  const band = svg('polygon', { fill: 'var(--accent)', 'fill-opacity': '0.21' });
  const paths = SCENARIOS.map((id) => ({ id, line: svg('polyline', { 'data-scenario': id }) }));
  const dot = svg('circle', {
    r: '3.5',
    fill: 'var(--accent)',
    stroke: 'var(--space)',
    'stroke-width': '1.5',
  });
  const root = svg(
    'svg',
    { class: css, viewBox: '0 0 280 84', width: '100%', height: '84', role: 'img' },
    axes(variable, y),
    history,
    ...(variable === 'forcing' ? [band] : []),
    lines,
    dot,
  );
  let drawn: Pathways | undefined;
  let selected: ScenarioId | undefined;
  return {
    root,
    update(data: Pathways, id: ScenarioId, year: number, point: ScenarioPoint) {
      if (data !== drawn || id !== selected) {
        const past = data.history[variable]
          .filter(([at]) => at >= HISTORY_START)
          .map(([at, value]) => coordinate(at, value));
        history.setAttribute('points', past.join(' '));
        for (const path of paths) {
          const active = path.id === id;
          if (data !== drawn) {
            const future = pathway(data, path.id)[variable].map(([at, value]) =>
              coordinate(at, value),
            );
            path.line.setAttribute('points', [...past.slice(-1), ...future].join(' '));
          }
          path.line.setAttribute('stroke', active ? 'var(--accent)' : '#819bc4');
          path.line.setAttribute('stroke-width', active ? '2.5' : '1.2');
          if (active) lines.append(path.line);
          else lines.prepend(path.line);
        }
        if (variable === 'forcing') {
          const range = pathway(data, id).forcing;
          const upper = range.map(([at, , , high]) => coordinate(at, high));
          const lower = range.map(([at, , low]) => coordinate(at, low)).reverse();
          band.setAttribute('points', [...upper, ...lower].join(' '));
        }
        drawn = data;
        selected = id;
      }
      dot.setAttribute('cx', x(year));
      dot.setAttribute('cy', y(variable === 'co2Emissions' ? point.annual : point[variable]));
      root.setAttribute(
        'aria-label',
        `${title} from ${String(HISTORY_START)} to 2014 and five scenarios through 2100. ${id} in ${String(year)}, ${reading(variable, point)}.`,
      );
    },
  };
}
