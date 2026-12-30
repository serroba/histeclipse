/** Two independent views of energy delivered to final users (#2572). */
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import type { BalanceFile } from './detail';

export interface Ribbon {
  label: string;
  tj: number;
  colour: string;
}

/** Widths use the same scale for every year of a country. The two sides stop at the common bar. */
export function sankey(
  left: readonly Ribbon[],
  right: readonly Ribbon[],
  total: number,
  peak: number,
  title: string,
): SVGSVGElement {
  // Reserve the 18-unit separation for each extra ribbon. Keep the plot width fixed.
  const pad = 9 * Math.max(0, left.length - 4, right.length - 4);
  const plot = svg('svg', {
    viewBox: `0 0 280 ${String(184 + 2 * pad)}`,
    width: '100%',
    'aria-hidden': 'true',
    fill: 'var(--ink)',
    'font-size': '12',
  });
  const heading = svg('text', { x: '140', y: '23', 'text-anchor': 'middle' });
  heading.textContent = title;
  plot.append(heading);
  if (peak <= 0 || total <= 0) return plot;
  const scale = 80 / peak;
  const start = 102 + pad - (total * scale) / 2;
  function side(rows: readonly Ribbon[], input: boolean) {
    const visible = rows.filter((row) => row.tj > 0);
    let top = start;
    for (const [index, row] of visible.entries()) {
      const height = row.tj * scale;
      const outer = top + (index - (visible.length - 1) / 2) * 18;
      const upper = ['M 74', outer, 'C 103', outer, 106, top, 136, top];
      const lower = [
        'v',
        height,
        'C 106',
        top + height,
        103,
        outer + height,
        74,
        outer + height,
        'Z',
      ];
      // Mirror the paths alone, so all labels stay upright.
      plot.append(
        svg('path', {
          d: [...upper, ...lower].join(' '),
          fill: row.colour,
          transform: input ? '' : 'translate(280 0) scale(-1 1)',
        }),
      );
      const label = svg('text', {
        x: input ? '69' : '211',
        y: String(outer + height / 2 + 4),
        'text-anchor': input ? 'end' : 'start',
      });
      label.textContent = row.label;
      plot.append(label);
      top += height;
    }
  }
  side(left, true);
  side(right, false);
  plot.append(
    svg('rect', { x: '136', y: String(start), width: '8', height: String(total * scale) }),
  );
  return plot;
}

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });
const fuels = [
  'gas',
  'oilProducts',
  'biofuelsWaste',
  'primaryCoalPeat',
  'coalPeatProducts',
  'primaryOil',
];

function breakdown(file: BalanceFile, year: number, total: number, carriers: boolean) {
  const rows = element('tbody');
  const links: Ribbon[] = [];
  const parts: number[] = [];
  function add(name: string, value: number | null) {
    rows.append(
      element(
        'tr',
        {},
        element('th', { scope: 'row' }, name),
        element('td', {}, value === null ? 'No figure' : format.format(value)),
      ),
    );
  }
  function flow(keys: string[], label: string, name: string, colour: string) {
    const series = keys.map((key) => file.series[key]);
    const values = series.map((s) => s?.tj[year - file.first]).filter((n) => typeof n === 'number');
    const tj = values.reduce((a, b) => a + b, 0);
    const partial = values.length > 0 && values.length < keys.length;
    const estimate = series.some((s) => s?.estimates.includes(year) === true);
    add(
      name + (partial ? ' (partial)' : '') + (estimate ? ' (est.)' : ''),
      values.length ? tj : null,
    );
    parts.push(...values);
    links.push({ label, tj, colour });
  }
  if (carriers) {
    flow(['electricity'], 'Electricity', 'Electricity', '#81d9ef');
    flow(['heat'], 'Heat', 'Supplied heat', '#f9ad6e');
    flow(fuels, 'Fuels', 'Direct fuels', '#beabfa');
  } else {
    flow(['industry'], 'Industry', 'Industry', '#66c9ac');
    flow(['transport'], 'Transport', 'Transport', '#ebb855');
    flow(['other'], 'Other', 'Other sectors', '#809ce0');
  }
  // Each published part and the total can differ by half the last reported digit (0.001 TJ).
  const gap = total - parts.reduce((a, b) => a + b, 0);
  const tolerance = (parts.length + 1) * 0.0005 + Number.EPSILON * Math.abs(total) * 10;
  if (Math.abs(gap) > tolerance) {
    add('Difference', gap);
    links.push({ label: 'Gap', tj: gap, colour: '#828da3' });
  }
  const conflict = parts.some((v) => v < 0) || gap < -tolerance;
  return { rows, links: conflict ? [] : links, conflict, gap: !conflict && gap > tolerance };
}

export function flowView(file: BalanceFile, year: number, total: number): HTMLElement {
  const left = breakdown(file, year, total, true);
  const right = breakdown(file, year, total, false);
  const annual = file.series['final'];
  const peak = Math.max(total, ...(annual?.tj ?? []).map((n) => n ?? 0));
  const estimate = annual?.estimates.includes(year) === true ? ' (est.)' : '';
  const title = 'Final energy · ' + String(year) + ' · ' + format.format(total) + ' TJ' + estimate;
  const view = element(
    'div',
    {},
    element('div', { class: 'energy-summary' }, element('strong', {}, title)),
  );
  if (total > 0) view.append(sankey(left.links, right.links, total, peak, 'Final use'));
  view.append(
    element(
      'div',
      {},
      'One total, split by carrier on the left and by sector on the right. Widths keep the same scale across years in this country.',
    ),
  );
  if (left.gap || right.gap)
    view.append(
      element(
        'div',
        {},
        'A grey gap shows how much of the total the available figures leave unexplained.',
      ),
    );
  if (left.conflict || right.conflict)
    view.append(
      element(
        'div',
        {},
        'A negative value or a sum above the total hides that side’s ribbons. The difference is the total minus the available figures.',
      ),
    );
  view.append(
    element('table', { tabindex: '0' }, element('caption', {}, 'Carriers · TJ'), left.rows),
    element('table', { tabindex: '0' }, element('caption', {}, 'Sectors · TJ'), right.rows),
    element(
      'div',
      {},
      'Other sectors include households. The figures cannot trace a fuel to a particular user or fully account for production, trade and conversion.',
    ),
    ...citedText('[UNdata energy statistics and balances](unEnergyBalances)'),
  );
  return view;
}
