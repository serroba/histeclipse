import type { Craft } from '../../data/spacecraft';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';

import { apolloComparison } from './apolloComparison';

type RecordCard = Pick<MarkerCardContent, 'title' | 'facts'> & {
  readonly photo?: string;
  readonly comparison?: 'eagle' | 'falcon';
};

const tracking: RecordCard = {
  title: 'Who tracked Eagle?',
  comparison: 'eagle',
  facts: [
    [
      '20 July 1969',
      'See [Jodrell Bank’s chart](jodrellEagle) (PDF, p. 29). Its 50-foot telescope tracked Eagle’s motion by the Doppler shift, which steadied at landing. Radio frequency cannot identify the crew. The Lovell Telescope tracked Luna 15.',
    ],
  ],
};

const terrain: RecordCard = {
  title: 'Can you match the skyline?',
  comparison: 'falcon',
  facts: [
    [
      '1971 and 2008',
      'Match the hills in [JAXA’s figure 5](kaguyaApollo15). At right is the crew’s photograph. At left is a reconstruction from Kaguya’s orbital images. Its 10-metre resolution shows the terrain but cannot resolve people.',
    ],
  ],
};

export function independentRecord(site: 'eagle' | 'falcon', back: RelatedStep): MarkerCardContent {
  const { title, facts } = site === 'eagle' ? tracking : terrain;
  return { title, facts, guide: [apolloComparison(site)], links: [], related: [back] };
}

const camera = [
  {
    title: 'Two landers, one crater',
    facts: [
      [
        '20 April 1967 UT',
        'Surveyor 3 landed inside a crater. On 19 November 1969, Pete Conrad and Alan Bean landed Intrepid about 180 metres away. Can you find both on the [Apollo 12 map](lrocApollo12)?',
      ],
    ],
  },
  {
    title: 'A visit to Surveyor 3',
    photo: 'surveyor',
    facts: [
      [
        '20 November 1969',
        'Look past Surveyor 3 in [Alan Bean’s photograph](apolloSurveyorPhoto). Intrepid stands in the distance. The astronauts removed the probe’s television camera and brought it back to Earth.',
      ],
    ],
  },
  {
    title: 'The camera on Earth',
    facts: [
      [
        'January 1970',
        'See [the returned camera](jplSurveyorCamera) as engineers examined it. After quarantine in Houston, the camera went to California for a closer look at how exposure on the Moon had affected it.',
      ],
    ],
  },
  {
    title: 'The same crater from orbit',
    facts: [
      [
        'Released 3 September 2009',
        'Find both landers in [the orbital photograph](lroSurveyor). The paths in the soil, the crew’s view and the camera on Earth all fit the account of astronauts walking to the probe.',
      ],
    ],
  },
] as const;

function orbit(number: string, place: string): RecordCard {
  return {
    title: `Apollo ${number} from orbit`,
    photo: `apollo-${number}`,
    facts: [
      [
        'What',
        `Look ${place} on [the orbital map of Apollo ${number}](lrocApollo${number}). Paths show disturbed soil. Bootprints are too small to see.`,
      ],
    ],
  };
}

// Only landing craft. A mission can have other parts that reached the surface.
const records = new Map<string, readonly [RecordCard, ...RecordCard[]]>([
  ['D00274', [orbit('11', 'in the Sea of Tranquillity'), tracking]],
  ['D00293', [orbit('12', 'near Surveyor 3'), ...camera]],
  ['D00348', [orbit('14', 'at Fra Mauro')]],
  ['D00385', [orbit('15', 'beside Hadley Rille'), terrain]],
  ['D00442', [orbit('16', 'in the Descartes Highlands')]],
  ['D00464', [orbit('17', 'in the Taurus–Littrow valley')]],
  ['D00150', camera],
]);

/** Read the historical records without changing the globe’s time or camera. */
export function apolloEvidence(
  craft: Pick<Craft, 'id' | 'name'>,
  show: (card: MarkerCardContent) => void,
  back: () => void,
  tools?: { extra: readonly RelatedStep[]; photo(site: string): void },
): RelatedStep[] {
  const pages = records.get(craft.id);
  if (!pages) return [];

  const step = (page: RecordCard, index: number, label: string): RelatedStep => {
    return {
      label,
      explain: '',
      run() {
        const previous = pages[index - 1];
        const next = pages[index + 1];
        const photo = page.photo;
        const inspect =
          photo !== undefined && tools
            ? [
                {
                  label: photo === 'surveyor' ? 'View surface photo' : 'View orbital photo',
                  explain: '',
                  run: () => {
                    tools.photo(photo);
                  },
                },
              ]
            : [];
        const actions = [
          ...inspect,
          ...(previous ? [step(previous, index - 1, 'Previous')] : []),
          ...(next ? [step(next, index + 1, next.title)] : []),
          ...(index === 0 && tools ? tools.extra : []),
        ];
        show({
          title: page.title,
          facts: page.facts,
          primaryWays: 3,
          ...(page.comparison && tools ? { guide: [apolloComparison(page.comparison)] } : {}),
          links: [],
          related: [
            { label: `Back to ${craft.name}`, explain: '', back: true, run: back },
            ...actions,
          ],
        });
      },
    };
  };
  return [step(pages[0], 0, 'See landing evidence')];
}
