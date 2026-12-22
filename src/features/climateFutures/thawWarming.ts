import { element } from '../../ui/dom';
import { report } from './oceanChanges';

// Table 2, dT (PF) only. Each entry is [median, lower, upper] in °C.
// Keep the published order even where the additional warming is smaller under RCP8.5.
const paths = ['RCP2.6', 'RCP4.5', 'RCP6.0', 'RCP8.5'];
const snapshots = [
  [
    2050,
    [
      [0.03, 0.01, 0.05],
      [0.03, 0.01, 0.05],
      [0.03, 0.01, 0.05],
      [0.03, 0.02, 0.05],
    ],
  ],
  [
    2100,
    [
      [0.06, 0.03, 0.1],
      [0.08, 0.05, 0.14],
      [0.08, 0.04, 0.13],
      [0.09, 0.05, 0.14],
    ],
  ],
  [
    2200,
    [
      [0.1, 0.06, 0.15],
      [0.16, 0.1, 0.25],
      [0.18, 0.11, 0.29],
      [0.14, 0.1, 0.21],
    ],
  ],
  [
    2300,
    [
      [0.11, 0.06, 0.18],
      [0.19, 0.13, 0.29],
      [0.24, 0.16, 0.39],
      [0.16, 0.11, 0.23],
    ],
  ],
] as const;

function warmingRow([mid, low, high]: readonly [number, number, number], index: number) {
  return element(
    'tr',
    {},
    element('th', { scope: 'row' }, paths[index] ?? ''),
    element('td', {}, element('b', {}, '+' + mid.toFixed(2))),
    element('td', {}, low.toFixed(2) + '–' + high.toFixed(2)),
  );
}

export function thawWarming(): HTMLElement {
  const caption = element('caption', { 'aria-live': 'polite' });
  const body = element('tbody');
  const buttons = snapshots.map((snapshot) => {
    const button = element(
      'button',
      { class: 'climate-pick', type: 'button' },
      String(snapshot[0]),
    );
    button.addEventListener('click', () => {
      select(snapshot);
    });
    return button;
  });
  function select(snapshot: (typeof snapshots)[number]) {
    const [year, values] = snapshot;
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(snapshots[i] === snapshot));
    });
    body.replaceChildren(...values.map(warmingRow));
    caption.textContent = 'Extra global warming in ' + String(year) + ' (°C)';
  }
  select(snapshots[1]);
  return element(
    'section',
    { class: 'thaw-warming', 'aria-label': 'Warming from newly thawed carbon' },
    element('h3', {}, 'How much warming could thaw add?'),
    element(
      'p',
      {},
      'Researchers ran one model with and without CO₂ and methane from newly thawed ground. Choose a study year. The timeline stays in place.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Permafrost study year' },
      ...buttons,
    ),
    element(
      'table',
      {},
      caption,
      element(
        'thead',
        {},
        element(
          'tr',
          {},
          ...['Path', 'Median', '68% range'].map((text) => element('th', { scope: 'col' }, text)),
        ),
      ),
      body,
    ),
    element(
      'p',
      {},
      'These are the differences between runs. At higher greenhouse gas concentrations, an extra tonne can trap less heat. Even with higher emissions, the extra warming from thaw can be smaller.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'The range reflects uncertainty in model parameters across 500 runs. These older RCP pathways differ from the selected SSPs. Do not add these values to the timeline. The study omits changes in vegetation.',
    ),
    element(
      'p',
      {},
      'Adapted from ',
      report(
        'https://doi.org/10.5194/bg-12-3469-2015',
        'Schneider von Deimling and colleagues (2015)',
      ),
      ' · Table 2 · ',
      report('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0'),
    ),
  );
}
