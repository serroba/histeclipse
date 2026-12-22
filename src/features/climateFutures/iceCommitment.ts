import { element } from '../../ui/dom';
import { iceFeedbacks } from './iceFeedbacks';
import { report } from './oceanChanges';
import './iceCommitment.css';

// AR6 WGI Table 9.10 and §9.6.3.5. The last two rows of the table
// describe total global commitments. They are not SSP time series.
const levels = [
  ['1.5°C', [2, 3], [6, 7]],
  ['2°C', [2, 6], [8, 13]],
  ['3°C', [4, 10], [10, 24]],
  ['4°C', [12, 16], [19, 33]],
  ['5°C', [19, 22], [28, 37]],
] as const;

function row(label: string, [low, high]: readonly [number, number]) {
  const band = element('span');
  // Keep one 0–40 m scale across both horizons.
  band.style.left = String(low * 2.5) + '%';
  band.style.width = String((high - low) * 2.5) + '%';
  return element(
    'div',
    { class: 'ice-range' },
    label,
    element('span', { 'aria-hidden': 'true' }, band),
    element('strong', {}, String(low) + '–' + String(high) + ' m'),
  );
}

export function iceCommitment(): HTMLDetailsElement {
  const plot = element('div', { 'aria-live': 'polite' });
  const controls = ([1, 2] as const).map((i) => {
    const button = element(
      'button',
      { type: 'button', class: 'climate-pick' },
      i === 1 ? '2,000 years' : '10,000 years',
    );
    button.addEventListener('click', () => {
      select(i);
    });
    return button;
  });
  function select(i: 1 | 2) {
    controls.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index + 1 === i));
    });
    plot.replaceChildren(...levels.map((level) => row(level[0], level[i])));
  }
  select(1);
  return element(
    'details',
    { class: 'ice-commitment' },
    element('summary', {}, 'Ice sheets and long-term sea level'),
    element(
      'p',
      {},
      'Oceans expand and ice keeps flowing into the sea long after warming stops. Compare the total global rise over two time spans.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Time span for global sea level' },
      ...controls,
    ),
    element('div', { class: 'ice-axis' }, 'Peak warming · Global rise (0–40 m)'),
    plot,
    element(
      'p',
      { class: 'climate-fine' },
      'Warming vs 1850–1900. Sea level vs 1995–2014. Approximate ranges with limited evidence and medium agreement. Only one study covered 1.5°C. Each range stands alone. Adding it to the coastal projections would count some rise twice.',
    ),
    element(
      'p',
      {},
      'Sustained warming of 2–3°C could lead to almost complete, irreversible loss of Greenland and West Antarctic ice over several millennia (limited evidence). Higher warming increases the risk and speed of loss (high confidence).',
    ),
    report(
      'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/',
      'IPCC AR6 · Table 9.10 and §9.6.3.5',
    ),
    element('h3', {}, 'Ice sheets and Atlantic circulation'),
    iceFeedbacks(),
  );
}
