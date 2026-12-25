/**
 * Where the curve round the Earth comes from (#2184), on a card: what it counts, the record's
 * sources and the paths', how the two meet, and links to each. World GDP's lists the papers behind
 * it too, as the Maddison Project asks of anyone who draws its figures.
 */

import { HALO_NAMES } from '../../data/haloCurves';
import { SOURCES, type SourceId } from '../../sources/registry';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import { errorMessage } from '../../util/errors';
import { standsWords, type GreatCurve, type GreatId } from './greatCurve';

const COUNTS: Readonly<Record<GreatId, string>> = {
  population: 'Everyone alive in the world, year by year.',
  urban: 'Everyone living in a town or a city, year by year.',
  gdp: 'All the goods and services the world makes in a year. The rise in prices and the differences in what a dollar buys from one country to another are taken out: these are international dollars at 2011 prices.',
  ch4: 'Methane in the air, in parts per billion. It was never near zero, so the band shows its rise since 1750.',
  n2o: 'Nitrous oxide in the air, in parts per billion. It was never near zero, so the band shows its rise since 1750.',
  acidification:
    'Hydrogen ions in the sea’s surface, which make water acid, against 1750. The more there are, the lower the sea’s pH.',
};

function isSource(id: string): id is SourceId {
  return id in SOURCES;
}

/** The sources' names, each a link: `[Name](id)`, as cited text has them. */
export function links(ids: readonly string[]): MarkerCardContent['links'] {
  return [...new Set(ids)].filter(isSource).map((id) => {
    const { name, url } = SOURCES[id];
    return { label: name, href: url };
  });
}

/** The papers behind the Maddison Project's figures, listed once unfolded. */
function gdpPapers(): HTMLElement {
  const list = element('div', { class: 'halo-papers' });
  const folded = element(
    'details',
    { class: 'halo-papers-fold' },
    element('summary', {}, 'The papers behind these figures'),
    list,
  );
  let asked = false;
  folded.addEventListener('toggle', () => {
    if (!folded.open || asked) return;
    asked = true;
    list.textContent = 'Loading…';
    import('./gdpPapers.json').then(
      ({ default: { from, papers } }) => {
        list.replaceChildren(
          element('p', {}, from),
          element(
            'ul',
            {},
            ...papers.map(({ paper, covers }) =>
              element('li', {}, paper, element('small', {}, covers)),
            ),
          ),
        );
      },
      (error: unknown) => {
        asked = false;
        list.textContent = `Could not load the papers: ${errorMessage(error)}`;
      },
    );
  });
  return folded;
}

/** The card of fossil CO₂: its record and paths, whose whys the Sources list has in full. */
export function fuelSources(): MarkerCardContent {
  return {
    title: `${HALO_NAMES.co2}: sources`,
    guide: [
      element('p', {}, 'The world’s CO₂ from coal, oil, gas, cement and flaring, year by year.'),
    ],
    facts: [
      ['The record', 'The Global Carbon Project’s, from 1750.'],
      ['The paths', 'Fossil and industrial CO₂ on the five scenarios, as RCMIP publishes them.'],
    ],
    links: links(['gcpFossilCo2', 'rcmip', 'gidden2019', 'riahi2017']),
  };
}

/** The card of one of the six. */
export function greatSources(id: GreatId, curve: GreatCurve): MarkerCardContent {
  const { measured, ahead } = curve;
  const last = measured.parts.at(-1);
  const projected =
    last?.how === 'projected'
      ? `Its last years, ${String(last.first)} to ${String(last.last)}, are its source’s projection, not a count.`
      : '';
  const record = [
    `From ${String(measured.first)} to ${String(measured.last)}.`,
    measured.note ?? '',
    projected,
  ];
  return {
    title: `${HALO_NAMES[id]}: sources`,
    guide: [citedParagraph(COUNTS[id]), ...(id === 'gdp' ? [gdpPapers()] : [])],
    facts: [
      ['The record', record.filter(Boolean).join(' ')],
      ['The paths', ahead.note],
      ['How they compare', standsWords(id, curve)],
    ],
    links: links([...measured.parts.flatMap((part) => part.sources), ...ahead.sources]),
    note: 'The paths are scenarios, not forecasts: which one the world follows depends on choices not yet made.',
  };
}
