import { hottestDayMethod } from './heatOutlook';
import type { WarmingVariable } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import {
  atlanticReading,
  heatReading,
  mapReading,
  seaReading,
  type PlaceView,
  type Reading,
} from './readings';
import { seaLevelAt } from './seaLevel';
import './compare.css';
import { pathName } from './pathName';

function readings(view: PlaceView) {
  const { level, fields, point, scenario, year } = view;
  const sea = fields.sea && seaLevelAt(fields.sea, scenario, year, point);
  const missing = { value: '—', note: fields.seaFailed ? 'Unavailable' : 'Loading…' };
  const regional = sea?.regional;
  const local = regional
    ? { ...seaReading(regional), note: String(Math.round(regional.distanceKm)) + ' km away' }
    : {
        value: '—',
        note: sea?.reason
          ? {
              inland: 'No point nearby',
              year: '2050 or 2100',
              scenario: 'No map',
              clipped: 'Off scale',
              unavailable: 'Unavailable',
            }[sea.reason]
          : missing.note,
      };

  return {
    milestone: { value: level ? String(level) + '°C' : '—', note: level ? '' : 'Before 1.5°C' },
    temperature: mapReading(view, 'temperature'),
    precipitation: mapReading(view, 'precipitation'),
    heat: level === 3 ? { value: '—', note: 'No 3°C map' } : heatReading(view),
    global: sea ? seaReading(sea.global, sea.estimated) : missing,
    local,
    amoc: atlanticReading(view),
  };
}

function cell() {
  const value = element('strong');
  const note = element('small');
  const root = element('td', {}, value, note);
  return {
    root,
    update(reading: Reading) {
      value.textContent = reading.value;
      note.textContent = reading.note;
    },
  };
}

const names = {
  milestone: 'Global milestone',
  temperature: 'Warming',
  precipitation: 'Rainfall',
  heat: 'Hottest day',
  global: 'Global sea level',
  local: 'Nearby sea level',
  amoc: 'Atlantic AMOC',
} as const;

function row(key: keyof typeof names, select: (id: WarmingVariable) => void) {
  const a = cell();
  const b = cell();
  const name = names[key];
  const button = element('button', { type: 'button' }, name);
  const field = key === 'temperature' || key === 'precipitation';
  if (field)
    button.addEventListener('click', () => {
      select(key);
    });
  const label = element('th', { scope: 'row' }, field ? button : name);
  return {
    root: element('tr', {}, label, a.root, b.root),
    update(
      left: ReturnType<typeof readings>,
      right: ReturnType<typeof readings>,
      variable: WarmingVariable,
    ) {
      button.setAttribute('aria-pressed', String(variable === key));
      a.update(left[key]);
      b.update(right[key]);
    },
  };
}

export function comparisonTable(
  select: (id: WarmingVariable) => void,
  jump: (year: number) => void,
  swap: () => void,
): {
  root: HTMLElement;
  update(first: PlaceView, second: PlaceView): void;
} {
  const method = hottestDayMethod();
  const left = element('th', { scope: 'col' });
  const right = element('th', { scope: 'col' });
  const flip = element('button', { type: 'button', 'aria-label': 'Swap scenarios' }, '⇄ Swap');
  flip.addEventListener('click', swap);
  const rows = (Object.keys(names) as (keyof typeof names)[]).map((key) => row(key, select));
  const table = element(
    'table',
    { 'aria-label': 'Scenario comparison' },
    element('thead', {}, element('tr', {}, element('th', { scope: 'col' }, flip), left, right)),
    element('tbody', {}, ...rows.map((r) => r.root)),
  );
  const years = [2050, 2100].map((year) => {
    const button = element('button', { type: 'button' }, String(year));
    button.addEventListener('click', () => {
      jump(year);
    });
    return button;
  });
  const root = element(
    'div',
    { class: 'plan-compare' },
    table,
    element('details', {}, element('summary', {}, 'How to read the hottest day'), method.root),
    element('div', { class: 'compare-years' }, 'Coastal snapshots', ...years),
    element(
      'p',
      { class: 'climate-fine' },
      'Local maps use the highest global milestone reached vs 1850–1900. Matching milestones share a map. Warming and rainfall use 1° cells.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Sea level vs 1995–2014. Global medians show likely ranges in cm. ≈ marks years between estimates. Nearby medians use covered ocean points within 125 km.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'AMOC change vs 1860–1879 is Atlantic-wide. Negative means weaker flow. One Sv is a million m³/s. Model spread (±1 standard deviation) cannot predict collapse odds.',
    ),
  );
  return {
    root,
    update(first, second) {
      method.update(first);
      left.replaceChildren(...pathName(first.scenario));
      right.replaceChildren(...pathName(second.scenario));
      const a = readings(first);
      const b = readings(second);
      for (const item of rows) item.update(a, b, first.variable);
      for (const year of years)
        year.setAttribute('aria-pressed', String(year.textContent === String(first.year)));
    },
  };
}
