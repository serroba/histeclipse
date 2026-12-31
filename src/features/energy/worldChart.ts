/** Annual fuel components only. Never bridge the gap to the separate 1800 estimate. */
import type { WorldEnergy } from '../../data/worldEnergy';
import { changeSince } from './changeSince';
import { WORLD_YEARS } from '../../data/worldYears';
import { isLeapYear } from '../../time/julianDay';
import { astronomicalYear } from '../../time/year';
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import { elementAt } from '../../util/arrays';

export const colours = {
  Coal: '#aca3d7',
  Oil: '#f6a46e',
  Gas: '#6ac8ed',
  Nuclear: '#f4cf64',
  Hydropower: '#4594b7',
  Wind: '#98eadc',
  Solar: '#ffdc9c',
  Biofuels: '#9dc679',
  'Other renewables': '#e98aa8',
};
const fuels = Object.keys(colours) as (keyof WorldEnergy['fuels'])[];
const format = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const ej = (twh: number) => format.format(twh * 0.0036);
const x = (i: number) => (8 + (i * 264) / (WORLD_YEARS.last - WORLD_YEARS.first)).toFixed(2);

function power(twh: number, year: number) {
  const days = isLeapYear(astronomicalYear(year), 'gregorian') ? 366 : 365;
  return twh / (days * 24);
}

function bands(file: WorldEnergy, totals: number[]) {
  const plot = svg('svg', {
    viewBox: '0 0 280 92',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const peak = Math.max(...totals);
  const positions = file.supply.map(() => 0);
  const coords = () => positions.map((v, i) => x(i) + ',' + (89 - (v * 84) / peak).toFixed(2));
  for (const name of fuels) {
    const lower = coords().reverse();
    file.fuels[name].forEach((value, i) => {
      positions[i] = elementAt(positions, i) + value;
    });
    plot.append(
      svg('path', { d: 'M' + [...coords(), ...lower].join('L') + 'Z', fill: colours[name] }),
    );
  }
  const cursor = svg('line', { y1: '0', y2: '92', stroke: 'white', 'stroke-width': '1.5' });
  plot.append(cursor);
  return { plot, cursor, peak };
}

function fuelTable(file: WorldEnergy) {
  const table = element(
    'table',
    {},
    element('caption', {}, 'Primary energy by source'),
    element(
      'thead',
      {},
      element('tr', {}, ...['Source', 'EJ', 'Mix'].map((h) => element('th', { scope: 'col' }, h))),
    ),
  );
  const body = element('tbody');
  table.append(body);
  const rows = fuels.map((name) => {
    const swatch = element('span', { class: 'world-swatch' });
    swatch.style.backgroundColor = colours[name];
    const amount = element('td');
    const share = element('td');
    body.append(element('tr', {}, element('th', { scope: 'row' }, swatch, name), amount, share));
    return (i: number, sum: number) => {
      const v = elementAt(file.fuels[name], i);
      amount.textContent = ej(v);
      share.textContent = v > 0 && v / sum < 0.001 ? '<0.1%' : ((v * 100) / sum).toFixed(1) + '%';
    };
  });
  return { table, rows };
}

export function worldChart(
  file: WorldEnergy,
  go: (year: number) => void,
): {
  root: HTMLElement;
  update(year: number, people: number[] | undefined): (string | HTMLElement)[];
} {
  const totals = file.supply.map((_, i) =>
    fuels.reduce((sum, name) => sum + elementAt(file.fuels[name], i), 0),
  );
  const { plot, cursor, peak } = bands(file, totals);
  const { table, rows } = fuelTable(file);
  const slider = element('input', {
    type: 'range',
    min: String(file.first),
    max: String(file.last),
    step: '1',
    'aria-label': 'Year on the world supply chart',
  });
  slider.oninput = () => {
    go(Number(slider.value));
  };
  const growth = element('div', { class: 'energy-caption' });
  const delta = element('p', { class: 'energy-caption' });
  const root = element(
    'div',
    { class: 'world-mix energy-detail' },
    growth,
    element('div', { class: 'energy-plot' }, plot, slider),
    element(
      'div',
      { class: 'energy-axis' },
      element('span', {}, String(file.first)),
      element('span', {}, 'Sources · 0–' + ej(peak) + ' EJ'),
      element('span', {}, String(file.last)),
    ),
    table,
    delta,
  );
  return {
    root,
    update(year: number, people: number[] | undefined) {
      const i = year - file.first;
      const total = elementAt(file.supply, i);
      const sum = elementAt(totals, i);
      slider.value = String(year);
      const tw = power(total, year);
      const rate = format.format(tw) + ' TW';
      growth.textContent = changeSince(
        tw,
        power(elementAt(file.supply, 0), file.first),
        file.first,
        year,
      );
      slider.setAttribute(
        'aria-valuetext',
        String(year) + ', ' + rate + ', ' + ej(total) + ' exajoules',
      );
      cursor.setAttribute('x1', x(i));
      cursor.setAttribute('x2', x(i));
      for (const row of rows) row(i, sum);
      const difference = sum - total;
      const direction = difference < 0 ? 'below' : 'above';
      delta.textContent =
        'Shares use the sum of all nine sources. Their sum is ' +
        format.format(Math.abs(difference)) +
        ' TWh ' +
        direction +
        ' the published total. The reason is unknown.';
      const amount = [element('span', {}, rate), ' · ', element('span', {}, ej(total) + ' EJ')];
      if (!people) return amount;
      const watts = (tw * 1e12) / elementAt(people, i);
      return [...amount, ' · ', element('span', {}, format.format(watts) + ' W/person')];
    },
  };
}
