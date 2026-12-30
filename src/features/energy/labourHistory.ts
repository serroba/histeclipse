import { LABOUR } from '../../data/energyDownloads';
import type { LabourRecord } from '../../data/labour';
import type { LabourHistory, HistoricalRow } from '../../data/labourHistory';
import { element } from '../../ui/dom';
import { elementAt } from '../../util/arrays';
import { productionChart } from './productionChart';

const percent = (value: number) => value.toFixed(1) + '%';
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
const series = {
  farm: {
    title: 'Farm work · 1925–2012',
    label: 'Machine share',
    start: 1968,
    format: percent,
    detail: (r: HistoricalRow) =>
      'People ' + percent(r.second) + ' · Draught animals ' + percent(r.third),
    scope:
      'World model of mechanical work in agriculture and forestry. Machines include engines and electric motors.',
    limit:
      'Machines first exceed half in 1968 in the tables and 1966 in the text. Animal totals disagree. Fuel use before 1971 is extrapolated. The 1986–2012 liquid-fuel totals match a series excluding Oceania. From 1970 the model appears to count all farm electricity as motor input. The chart shows the published model. Applying the study’s estimates of how much electricity ran motors lowers the 2012 machine share from 85.2% to about 79.7% in a separate test.',
    credit: 'Steenwyk and colleagues · Work shares',
  },
  sample: {
    title: 'Hours in 24 economies · 1950–2023',
    label: 'Annual hours per worker',
    start: 1950,
    format: (v: number) => number.format(v) + ' h',
    detail: (r: HistoricalRow) =>
      number.format(r.second) + ' billion hours · ' + number.format(r.third) + ' million workers',
    scope:
      'Annual hours across the same 24 economies, weighted by employment. The sample excludes China and India.',
    limit:
      'Only economies with data every year qualify. Borders and reporting methods can change. This sample cannot fill gaps in the ILO world series.',
    credit: 'Penn World Table 11.0 · Fixed sample',
  },
};

// Each comparison keeps its own clock, even in a gap in the world series.
export function labourHistory(file: LabourRecord, name: LabourHistory): HTMLDetailsElement {
  const s = series[name];
  const display = element('div');
  const panel = element(
    'details',
    { class: 'labour-history' },
    element('summary', {}, s.title),
    element('p', {}, s.scope),
    display,
    element('p', {}, s.limit),
    element(
      'a',
      { href: LABOUR.examples[name], target: '_blank', rel: 'noopener' },
      s.credit + ' (CSV)',
    ),
  );
  let requested = false;
  panel.ontoggle = () => {
    if (!panel.open || requested) return;
    requested = true;
    display.textContent = 'Loading comparison…';
    void file
      .history(name)
      .then(({ first, last, rows }) => {
        const yearLabel = element('strong');
        const reading = element('strong');
        const details = element('div');
        const chart = productionChart(
          { first, last, output: rows.map((row) => row.primary) },
          s.format,
          s.label + ' year',
          show,
        );
        function show(year: number) {
          yearLabel.textContent = String(year) + ' · ' + s.label;
          reading.textContent = chart.show(year);
          details.textContent = s.detail(elementAt(rows, year - first));
        }
        show(s.start);
        display.replaceChildren(
          element('div', { class: 'energy-reading' }, yearLabel, reading),
          details,
          chart.root,
        );
      })
      .catch(() => {
        requested = false;
        display.textContent = 'Comparison unavailable. Close and reopen to retry.';
      });
  };
  return panel;
}
