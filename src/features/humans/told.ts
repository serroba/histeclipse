/**
 * Telling of the ice ages' people in the corner of the view. A find, a place whose people's DNA was
 * read and a route argued for are flown to. What has no place of its own — a species, an
 * interbreeding, an answer argued for — is told over the view as it is; asked for from a find, it
 * is a step within the find's story.
 */

import type { GeoPoint } from '../../core/geo';
import { humansAt, shownFromKa, type HumanSite } from '../../data/humanClaims';
import { routesAt } from '../../data/humanRoutes';
import { roundMa } from '../../deepTime/scale';
import { angularDistance } from '../../eclipses/visibility';
import { ICE_AGES_MA, type ViewState } from '../../state/viewState';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { markerTeller, type MarkerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import type { Tell } from '../../ui/told/things';
import { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { fromAnywhere } from '../fromAnywhere';
import { humanCards, ROUTE_PICK, SPECIES_PICK, type HumanFiles, type Leads } from './cards';

/** How near a tap takes the camera, Earth radii from its centre: a site and the country round it. */
const NEAR = 1.1;
/** Who, where, when, and what is claimed. */
const IN_SIGHT = 4;
const RADIANS = Math.PI / 180;
/** Half the view across its narrower side, radians: the camera's 35°. */
const HALF_LENS = 17.5 * RADIANS;

export const TOLD_NEEDS = ['cards', 'camera', 'timeline', 'anchors'] as const;
type Context = FeatureContext<(typeof TOLD_NEEDS)[number]>;

export interface HumansTold {
  /** Tells of what was picked, flying to it: now if it can, or once what it needs has loaded. */
  readonly show: (id: string) => void;
  /** More is known: what is told is told again with it, or what was waited for is told. */
  readonly again: () => void;
  /** What waits for its file is no longer asked for. */
  readonly drop: () => void;
  /** What is marked now, none with the layer off, and where the view is. */
  readonly keep: (state: ViewState, sites: readonly HumanSite[] | null) => void;
}

interface Route {
  readonly middle: GeoPoint;
  /** How far off the whole of it is in view, Earth radii from its centre. */
  readonly distance: number;
}

/** A route's middle, and from how far the whole of it is in view. */
function routeOf({ claims, routes }: HumanFiles, id: string): Route | null {
  const route = routes.value?.routes.find((each) => id === ROUTE_PICK + each.id);
  if (route === undefined || routes.value === null || claims.value === null) return null;
  const drawn = routesAt(routes.value, route.fromKa).find((each) => each.id === route.id);
  if (drawn === undefined) return null;
  const { middle, path } = drawn;
  const reach = Math.max(
    ...path.map(([longitude, latitude]) => angularDistance(middle, { latitude, longitude })),
  );
  // A little of the land round it too, as far as one side of the globe goes.
  const half = Math.min(reach * 1.15 * RADIANS, Math.PI / 2 - HALF_LENS);
  return { middle, distance: Math.sin(half + HALF_LENS) / Math.sin(HALF_LENS) };
}

/** What has no place of its own, one at a time, over the view as it is. */
function atLarge(tell: Tell, cardFor: (id: string) => MarkerCardContent | null) {
  let told: string | null = null;
  /** A step within its story is open in its place. */
  let aside = false;
  function put(id: string, card: MarkerCardContent): void {
    tell('human-story', {
      key: `human ${id}`,
      card,
      inSight: IN_SIGHT,
      away: () => {
        told = null;
      },
    });
  }
  return {
    told: () => told !== null,
    show(id: string, card: MarkerCardContent): void {
      [told, aside] = [id, false];
      put(id, card);
    },
    step(card: MarkerCardContent): void {
      if (told === null) return;
      aside = card.title !== cardFor(told)?.title;
      put(told, card);
    },
    again(): void {
      const card = told === null || aside ? null : cardFor(told);
      if (told !== null && card !== null) put(told, card);
    },
    forget(): void {
      if (told !== null) tell('human-story', null);
      told = null;
    },
  };
}

/** What is marked now, and what was gone to without being marked: a route, or a find of another time. */
function whereabouts(files: HumanFiles) {
  let now: ViewState | null = null;
  let marked: readonly Spot[] = [];
  let asked: Spot | null = null;

  return {
    at: () => (now === null ? null : overEarth(now)),
    drawn(state: ViewState, sites: readonly HumanSite[]): void {
      now = state;
      marked = sites;
    },
    /** Goes to `id`, if it has a place. */
    ask(id: string): boolean {
      const point =
        marked.find((each) => each.id === id)?.point ??
        files.claims.value?.claims.find((each) => each.id === id)?.place ??
        routeOf(files, id)?.middle;
      if (point === undefined) return false;
      asked = { id, point };
      return true;
    },
    /** What was gone to is forgotten once something else is told of. */
    settle(told: string | null): void {
      if (asked?.id !== told) asked = null;
    },
    spots(): readonly Spot[] {
      const extra = asked;
      return extra === null || marked.some(({ id }) => id === extra.id)
        ? marked
        : [...marked, extra];
    },
    /** A find not marked now is gone to at its own date, or with what hid it shown again. */
    marking(id: string): (state: ViewState) => ViewState {
      const claims = files.claims.value;
      const find = claims?.claims.find((each) => each.id === id);
      const asIs = (state: ViewState): ViewState => state;
      if (!claims || !find || now === null || marked.some((each) => each.id === id)) return asIs;
      const { ma } = now;
      const reached =
        ma !== null && humansAt(claims, ma * 1000).sites.some((site) => site.id === id);
      if (!reached) {
        const from = roundMa(Math.min(shownFromKa(claims, find) / 1000, ICE_AGES_MA));
        return (state) => ({ ...state, ma: from, humanSpecies: 'all', dated: null });
      }
      if (marked.length === 0) return asIs;
      return (state) => ({ ...state, humanSpecies: 'all', dated: null });
    },
  };
}

/** What is told within a find's story, its species, with the way back to the find. */
function withinFind(teller: MarkerTeller, cardFor: (id: string) => MarkerCardContent | null) {
  let open: { readonly id: string; readonly of: string } | null = null;
  function tell(): void {
    const card = open === null ? null : cardFor(open.id);
    const find = open === null ? null : cardFor(open.of);
    if (open === null || card === null || find === null) return;
    const { of } = open;
    const back: RelatedStep = {
      label: `Back to ${find.title}`,
      explain: 'The find this came from.',
      back: true,
      run: () => {
        open = null;
        // With what has loaded since.
        teller.show(cardFor(of) ?? find);
      },
    };
    teller.show({ ...card, related: [back, ...(card.related ?? [])] });
  }
  return {
    show(id: string, of: string): void {
      open = { id, of };
      tell();
    },
    again(): void {
      if (open?.of === teller.told()) tell();
    },
    close(): void {
      open = null;
    },
  };
}

/** What a find offers that is seen from above: `rise` lets it go first. */
function fromAbove(context: Context, rise: () => void): Pick<Leads, 'only' | 'spread'> {
  const only = showOnly(context);
  return {
    only(method) {
      only(method);
      rise();
    },
    spread() {
      context.change((state) => ({ ...state, dispersal: 'a' }));
      rise();
    },
  };
}

export function humansTold(
  context: Context,
  files: HumanFiles,
  dispersalOn: () => boolean,
): HumansTold {
  /** What was picked and waits for its file, and whether from within a find's story. */
  let waiting: { readonly id: string; readonly of: string | null } | null = null;
  /** On the way to one: what was told of has gone, and it is not told of yet. */
  let going = false;
  const where = whereabouts(files);
  const cardFor = humanCards(
    context,
    files,
    {
      show(id) {
        show(id, teller.told());
      },
      step(card) {
        within.close();
        if (large.told()) large.step(card);
        else teller.show(card);
      },
      ...fromAbove(context, () => {
        if (teller.told() !== null) teller.rise();
      }),
    },
    dispersalOn,
  );
  const large = atLarge(context.cards.tell, cardFor);
  const ways = fromAnywhere(context);
  const teller = markerTeller('human', ways, {
    card: cardFor,
    near: (id) => routeOf(files, id)?.distance ?? NEAR,
    inSight: IN_SIGHT,
  });
  const within = withinFind(teller, cardFor);

  /** Tells of one, `of` the find whose story led to it. */
  function show(id: string, of: string | null): void {
    files.pictures.ask();
    if (id.startsWith(SPECIES_PICK)) files.species.ask();
    else files.genomes.ask();
    const card = cardFor(id);
    waiting = card === null ? { id, of } : null;
    if (card === null) return;
    if (where.ask(id)) {
      within.close();
      teller.keep(where.at(), where.spots(), true);
      going = true;
      ways.along(where.marking(id), () => {
        teller.go(id);
      });
      going = false;
    } else if (of !== null && of === teller.told()) within.show(id, of);
    else large.show(id, card);
  }

  return {
    show(id) {
      show(id, null);
    },
    drop() {
      waiting = null;
    },
    again() {
      if (waiting !== null && cardFor(waiting.id) !== null) {
        show(waiting.id, waiting.of);
        return;
      }
      teller.again();
      large.again();
      within.again();
    },
    keep(state, sites) {
      where.drawn(state, sites ?? []);
      if (sites === null) {
        where.settle(null);
        large.forget();
      }
      const passing = state.finds !== null || context.timeline.playing();
      teller.keep(overEarth(state), where.spots(), passing);
      if (!going) where.settle(teller.told());
    },
  };
}
