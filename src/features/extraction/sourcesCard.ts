/**
 * Where the curve round the Earth comes from (#2184), as it is told: what it counts, the record's
 * sources and the paths', how the two meet, and links to each. World GDP's lists the papers behind
 * it too, as the Maddison Project asks of anyone who draws its figures.
 */

import { HALO_NAMES } from '../../data/haloCurves';
import type { FuelSide } from '../../state/slices/extraction';
import { SOURCES, type SourceId } from '../../sources/registry';
import { citedParagraph } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import { errorMessage } from '../../util/errors';
import { forcingFacts, type ForcingParts } from './forcingCurve';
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

/** Said on the card of every curve with paths of its own. */
const PATHS_NOTE =
  'The paths are scenarios, not forecasts: which one the world follows depends on choices not yet made.';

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

/** Where the lights come from, and their limits, while they show more than the record (#2077). */
interface LightsFrom {
  readonly facts: NonNullable<MarkerCardContent['facts']>;
  readonly sources: readonly SourceId[];
}

const LIGHTS: Readonly<Record<FuelSide, LightsFrom>> = {
  burned: { facts: [], sources: [] },
  dug: {
    facts: [
      [
        'The lights',
        'The energy in the coal, oil and gas each country dug up, whoever burned it, in the colour of the fuel it dug most of: orange for coal, yellow for oil, pale blue for gas. To 1979 from tables The Shift Data Portal publishes, under CC BY-SA 3.0; from 1980 from the US Energy Information Administration. The two do not value a fuel’s energy alike, coal’s least of all, so a step between 1979 and 1980 is the change of source. The white points are coal mines that report what they dig, from 2000.',
      ],
      [
        'Their gaps',
        'A country with no figure for a year has no light that year. Before 1919 the older tables mix borders: Poland and Czechoslovakia are listed before they were states, and Bohemia’s coal is in both Austria’s figures and Czechoslovakia’s.',
      ],
    ],
    sources: [
      'etemadLuciani1991',
      'shiftDataPortal',
      'eiaInternational',
      'naturalEarth',
      'jasansky2023',
    ],
  },
  wells: {
    facts: [
      [
        'The lights',
        'Wells drilled for oil and gas, dry ones and those drilled to push water or gas down among them. Each light is a patch of ground about 25 km across, as wide as the cube root of its wells. They are counted by the decade drilling began, or else the decade the well was finished: in 1965, the lights are the wells from before 1960. From the OGIM database of the Environmental Defense Fund and MethaneSAT, under CC BY 4.0, gathered from lists that governments and companies had published by 2025.',
      ],
      [
        'Their dates',
        'A third of the 4.3 million wells have no known date: every one in Oklahoma, Michigan, British Columbia, Colombia, Venezuela and Saudi Arabia, among others. They show only from 2025, in blue, so the lights before then are the least there were. 223,393 permits with no sign that anyone drilled are left out.',
      ],
      [
        'Their gaps',
        'A dark place is not always one without wells. Russia, China, Iran, Iraq and the others named on the globe have no wells in the database, and countries like them dig nearly half of the world’s oil and gas. Some have only a few in it: Saudi Arabia 2,033, Nigeria 54.',
      ],
    ],
    sources: ['obrien2026Ogim', 'omara2023Ogim', 'eiaInternational', 'naturalEarth'],
  },
  fields: {
    facts: [
      [
        'The lights',
        'The oil and gas fields and coal mines there today, each from the year it first sold what it dug, as Global Energy Monitor lists them: orange for coal, yellow for oil, pale blue for gas. Each is as wide as the cube root of the energy in its latest yearly output, mostly from 2022 to 2025, whatever the year shown. Under CC BY 4.0.',
      ],
      [
        'Their gaps',
        'A past year had more than it shows: most fields and mines that have shut are not on the lists, but for coal mines closed mainly since 2015. 65% of the oil and gas fields, with 34% of their energy, have no known opening year, nearly all of those in the USA and Canada among them. They show only from 2025, in grey. Small fields and mines are left out. What Chinese mines give is mostly an estimate: what each could dig, times the share of it the whole industry used.',
      ],
    ],
    sources: ['gemOilGas2026', 'gemCoalMines2026', 'eiaInternational', 'naturalEarth'],
  },
  places: {
    facts: [
      [
        'The lights',
        'Gas often comes up with oil. Where there is no pipe to take it away, or for safety, it is burned off in a flame at the top of a tall pipe, called a flare. Each light is one flare, as wide as the square root of the gas it burned that year. Researchers at the Colorado School of Mines work the gas out from the heat satellites see on clear nights. Under CC BY-NC 4.0.',
      ],
      [
        'Their gaps',
        'The satellites’ record starts in March 2012. Flares at refineries and at plants that turn gas into liquid are not in it, and those that never burned a million cubic metres in a year are left out: under 1% of the gas. The list of flares grew for 2025: those added, 2% of that year’s gas, may have burned before without being counted.',
      ],
    ],
    sources: ['zhizhin2026Flares', 'naturalEarth'],
  },
};

/** The card of fossil CO₂: its record and paths, whose whys the Sources list has in full. */
export function fuelSources(side: FuelSide): MarkerCardContent {
  return {
    title: `${HALO_NAMES.co2}: sources`,
    guide: [
      element('p', {}, 'The world’s CO₂ from coal, oil, gas, cement and flaring, year by year.'),
    ],
    facts: [
      ['The record', 'The Global Carbon Project’s, from 1750.'],
      ['The paths', 'Fossil and industrial CO₂ on the five scenarios, as RCMIP publishes them.'],
      ...LIGHTS[side].facts,
    ],
    links: links(['gcpFossilCo2', 'rcmip', 'gidden2019', 'riahi2017', ...LIGHTS[side].sources]),
  };
}

/** The card of the gases and aerosols (#2062): what they do, how sure it is, what is left out. */
export function forcingSources(parts: ForcingParts, side: FuelSide): MarkerCardContent {
  const { assessed, paths } = parts.forcing;
  return {
    title: `${HALO_NAMES.forcing}: sources`,
    guide: [
      element(
        'p',
        {},
        'How much more heat the Earth keeps than in 1750, in watts for every square metre, and why. Greenhouse gases hold heat in. Aerosols are fine particles in the air, most of them from burning fuel: they send sunlight back and make clouds brighter, which cools. As the air is cleaned, that cooling fades.',
      ),
    ],
    facts: [
      [
        'The record',
        `From ${String(assessed.first)} to ${String(assessed.last)}, from the Indicators of Global Climate Change: worked out from the gases measured and the emissions known, not measured directly.`,
      ],
      [
        'The paths',
        'What the IPCC’s report of 2021 gives for each of the five scenarios, to 2100.',
      ],
      ['Other gases', 'Nitrous oxide, ozone, and gases made by industry such as CFCs.'],
      ...forcingFacts(parts),
      ...LIGHTS[side].facts,
    ],
    links: links([assessed.source, paths.source, ...LIGHTS[side].sources]),
    note: PATHS_NOTE,
  };
}

/** The card of one of the six. */
export function greatSources(id: GreatId, curve: GreatCurve, side: FuelSide): MarkerCardContent {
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
      ...LIGHTS[side].facts,
    ],
    links: links([
      ...measured.parts.flatMap((part) => part.sources),
      ...ahead.sources,
      ...LIGHTS[side].sources,
    ]),
    note: PATHS_NOTE,
  };
}
