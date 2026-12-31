import { rocheLobe } from '../../../astro/blackHoleOrbits';
import { citedParagraph } from '../../../ui/citedText';
import { element } from '../../../ui/dom';
import type { Overflow } from '../overflow';
import type { HoleSpace } from './space';
import { fallTime } from './words';
import { windSpeedKmS } from './wind';
import './binaryEvidence.css';

function link(href: string, label: string) {
  return element(
    'a',
    {
      class: 'cite binary-reference',
      href,
      target: '_blank',
      rel: 'noopener noreferrer',
    },
    label,
  );
}

function page(paper: string, number: number, label: string) {
  return link(`https://arxiv.org/pdf/${paper}#page=${String(number)}`, label + ' (PDF)');
}

/** A trial changes the prediction, leaving the animated system at its catalogue values. */
function trial(
  prompt: string,
  label: string,
  range: { min: number; max: number; step: number; value: number },
  predict: (value: number) => string,
  reference: string,
) {
  const input = element('input', {
    type: 'range',
    min: String(range.min),
    max: String(range.max),
    step: String(range.step),
    value: String(range.value),
    'aria-label': label,
  });
  const prediction = element('output');
  function calculate() {
    prediction.textContent = predict(Number(input.value));
  }
  input.oninput = calculate;
  calculate();
  return element('div', { class: 'binary-trial' }, prompt, prediction, input, reference);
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
      { class: 'binary-equation' },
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
      { class: 'binary-equation' },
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

function spin({ ratio, uncertainty }: Overflow) {
  const k2 = 417.7;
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
    element('p', { class: 'binary-equation' }, 'Projected spin ≈ K₂ (1 + q) R₂ / a'),
    citedParagraph(
      'Here a is the distance between the two centres. [Eggleton’s formula](eggleton1983Roche) gives the star’s effective radius R₂ as a fraction of that distance.',
    ),
    element(
      'p',
      {},
      `The team found q = ${String(ratio)} ± ${String(uncertainty)}. `,
      page('2003.02360', 3, '§3.1, Fig. 1 and Table 2'),
    ),
    trial(
      'Try a mass ratio to predict the spin',
      'Trial mass ratio q',
      { min: 0.04, max: 0.11, step: 0.001, value: ratio },
      (q) => `q = ${q.toFixed(3)}  →  ${(k2 * (1 + q) * rocheLobe(q)).toFixed(0)} km/s`,
      'Observed · 84 ± 5 km/s',
    ),
  );
}

function observations(...content: HTMLElement[]) {
  return element('details', {}, element('summary', {}, 'Observations & maths'), ...content);
}

function maxi(space: HoleSpace, stream: NonNullable<HoleSpace['stream']>, days: number) {
  const q = stream.fraction / (1 - stream.fraction);
  return observations(
    outburst(days),
    spin(stream.evidence),
    element('h3', {}, 'What the animation shows'),
    element(
      'p',
      {},
      `The midpoints of the mass ranges give q ≈ ${q.toFixed(3)}. Gas escapes through the inner Lagrange point (L1) at the star’s stretched tip. We follow it to a flat disc extending to ${String(100 * stream.evidence.fills)}% of the black hole’s Roche lobe radius. In this model the trip takes about ${fallTime(space)}. The threads and impact glow are illustrations.`,
    ),
  );
}

function cygnus(days: number) {
  return observations(
    element('h3', {}, 'Why do both jets bend?'),
    citedParagraph(
      '[Prabu et al. (2026)](prabu2026CygX1) tracked both jets in nine radio images across one orbit in 2016. As the blue star moved, the jets changed direction. Its wind pushes the plasma sideways.',
    ),
    element(
      'p',
      {},
      'Farther along the jets, the bend lagged behind the star by about a quarter of an orbit. ',
      link('https://arxiv.org/html/2512.09645v1#S0.F1', 'Radio images, Fig. 1'),
    ),
    element(
      'p',
      { class: 'binary-equation' },
      `${String(days)} days ÷ 4 ≈ ${(days / 4).toFixed(1)} days`,
    ),
    element('h3', {}, 'How fast does the wind blow?'),
    citedParagraph(
      '[Ramachandran et al. (2025)](ramachandran2025CygX1) used the blue edges of ultraviolet absorption lines to estimate how fast gas leaves the star. They found that the wind speed depends on the X-ray state.',
    ),
    element(
      'p',
      {},
      'The radio images caught the system in its hard X-ray state, when the wind can reach 1,400–1,800 km/s. The animation uses the estimate for the soft X-ray state, 1,200 ± 100 km/s. ',
      page('2504.05885', 9, 'Wind speeds, Table 7'),
    ),
    element(
      'p',
      {},
      'We start the wind at 20 km/s. The farther it gets from the star, the faster it blows. Here r measures distance from the centre in stellar radii.',
    ),
    element(
      'p',
      { class: 'binary-equation' },
      'v ≈ 20 + 1,180 (1 − 1/r)',
      element('sup', {}, '1.7'),
      ' km/s',
    ),
    trial(
      'Follow the wind away from the star',
      'Distance from the star’s centre in stellar radii',
      { min: 1, max: 5, step: 0.1, value: 2 },
      (r) => `r = ${r.toFixed(1)}  →  ${windSpeedKmS(r).toFixed(0)} km/s`,
      'The surface is at r = 1.',
    ),
    element('h3', {}, 'What the animation shows'),
    element(
      'p',
      {},
      'The slider isolates the outward wind. The animation also includes the black hole’s gravity and the pair’s orbital motion. We exaggerate the jets’ width and bend so you can see them.',
    ),
    citedParagraph(
      '“Focus the wind” shows a denser flow towards the black hole in amber. [Brigitte et al. (2025)](brigitte2025CygX1) saw signs of it in visible light. The [ultraviolet study](ramachandran2025CygX1) found no clear evidence for it.',
    ),
  );
}

function monoceros(space: HoleSpace, tilt: number) {
  return observations(
    element('h3', {}, 'How did observers find the hot spot?'),
    citedParagraph(
      '[González Hernández & Casares (2010)](gonzalez2010V616) combined 20 spectra of A0620−00, also called V616 Monocerotis. As the pair orbited, the hydrogen lines shifted in wavelength, revealing how fast the gas moved towards or away from us.',
    ),
    element(
      'p',
      {},
      'In their velocity map, a bright patch lies between the predicted speeds of the incoming stream and the rotating disc. That’s where we expect the two flows to meet. ',
      page('1004.0435', 4, 'Hydrogen maps, Fig. 3'),
    ),
    element('h3', {}, 'How heavy is the black hole?'),
    element(
      'p',
      {},
      'The star moves towards us and away again every 7 hours 45 minutes. Its orbital speed along our line of sight peaks at 437.1 ± 2.0 km/s. With the mass ratio, this gives a minimum black hole mass of 3.15 ± 0.10 Suns. ',
      page('1004.0435', 3, 'Mass estimate, §2'),
    ),
    element(
      'p',
      {},
      'We see the full speed when the orbit is edge-on (i = 90°). At a lower tilt, the same measured speed implies a heavier black hole.',
    ),
    element('p', { class: 'binary-equation' }, 'Mass in Suns ≈ 3.15 / sin³(i)'),
    trial(
      'Try a different orbital tilt',
      'Orbital tilt in degrees',
      { min: 40, max: 90, step: 0.1, value: tilt },
      (i) =>
        `i = ${i.toFixed(1)}°  →  ${(3.15 / Math.sin((i * Math.PI) / 180) ** 3).toFixed(2)} Suns`,
      'Edge-on gives the minimum mass.',
    ),
    citedParagraph(
      'The stretched star looks brighter when we see its broad side. [van Grunsven et al. (2017)](vanGrunsven2017) fitted the changing light in three bands. They favoured a tilt of 54.1 ± 1.1° and a black hole mass of 5.86 ± 0.24 Suns.',
    ),
    element(
      'p',
      {},
      'The slider uses the earlier spectroscopy. The later fit used a slightly different speed of 435.4 km/s. ',
      page('1708.08209', 4, 'Eq. 7'),
      ' · ',
      page('1708.08209', 5, 'Fits, Table 2'),
    ),
    element('h3', {}, 'What the animation shows'),
    element(
      'p',
      {},
      `The map records speeds. To place the glow on the disc, we follow gas from the stretched tip of the star until it reaches the model rim. In this model the trip takes about ${fallTime(space)}.`,
    ),
  );
}

export function binaryEvidence(space: HoleSpace): HTMLDetailsElement | null {
  const { hole, orbit, stream, wind, outburst } = space;
  if (!orbit) return null;
  if (wind) return cygnus(orbit.periodDays);
  if (outburst && stream) return maxi(space, stream, orbit.periodDays);
  if (hole.key === 'v616-mon' && stream && hole.orbit?.tilt !== undefined)
    return monoceros(space, hole.orbit.tilt);
  return null;
}
