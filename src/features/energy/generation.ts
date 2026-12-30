/** Annual generation. A chart has its own scale and ends where its evidence ends. */
import type { WorldElectricity } from '../../data/worldElectricity';
import { element } from '../../ui/dom';
import { productionChart } from './productionChart';

const number = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const amount = (value: number) => number.format(value) + ' TWh';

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
  const early = productionChart(file.reconstructed, amount, 'Generation year · reconstruction', go);
  const modern = productionChart(file.gross, amount, 'Generation year · gross generation', go);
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
