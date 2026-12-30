/** Annual generation. A chart has its own scale and ends where its evidence ends. */
import type { WorldElectricity } from '../../data/worldElectricity';
import { element } from '../../ui/dom';
import { svg } from '../../ui/seaLevelChart';
import { elementAt } from '../../util/arrays';

const number = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const amount = (value: number) => number.format(value) + ' TWh';

function productionChart(
  record: WorldElectricity['gross'],
  label: string,
  go: (year: number) => void,
) {
  const { first, last, output } = record;
  const peak = Math.max(...output);
  const x = (i: number) => (8 + (264 * i) / (last - first)).toFixed(2);
  const y = (v: number) => (64 - (59 * v) / peak).toFixed(2);
  const plot = svg('svg', {
    viewBox: '0 0 280 66',
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  });
  const path = 'M' + output.map((v, i) => x(i) + ',' + y(v)).join('L');
  const cursor = svg('line', { y1: '0', y2: '66', stroke: 'white', 'stroke-width': '1.5' });
  plot.append(
    svg('path', { d: path + 'L272,64L8,64Z', fill: '#164460' }),
    svg('path', { d: path, class: 'energy-line' }),
    cursor,
  );
  const slider = element('input', {
    type: 'range',
    min: String(first),
    max: String(last),
    step: '1',
    'aria-label': 'Generation year · ' + label,
  });
  slider.oninput = () => {
    go(Number(slider.value));
  };
  const root = element(
    'div',
    {},
    element('div', { class: 'energy-plot' }, plot, slider),
    element(
      'div',
      { class: 'energy-axis' },
      element('span', {}, String(first)),
      element('span', {}, '0–' + amount(peak)),
      element('span', {}, String(last)),
    ),
  );
  return {
    root,
    show(year: number) {
      root.hidden = year < first || year > last;
      if (root.hidden) return null;
      const value = amount(elementAt(output, year - first));
      slider.value = String(year);
      slider.setAttribute('aria-valuetext', String(year) + ', ' + value);
      cursor.setAttribute('x1', x(year - first));
      cursor.setAttribute('x2', x(year - first));
      return value;
    },
  };
}

function sources() {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'What counts as generation?'),
    element(
      'p',
      {},
      'TWh means terawatt-hours. Generation measures electricity leaving generators. Some plants use part of it themselves. Do not add this output to the fuel used to produce it.',
    ),
    element(
      'p',
      {},
      '© 2023 The Authors. Adapted from ',
      element(
        'a',
        { href: 'https://doi.org/10.1016/j.energy.2023.126775', target: '_blank', rel: 'noopener' },
        'Pinto and colleagues, table B10',
      ),
      ' via Our World in Data, ',
      element(
        'a',
        { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener' },
        'CC BY 4.0',
      ),
      '. The study reconstructs world totals from national records. Some report net output after plant use. Early coverage is uneven, especially before 1920. The authors filled some gaps by interpolation.',
    ),
    element(
      'p',
      {},
      'We omit 1960–1984 because reuse rights for some inputs are unconfirmed. The Energy Institute Statistical Review of World Energy 2026 reports gross generation from 1985. Each period has its own scale.',
    ),
    element(
      'a',
      { href: './data/#world-electricity', target: '_blank', rel: 'noopener' },
      'Data, credits and terms',
    ),
  );
}

export function generation(
  file: WorldElectricity,
  go: (year: number) => void,
): { root: HTMLElement; show(year: number): string } {
  const early = productionChart(file.reconstructed, 'reconstruction', go);
  const modern = productionChart(file.gross, 'gross generation', go);
  const value = element('strong');
  const note = element('div', { class: 'energy-caption' });
  const links = element('div', {
    class: 'world-years',
    role: 'group',
    'aria-label': 'Generation records',
  });
  const buttons = [1900, 1959, 1985, 2025].map((year) => {
    const button = element('button', { type: 'button' }, String(year));
    button.onclick = () => {
      go(year);
    };
    links.append(button);
    return button;
  });
  const root = element(
    'div',
    { class: 'world-readings generation' },
    value,
    note,
    early.root,
    modern.root,
    links,
    sources(),
  );
  return {
    root,
    show(year) {
      const reconstructed = early.show(year);
      const gross = modern.show(year);
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(button.textContent === String(year)));
      });
      value.textContent = reconstructed ?? gross ?? 'No figure for ' + String(year);
      if (reconstructed !== null)
        note.textContent =
          'Reconstructed output at generators. Historical records mix gross and net figures.';
      else if (gross !== null)
        note.textContent =
          'Gross electricity generated, before power plants use their own electricity.';
      else
        note.textContent =
          year > 1959 && year < 1985
            ? 'We leave 1960–1984 blank while reuse rights remain unconfirmed. Choose 1959 or 1985.'
            : 'Explore reconstructed production in 1900–1959 or gross generation in 1985–2025.';
      return value.textContent;
    },
  };
}
