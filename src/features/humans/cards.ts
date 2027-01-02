/**
 * What is told of the ice ages' people, by what was picked: a find, with the DNA read there and how
 * it was dated; its species (#1034); a route argued for (#177); an interbreeding, or what living
 * people carry of one (#1047); a place whose people's DNA has been read (#1059).
 */

import { destinationNear, fromAFind } from '../../explore/related';
import type { GeoPoint } from '../../core/geo';
import { episodeCard, traitCard, type HumanAdmixture } from '../../data/humanAdmixture';
import {
  claimCard,
  HUMAN_SPECIES,
  SPECIES_NAMES,
  type HumanClaims,
  type HumanSpecies,
} from '../../data/humanClaims';
import { genomeRows, type HumanGenomes } from '../../data/humanGenomes';
import { routeCard, type HumanRoutes } from '../../data/humanRoutes';
import { speciesCard, type HumanSpeciesData } from '../../data/humanSpecies';
import type { Pictures } from '../../data/pictures';
import type { MethodId } from '../../sources/datingMethods';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { datedFind } from './dating';
import type { IceAgeDna } from './iceAgeDna';
import type { Lazy } from './lazy';

/** A species' story is picked as `human:species-<id>`. */
export const SPECIES_PICK = 'species-';
/** Interbreeding's episodes and traits are picked as `human:mix-<id>` and `human:trait-<id>`. */
const MIX_PICK = 'mix-';
const TRAIT_PICK = 'trait-';
/** A route's story is picked as `human:route-<id>`. */
export const ROUTE_PICK = 'route-';
/** An ice-age DNA site's (#1059) is picked as `human:dna-<place>`. */
const DNA_PICK = 'dna-';

/** The layer's files, each loaded once when first asked for (#1047). */
export interface HumanFiles {
  readonly claims: Lazy<HumanClaims>;
  readonly routes: Lazy<HumanRoutes>;
  readonly admixture: Lazy<HumanAdmixture>;
  readonly pictures: Lazy<Pictures>;
  readonly genomes: Lazy<HumanGenomes>;
  readonly species: Lazy<HumanSpeciesData>;
  readonly dna: IceAgeDna;
}

/** Where a story leads. */
export interface Leads {
  /** To another of them. */
  readonly show: (id: string) => void;
  /** To a step within it (how it was dated), or the way back from one. */
  readonly step: (card: MarkerCardContent) => void;
  /** To only what one method dated. */
  readonly only: (method: MethodId) => void;
  /** To a model of people spreading, seen from above. */
  readonly spread: () => void;
}

type Context = FeatureContext<'anchors'>;
type CardOf = (id: string) => MarkerCardContent | null;

/** An interbreeding episode's, leading to the finds whose DNA shows it. */
function mixCard(files: HumanFiles, leads: Leads, episode: string): MarkerCardContent | null {
  const { admixture, claims } = files;
  const card = admixture.value === null ? null : episodeCard(admixture.value, episode);
  if (card === null) return null;
  const { finds, ...content } = card;
  const related = finds.flatMap((find): RelatedStep[] => {
    const claim = claims.value?.claims.find((each) => each.id === find);
    if (claim === undefined || claim.place === null) return [];
    return [
      {
        label: claim.place.name,
        explain: 'What was found there, and its DNA',
        run: () => {
          leads.show(find);
        },
      },
    ];
  });
  return { ...content, related };
}

/** From a find to its species' own story. */
function aboutSpecies(id: HumanSpecies, leads: Leads): RelatedStep {
  return {
    label: `About ${SPECIES_NAMES[id]}`,
    explain: 'When and where it lived, its body and tools, and what is argued over',
    run: () => {
      leads.show(`${SPECIES_PICK}${id}`);
    },
  };
}

/** From a find (#731): the dispersal models, and ancient DNA where it was found. */
function findSteps(
  { anchors }: Context,
  leads: Leads,
  dispersalOn: boolean,
  place: GeoPoint | null,
): RelatedStep[] {
  const { spread, dna } = fromAFind(dispersalOn);
  const near = place === null ? null : destinationNear('ancient-dna', place);
  return [
    ...(spread === null ? [] : [{ ...spread, run: leads.spread }]),
    ...(near === null
      ? []
      : [
          {
            ...dna,
            run: () => {
              anchors.open(near);
            },
          },
        ]),
  ];
}

/** A find's, with the DNA read there once it has loaded, and where to go next. */
function findCards(
  context: Context,
  { claims, genomes, pictures }: HumanFiles,
  leads: Leads,
  dispersalOn: () => boolean,
): CardOf {
  const cardOf: CardOf = (id) => {
    const find = claims.value?.claims.find((each) => each.id === id);
    const card = claims.value === null ? null : claimCard(claims.value, id, pictures.value);
    if (card === null || find === undefined) return null;
    const dna = genomes.value === null ? { facts: [], links: [] } : genomeRows(genomes.value, id);
    const links = [...card.links, ...dna.links].filter(
      (link, index, all) => all.findIndex((each) => each.href === link.href) === index,
    );
    const full = { ...card, facts: [...card.facts, ...dna.facts], links };
    const dated = datedFind(full, find, leads.step, () => cardOf(id), leads.only);
    // Where to go next comes before how it was dated.
    const on = [
      aboutSpecies(find.species, leads),
      ...findSteps(context, leads, dispersalOn(), find.place),
    ];
    return { ...dated, related: [...on, ...(dated.related ?? [])] };
  };
  return cardOf;
}

/** Each by what was picked; null where nothing is known of it, or not yet. */
export function humanCards(
  context: Context,
  files: HumanFiles,
  leads: Leads,
  dispersalOn: () => boolean,
): CardOf {
  const { admixture, routes, species, pictures, dna } = files;
  const kinds: readonly (readonly [string, CardOf])[] = [
    [MIX_PICK, (id) => mixCard(files, leads, id)],
    [TRAIT_PICK, (id) => (admixture.value === null ? null : traitCard(admixture.value, id))],
    [ROUTE_PICK, (id) => (routes.value === null ? null : routeCard(routes.value, id))],
    [
      SPECIES_PICK,
      (id) => {
        const which = HUMAN_SPECIES.find((each) => each === id);
        if (which === undefined || species.value === null) return null;
        return speciesCard(species.value, which, pictures.value);
      },
    ],
    [DNA_PICK, (id) => dna.card(id)],
  ];
  const findCard = findCards(context, files, leads, dispersalOn);
  return (id) => {
    const kind = kinds.find(([prefix]) => id.startsWith(prefix));
    return kind === undefined ? findCard(id) : kind[1](id.slice(kind[0].length));
  };
}
