import { accountYears, industryYears, nationalYears } from '../../data/societyPlaces';
import { national, type Metric } from '../../data/societyRates';
import type { ViewState } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { element as el } from '../../ui/dom';
import { calendarYear, plot, type Track } from './societyPlot';
import { amount } from './estimatedRates';
import type { Records, Sources } from './societyData';
import { button, highlight, link } from './societyReadings';
import './pairChart.css';

type Visit = (year: number, range: YearsWindow) => void;

function chartData(state: ViewState, records: Records, sources: Sources) {
  const accounts = state.energyView === 'accounts';
  const modern = !!records.shapes;
  const range = accounts ? accountYears : modern ? nationalYears : industryYears;
  const file = sources.data.value();
  const tracks: Track[] = [];
  for (const code of records.selected) {
    const area = records.areas.find((a) => a.code === code);
    if (!area) continue;
    // The atlas can have proxy populations and supplementary areas. Keep the same
    // matched series as /compare/ even when the globe can offer a local estimate.
    const points = modern ? (file?.countries[code] ? national(file, code) : []) : area.series;
    tracks.push({ name: area.name, origin: 0, points });
  }
  const supply = sources.modern.value()?.supply;
  if (accounts && tracks.length === 1 && supply)
    tracks.push({ name: 'Sweden · Supply', origin: 0, points: supply });
  const note = accounts
    ? 'US primary consumption and Swedish supply differ. Compare changes within each line.'
    : modern
      ? 'UN final use. The chart omits globe supplements and proxy populations. Peak and formation views use separate dates.'
      : 'Reconstructed inputs. England and Wales ends in 1914. Sweden continues to 1969.';
  return { tracks, range, note };
}

function reading(track: Track, metric: Metric, year: number, slot: number) {
  const years = track.points.filter((p) => p[metric] !== null);
  const start = years[0],
    end = years.at(-1);
  const span = start && end ? String(start.year) + '–' + String(end.year) : 'No matched values';
  const value = amount(
    track.points.find((p) => p.year === year),
    metric,
  );
  const row = el(
    'div',
    { class: 'pair-series' },
    el('span', {}, track.name, el('small', {}, span)),
    el('strong', {}, value),
  );
  row.style.color = highlight[slot] ?? '';
  return { row, label: track.name + ' ' + value };
}

function navigation(target: HTMLElement, visit: Visit) {
  let range = nationalYears,
    year = 0;
  target.onkeydown = (event) => {
    const keys: Record<string, number> = {
      ArrowLeft: year - 1,
      ArrowRight: year + 1,
      ArrowDown: year - 1,
      ArrowUp: year + 1,
      Home: range.first,
      End: range.last,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    visit(Math.min(range.last, Math.max(range.first, next)), range);
  };
  target.onclick = (event) => {
    const { left, width } = target.getBoundingClientRect();
    visit(calendarYear((event.clientX - left) / width, range.first, range.last), range);
  };
  return (span: YearsWindow, selected: number) => {
    range = span;
    year = selected;
    target.setAttribute('aria-valuemin', String(span.first));
    target.setAttribute('aria-valuemax', String(span.last));
    target.setAttribute('aria-valuenow', String(year));
  };
}

export function pairChart(
  visit: Visit,
  sources: Sources,
): { root: HTMLDetailsElement; show(state: ViewState, records: Records): void } {
  const summary = el('summary', {}, 'Compare over time');
  const chart = el('div', {
    class: 'pair-plot',
    tabindex: '0',
    role: 'slider',
    'aria-label': 'Calendar year on Earth',
  });
  const sync = navigation(chart, visit);
  const title = el('strong');
  const values = el('div');
  const methods = el('div', { class: 'energy-source' });
  const close = button('Close chart', () => {
    root.open = false;
    summary.focus();
  });
  const root = el(
    'details',
    { class: 'pair-chart' },
    summary,
    title,
    chart,
    values,
    el(
      'small',
      {},
      'Tap the plot or use arrow keys. Lines break at gaps and changes of coverage. A dash means no matched value.',
    ),
    methods,
    close,
  );
  let draw: (() => void) | undefined;
  root.ontoggle = () => {
    if (root.open) draw?.();
  };
  return {
    root,
    show(state: ViewState, records: Records) {
      root.hidden = !records.selected.length;
      if (root.hidden) {
        root.open = false;
        return;
      }
      draw = () => {
        const { tracks, range, note } = chartData(state, records, sources);
        const metric = state.energyBy === 'person' ? 'person' : 'power';
        const unit = metric === 'person' ? 'W/person' : 'GW';
        const year = state.time.date.year;
        sync(range, year);
        title.textContent = 'Calendar year · ' + String(year) + ' · ' + unit;
        const rows = tracks.map((t, i) => reading(t, metric, year, i));
        chart.setAttribute(
          'aria-valuetext',
          [title.textContent, ...rows.map((r) => r.label)].join(', '),
        );
        chart.replaceChildren(plot(tracks, metric, range.first, range.last, year, unit, true));
        values.replaceChildren(...rows.map((r) => r.row));
        const href = records.shapes
          ? 'data/#energy-metabolism'
          : 'downloads/comparison/sources.txt';
        methods.replaceChildren(note + ' ', link(href, 'Sources and methods ↗'));
      };
      if (root.open) draw();
    },
  };
}
