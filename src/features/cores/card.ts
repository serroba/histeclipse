/**
 * A sediment core's card (#1502): where and when it was cored, how deep its caesium-137 markers
 * lie, the fallout and local releases found in it, the lead-210 age models its study used, and
 * the study and the compilation, each by its DOI; and how it was dated (#1485). Pure.
 */

import {
  MARKER_NAMES,
  MARKER_YEARS,
  type Core,
  type CorePaper,
  type Cores,
  type Setting,
} from '../../data/cores';
import type { CoreProfile } from '../../data/coreProfiles';
import { SOURCES, type SourceId } from '../../sources/registry';
import type { Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';

const SETTING_WORDS: Readonly<Record<Setting, string>> = {
  lake: 'a lake or reservoir',
  coast: 'a coast, bay or estuary',
  sea: 'the sea floor',
  river: 'a river or its floodplain',
  marsh: 'a marsh, wetland or peat bog',
  lagoon: 'a lagoon',
};

/**
 * The lead-210 age models, as [Foucher et al.](foucher2021) 2021 name them (section 3.3); those it names as
 * another's variants, by that one's name. Any other is shown as its study abbreviates it.
 */
const MODEL_NAMES: Readonly<Record<string, string>> = {
  CRS: 'constant rate of supply',
  CRSMV: 'constant rate of supply',
  CIC: 'constant initial concentration',
  CA: 'constant initial concentration',
  CFCS: 'constant flux, constant sedimentation',
  CF: 'constant flux, constant sedimentation',
  CSM: 'constant flux, constant sedimentation',
  CFS: 'constant flux, constant sedimentation',
  RSSM: 'constant flux, constant sedimentation',
  PF: 'periodic flux',
  CICCS: 'constant initial concentration and constant sedimentation rate',
  CRA: 'constant rate of accumulation',
  CIA: 'constant initial activity',
};

const FOUCHER_PAPER = {
  label:
    'Foucher, Chaboche, Sabatier and Evrard 2021, Earth System Science Data 13 (doi:10.5194/essd-13-4951-2021)',
  href: 'https://doi.org/10.5194/essd-13-4951-2021',
};
const FOUCHER_DATA = {
  label: 'Their database on PANGAEA (doi:10.1594/PANGAEA.931493, CC BY 4.0)',
  href: 'https://doi.org/10.1594/PANGAEA.931493',
};

/** "12.5 cm", as a depth below the core's top. */
export function depthText(cm: number): string {
  return `${cm.toLocaleString('en', { maximumFractionDigits: 2 })} cm down`;
}

/** "CRS (constant rate of supply)", or the abbreviation alone where it is not named. */
export function modelText(model: string): string {
  const name = MODEL_NAMES[model];
  return name === undefined ? model : `${model} (${name})`;
}

/** The study, linked by its DOI where it has one. */
export function studyLink(paper: CorePaper): { readonly label: string; readonly href: string }[] {
  if (paper.doi === null) return [];
  const doi = paper.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, '');
  const journal = paper.journal === null ? '' : `, ${paper.journal}`;
  return [{ label: `${paper.authors}${journal} (doi:${doi})`, href: `https://doi.org/${doi}` }];
}

/** "A core of mud from a lake or reservoir, taken in 2012.": what it is, as far as it is given. */
function whatItIs({ setting, cored }: Core): string {
  const from = setting === null ? '' : ` from ${SETTING_WORDS[setting]}`;
  return `A core of mud${from}${cored === null ? '' : `, taken in ${String(cored)}`}.`;
}

export function coreCard(data: Cores, core: Core): MarkerCardContent {
  const paper = data.papers[core.paper];
  const markers = MARKER_YEARS.flatMap((year): [string, string][] => {
    const depth = core.peaks[year];
    return depth === undefined ? [] : [[`${year}: ${MARKER_NAMES[year]}`, depthText(depth)]];
  });
  const found = core.events.filter((event) => core.peaks[String(event) as '1963'] === undefined);
  return {
    title: core.name,
    facts: [
      ['What', whatItIs(core)],
      ...markers,
      ...(found.length === 0
        ? []
        : [
            [
              'Fallout also found',
              found
                .map((event) => `${String(event)} (${MARKER_NAMES[String(event) as '1963']})`)
                .join(', '),
            ] as [string, string],
          ]),
      ...(core.releases.length === 0
        ? []
        : [['Local releases found', core.releases.join(', ')] as [string, string]]),
      ...(core.models.length === 0
        ? []
        : [['Lead-210 age model', core.models.map(modelText).join('; ')] as [string, string]]),
      ...(core.rate === null
        ? []
        : [
            [
              'Mud laid down',
              `${core.rate.toLocaleString('en', { maximumFractionDigits: 3 })} cm a year on average, by lead-210`,
            ] as [string, string],
          ]),
      ...(core.cored === null ? [['Cored', 'Not given'] as [string, string]] : []),
      [
        'Place',
        core.estimated
          ? 'Estimated by the compilers from the study’s map or names'
          : 'As the study gives it',
      ],
      ['Study', paper === undefined ? 'Not given' : `${paper.authors} (${String(paper.year)})`],
    ],
    links: [...(paper === undefined ? [] : studyLink(paper)), FOUCHER_PAPER, FOUCHER_DATA],
    note: 'Its mud is dated two ways: lead-210 falls from the air and halves every 22.3 years, so its fall with depth dates the last 100 to 150 years; caesium-137 came only from bombs and reactors, so its peaks mark known years.',
  };
}

/** How a core was dated: lead-210 and caesium-137, as its study gives them. */
export function coreDating(data: Cores, core: Core): Dating {
  const paper = data.papers[core.paper];
  const markers = MARKER_YEARS.filter((year) => core.peaks[year] !== undefined).map(
    (year) => `${year} at ${depthText(core.peaks[year] ?? 0)}`,
  );
  const models = core.models.length === 0 ? [] : [`age model ${core.models.join(', ')}`];
  const said = [...markers, ...models].join('; ');
  return {
    each: [['pb210-cs137']],
    of: () => 'This core',
    ...(said === '' ? {} : { said: () => `${said} (from Foucher’s 2021 compilation)` }),
    ...(paper === undefined ? {} : { paper: studyLink(paper)[0] ?? FOUCHER_PAPER }),
  };
}

/** How a profile's excess lead-210 was had, in words. */
const EXCESS_WORDS: Readonly<Record<CoreProfile['excess'], string>> = {
  given: 'excess lead-210 as the table gives it',
  computed: 'excess lead-210 worked out here as its total lead-210 less radium-226',
  'as labelled':
    'lead-210 as the table gives it, labelled only “210Pb”: it falls below the radium-226 at depth, so it reads as the excess the study plots',
};

/**
 * A core's card with its measured profile (#1657): what was measured, where it was read, and how
 * its excess lead-210 was had; caesium-137 from 2011 said to be from Fukushima Daiichi.
 */
export function withProfile(
  card: MarkerCardContent,
  core: Core,
  profile: CoreProfile,
): MarkerCardContent {
  const source = Object.hasOwn(SOURCES, profile.source)
    ? SOURCES[profile.source as SourceId]
    : undefined;
  const errors = profile.rows.some((row) => row[2] !== null)
    ? ', with their errors'
    : ', the table giving no errors';
  const fukushima =
    core.peaks['2011'] === undefined
      ? ''
      : ' Its caesium-137 is mostly from the 2011 Fukushima Daiichi accident, not the bombs.';
  return {
    ...card,
    facts: [
      ...card.facts,
      [
        'Measured',
        `${String(profile.rows.length)} depths: ${EXCESS_WORDS[profile.excess]}, and caesium-137, in Bq/kg${errors} (${source?.name ?? profile.source}, ${profile.table})`,
      ],
    ],
    links: [
      ...(source === undefined
        ? []
        : [{ label: `${source.name}: the measured profile`, href: source.url }]),
      ...card.links,
    ],
    ...(fukushima === '' ? {} : { note: `${card.note ?? ''}${fukushima}` }),
  };
}
