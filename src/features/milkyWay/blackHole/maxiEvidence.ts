import { rocheLobe } from '../../../astro/blackHoleOrbits';
import { citedParagraph } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import type { Overflow } from '../overflow';
import type { HoleSpace } from './space';
import { fallTime } from './words';
import './maxiEvidence.css';

function page(paper: string, number: number, label: string) {
  return element(
    'a',
    {
      class: 'cite',
      href: `https://arxiv.org/pdf/${paper}#page=${String(number)}`,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    label + ' (PDF)',
  );
}

function outburst(days: number) {
  const cycle = 0.703;
  const excess = (100 * (cycle - days)) / days;
  return element(
    'section',
    {},
    element('h3', {}, 'What did observers see in 2018?'),
    citedParagraph(
      '[Thomas et al. (2022)](thomas2022Maxi) analysed visible light from the outburst ASASSN-18ey. On days 87–102, the brightness swung by at least 0.6 magnitudes every 0.703 days. That’s 25 minutes longer than the 0.68549-day orbit.',
    ),
    element(
      'p',
      { class: 'maxi-equation' },
      `(${String(cycle)} − ${String(days)}) / ${String(days)} ≈ ${excess.toFixed(1)}%`,
    ),
    element(
      'p',
      {},
      'Astronomers call this slower rhythm a superhump. From day 103 the cycle moved closer to the orbital period. ',
      page('2108.05447', 4, '§3.1, Fig. 2'),
      ' · ',
      page('2108.05447', 6, 'Light curves, Fig. 4'),
    ),
    element('h3', {}, 'Could the stream power that light?'),
    element(
      'p',
      {},
      'The team calculated how brightly the impact would shine for a given flow of gas onto the rim (Ṁ).',
    ),
    element(
      'p',
      { class: 'maxi-equation' },
      'L',
      element('sub', {}, 'spot'),
      ' ≈ 4 × 10³² erg/s × (Ṁ / 10¹⁷ g/s)',
    ),
    element(
      'p',
      {},
      'At 10¹⁷ grams per second, the impact would radiate about 4 × 10³² erg per second. ',
      page('2108.05447', 11, '§4.2.3, Eq. 6'),
    ),
    element(
      'p',
      {},
      'To explain the later pulses by impact alone would take at least ten times that flow. That much gas should have halted the decline in X-rays. They kept fading. The team proposed that a warped disc turned X-rays into visible light.',
    ),
  );
}

/** The trial changes only the prediction, leaving the catalogue masses in the scene. */
function spin({ ratio, uncertainty }: Overflow) {
  const k2 = 417.7;
  const trial = element('input', {
    type: 'range',
    min: '0.04',
    max: '0.11',
    step: '0.001',
    value: String(ratio),
    'aria-label': 'Trial mass ratio q',
  });
  const prediction = element('output');
  function calculate() {
    const q = Number(trial.value);
    const projected = k2 * (1 + q) * rocheLobe(q);
    prediction.textContent = `q = ${q.toFixed(3)}  →  ${projected.toFixed(0)} km/s`;
  }
  trial.oninput = calculate;
  calculate();
  return element(
    'section',
    {},
    element('h3', {}, 'How much lighter is the star?'),
    citedParagraph(
      '[Torres et al. (2020)](torres2020) measured the width of absorption lines in the star’s spectrum. The width revealed a projected spin speed of 84 ± 5 km/s. [Shifts in the lines](torres2019) gave the star’s orbital speed along our line of sight, with an amplitude K₂ of 417.7 ± 3.9 km/s.',
    ),
    element(
      'p',
      {},
      'If the star fills its Roche lobe and spins once per circular orbit, the two speeds tell us the star’s mass divided by the black hole’s mass, q.',
    ),
    element('p', { class: 'maxi-equation' }, 'Projected spin ≈ K₂ (1 + q) R₂ / a'),
    citedParagraph(
      'Here a is the distance between the two centres. [Eggleton’s formula](eggleton1983Roche) gives the star’s effective radius R₂ as a fraction of that distance.',
    ),
    element(
      'p',
      {},
      `The team found q = ${String(ratio)} ± ${String(uncertainty)}. `,
      page('2003.02360', 3, '§3.1, Fig. 1 and Table 2'),
    ),
    element(
      'div',
      { class: 'maxi-trial' },
      'Try a mass ratio to predict the spin',
      prediction,
      trial,
      'Observed · 84 ± 5 km/s',
    ),
  );
}

export function maxiEvidence(space: HoleSpace, model: HTMLDetailsElement): HTMLElement {
  const { stream, orbit } = space;
  if (!space.outburst || !stream || !orbit) return model;
  const q = stream.fraction / (1 - stream.fraction);
  const observations = element(
    'details',
    {},
    element('summary', {}, 'Observations & maths'),
    outburst(orbit.periodDays),
    spin(stream.evidence),
    element('h3', {}, 'What the animation shows'),
    element(
      'p',
      {},
      `The midpoints of the mass ranges give q ≈ ${q.toFixed(3)}. Gas escapes through the inner Lagrange point (L1) at the star’s stretched tip. We follow it to a flat disc extending to ${String(100 * stream.evidence.fills)}% of the black hole’s Roche lobe radius. In this model the trip takes about ${fallTime(space)}. The threads and impact glow are illustrations.`,
    ),
  );
  return element('div', { class: 'maxi-evidence' }, model, observations);
}
