import { element } from '../../ui/dom';

/** Three denominator scenarios for the same rounded estimate. Never feed these into the map. */
export function population1800(ej: number): HTMLDetailsElement {
  const body = element('tbody');
  for (const millions of [813, 960.3, 1125]) {
    const watts = (ej * 1e12) / (365 * 86400 * millions);
    body.append(
      element(
        'tr',
        {},
        element('th', { scope: 'row' }, millions.toLocaleString('en') + ' million'),
        element('td', {}, String(Math.round(watts / 10) * 10) + ' W/person'),
      ),
    );
  }
  const link = (href: string, label: string) =>
    element('a', { href, target: '_blank', rel: 'noopener' }, label);
  return element(
    'details',
    { class: 'energy-source energy-detail' },
    element('summary', {}, 'How much per person in 1800?'),
    element(
      'p',
      {},
      'Hold world supply at about ' +
        String(ej) +
        ' EJ. More people sharing that total means a smaller average over the year.',
    ),
    element('table', {}, element('caption', {}, 'World population and average power'), body),
    element(
      'p',
      {},
      'The middle estimate comes from ',
      link('https://doi.org/10.24416/UU01-F45D44', 'HYDE 3.5'),
      '. It puts about 80 million people in towns and cities. The outer estimates come from the ',
      link(
        'https://www.census.gov/data/tables/time-series/demo/international-programs/historical-est-worldpop.html',
        'US Census Bureau',
      ),
      '.',
    ),
    element(
      'p',
      {},
      'These scenarios vary population alone. The energy estimate is uncertain too. All include traditional fuels and cannot be compared directly with the annual commercial series.',
    ),
  );
}
