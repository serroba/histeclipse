/** One country's annual final energy use, on the globe's clock (#2569). */
import { energyAt, type EnergyFile } from '../../data/energyMetabolism';
import type { EnergyMeasure } from '../../state/slices/energy';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import { changeSince } from './changeSince';
import { createDetail } from './detail';
import './history.css';

interface History {
  readonly element: HTMLElement;
  show(file: EnergyFile, code: string, year: number, measure: EnergyMeasure): void;
  hide(): void;
}

const format = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const watts = (value: number) => `${format.format(value)} W/person`;
const power = (value: number) => format.format(value) + ' GW';
const total = (value: number) => `${format.format(value)} TJ`;

function describeReading(row: NonNullable<ReturnType<typeof energyAt>>, measure: EnergyMeasure) {
  const rate = row.wattsPerPerson === null ? 'No calendar-year rate' : watts(row.wattsPerPerson);
  const amount = total(row.tj);
  const rateFirst = measure === 'person' && row.wattsPerPerson !== null;
  return {
    primary:
      measure === 'power'
        ? (row.approximate ? '≈ ' : '') + power(row.gigawatts)
        : rateFirst
          ? rate
          : amount,
    secondary:
      measure === 'power' && row.wattsPerPerson === null ? amount : rateFirst ? amount : rate,
    note: readingNote(row, measure),
  };
}

function readingNote(row: NonNullable<ReturnType<typeof energyAt>>, measure: EnergyMeasure) {
  return [
    measure === 'power' && row.approximate ? 'Mean year' : null,
    row.estimated === true ? 'UN estimate' : 'Reported',
    row.population === null
      ? (row.reason ?? row.note ?? 'No matching population')
      : `${row.population.toLocaleString('en')} people`,
    row.population !== null ? row.note : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

function drawTrend(file: EnergyFile, code: string, measure: EnergyMeasure) {
  const { first, last } = file;
  const readings = Array.from({ length: last - first + 1 }, (_, i) =>
    energyAt(file, first + i, code),
  );
  const perPerson =
    measure === 'person' && readings.some((row) => typeof row?.wattsPerPerson === 'number');
  const values = readings.map(
    (row) =>
      (measure === 'power' ? row?.gigawatts : perPerson ? row?.wattsPerPerson : row?.tj) ?? null,
  );
  const high = Math.max(...values.map((value) => value ?? 0));
  const label = measure === 'power' ? power : perPerson ? watts : total;
  const changes = new Map<number, string>();
  let start = 0;
  const x = (year: number) => (8 + (264 * (year - first)) / Math.max(1, last - first)).toFixed(2);
  const chart = svg('svg', {
    viewBox: '0 0 280 64',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const cursor = svg('line', { y1: '0', y2: '64', stroke: 'var(--accent)' });
  let line = '';
  const years: number[] = [];
  values.forEach((value, i) => {
    if (value === null) return;
    const year = first + i;
    years.push(year);
    const point = `${x(year)},${(59 - (54 * value) / (high || 1)).toFixed(2)}`;
    // A change of reporting area, e.g. Indonesia in 2002, also breaks the line.
    const joined =
      !(code === 'FRA' && year === 2011) &&
      typeof values[i - 1] === 'number' &&
      readings[i - 1]?.note === readings[i]?.note;
    if (!joined) start = i;
    const baseline = values[start];
    if (typeof baseline === 'number' && (measure === 'power' || perPerson)) {
      changes.set(year, changeSince(value, baseline, first + start, year));
    }
    line += `${joined ? 'L' : 'M'}${point}h0`;
  });
  chart.append(svg('path', { d: line, class: 'energy-line' }), cursor);
  return { chart, cursor, values, years, changes, label, high, x };
}

/** Build once per series. While time plays only the cursor and reading move. */
function trend(file: EnergyFile, code: string, measure: EnergyMeasure, go: (year: number) => void) {
  const { first, last } = file;
  const { chart, cursor, values, years, changes, label, high, x } = drawTrend(file, code, measure);
  const slider = element('input', {
    type: 'range',
    min: String(first),
    max: String(last),
    step: '1',
    'aria-label': 'Year on the energy chart',
  });
  slider.addEventListener('input', () => {
    go(Number(slider.value));
  });
  const change = element('div');
  const back = element('button', { type: 'button', hidden: '' });
  const root = element(
    'div',
    {},
    element('div', { class: 'energy-plot' }, chart, slider),
    element(
      'div',
      { class: 'energy-axis' },
      element('span', {}, String(first)),
      element('span', {}, `0–${label(high)}`),
      element('span', {}, String(last)),
    ),
    change,
    back,
  );
  return {
    root,
    update(year: number) {
      change.textContent = changes.get(year) ?? '';
      const value = values[year - first] ?? null;
      const onChart = year >= first && year <= last;
      slider.hidden = !onChart;
      cursor.setAttribute('visibility', onChart ? 'visible' : 'hidden');
      cursor.setAttribute('x1', x(year));
      cursor.setAttribute('x2', x(year));
      slider.value = String(year);
      slider.setAttribute(
        'aria-valuetext',
        `${String(year)}, ${value === null ? 'unavailable' : label(value)}`,
      );
      const target = years.findLast((y) => y < year) ?? years[0];
      // Outside the whole record the panel already offers the nearest endpoint.
      back.hidden = !onChart || value !== null || target === undefined;
      if (!back.hidden && target !== undefined) {
        back.textContent = `Return to ${String(target)}`;
        back.onclick = () => {
          go(target);
        };
      }
    },
  };
}

export function createHistory(
  go: (year: number) => void,
  loadDetail?: (area: string) => Promise<unknown>,
): History {
  const title = element('strong');
  const numbers = element('div', { class: 'energy-reading' });
  const note = element('div');
  const graph = element('div');
  const detail = loadDetail && createDetail(loadDetail);
  const root = element(
    'section',
    { class: 'energy-history', hidden: '' },
    title,
    numbers,
    note,
    graph,
    element(
      'div',
      {},
      ...citedText(
        '[UN final energy](unEnergyBalances) includes homes, businesses and transport. Power is the annual average. Rates per person use the [midyear population](worldBankWdi).',
      ),
    ),
  );
  if (detail) root.append(detail.element);
  let shown:
    | { file: EnergyFile; code: string; measure: EnergyMeasure; plot: ReturnType<typeof trend> }
    | undefined;
  return {
    element: root,
    hide() {
      root.hidden = true;
      detail?.hide();
    },
    show(file, code, year, measure) {
      const country = file.countries[code];
      if (!country) {
        this.hide();
        return;
      }
      root.hidden = false;
      if (shown?.file !== file || shown.code !== code || shown.measure !== measure) {
        shown = { file, code, measure, plot: trend(file, code, measure, go) };
        graph.replaceChildren(shown.plot.root);
      }
      shown.plot.update(year);
      title.textContent = `${country.name} · ${String(year)}`;
      const row = energyAt(file, year, code);
      if (row) {
        const reading = describeReading(row, measure);
        numbers.replaceChildren(
          element('strong', {}, reading.primary),
          element('span', {}, reading.secondary),
        );
        note.textContent = reading.note;
      } else {
        numbers.textContent = 'No final energy figure this year.';
        note.textContent = '';
      }
      detail?.show(country.area, year, row?.tj ?? null);
    },
  };
}
