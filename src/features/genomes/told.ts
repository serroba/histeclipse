/**
 * Telling of the ancient genomes in the corner of the view, with no card over the globe. A count is
 * flown to, and the region's places are told of there; one of its places, a line its people share
 * and how they were dated are steps within its story. A place's own story (#2213) is told where the
 * place is.
 */

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import { elementAt } from '../../util/arrays';
import { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { fromAnywhere } from '../fromAnywhere';
import { atYear } from './key';
import { regionTeller, type Arrival } from './openRegion';
import { storyPicked, storyTeller, STORY_PICK } from './openStory';
import { peopleLoader } from './people';
import { regionReader } from './regionRead';
import type { SiteStory } from './storyCard';
import { cellFor, type Counted } from './storyDestinations';

/** How near a tap takes the camera, Earth radii from its centre: a region and those beside it. */
const NEAR = 1.25;
/** Half a region's side, degrees: what its corner is from its middle. */
const HALF = 1;

export const TOLD_NEEDS = ['cards', 'camera', 'timeline', 'radiocarbon', 'datingCard'] as const;
type Context = FeatureContext<(typeof TOLD_NEEDS)[number]>;

export interface GenomesTold {
  /** Goes to what was tapped, or to the story asked for by its name. */
  readonly pick: (id: string) => void;
  /** What is counted now, none with the layer off, and where the view is. */
  readonly keep: (state: ViewState, cells: readonly Spot[] | null) => void;
}

/** Whose turn it is to tell: taking one gives a way to ask if it still is. */
function turns(): () => () => boolean {
  let last = 0;
  return () => {
    last += 1;
    const mine = last;
    return () => mine === last;
  };
}

const middle = ([south, west]: readonly [number, number]): Spot['point'] => ({
  latitude: south + HALF,
  longitude: west + HALF,
});

/** Whether what is told of is a region: its own story, or the story of a place in it. */
function isWith(told: string | null, data: AncientGenomes, cell: number): boolean {
  const story = told === null ? undefined : storyPicked(told);
  return story === undefined
    ? told === String(cell)
    : cellFor(data, elementAt(story.places, 0)) === cell;
}

/** What is marked now, and what was gone to without being marked: a story, or another year's region. */
function whereabouts() {
  let cells: readonly Spot[] = [];
  let asked: Spot | null = null;
  return {
    at: null as GlobeCamera | null,
    mark(now: readonly Spot[]): void {
      cells = now;
      if (now.some(({ id }) => id === asked?.id)) asked = null;
    },
    ask(spot: Spot): void {
      asked = spot;
    },
    /** What was gone to is forgotten once something else is told of. */
    settle(told: string | null): void {
      if (asked?.id !== told) asked = null;
    },
    spots(): readonly Spot[] {
      return asked === null ? cells : [...cells, asked];
    },
  };
}

/** The corner, and the flights to what it tells of. */
function corner(
  context: Context,
  counted: () => Counted,
  cardOf: (id: string) => MarkerCardContent | null,
) {
  const where = whereabouts();
  const ways = fromAnywhere(context);
  const teller = markerTeller('genome', ways, { card: cardOf, near: () => NEAR });
  /** On the way to one: what was told of has gone, and it is not told of yet. */
  let going = false;
  return {
    ...teller,
    /** Flies to a spot and tells of it, in `year`: one step, from which Back returns to both. */
    fly(spot: Spot, year: number): void {
      const before = counted().year;
      const then = (state: ViewState) => (year === before ? state : atYear(state, year));
      where.ask(spot);
      teller.keep(where.at, where.spots(), true);
      going = true;
      ways.along(then, () => {
        teller.go(spot.id);
      });
      going = false;
    },
    /** What is counted now and where the view is: whether what is told of may be told again. */
    keep(state: ViewState, cells: readonly Spot[] | null): boolean {
      const travelling = context.timeline.travelling();
      where.at = overEarth(state);
      where.mark(cells ?? []);
      if (cells === null && !going) where.settle(null);
      teller.keep(where.at, where.spots(), travelling);
      if (going) return false;
      where.settle(teller.told());
      // While the years play it waits for them to rest.
      return !travelling;
    },
  };
}

export function genomesTold(context: Context, counted: () => Counted): GenomesTold {
  const peopleFor = peopleLoader(context.base, context.fetchJson);
  const only = showOnly(context);
  const take = turns();

  const regions = regionReader({
    counted,
    peopleFor,
    take,
    cardOf: (picked, personAt) => regionOf(picked, personAt),
    show: (card) => {
      teller.show(card);
    },
    again: () => {
      teller.again();
    },
  });
  const teller = corner(context, counted, (id) =>
    id.startsWith(STORY_PICK) ? stories.card(id) : regions.card(id),
  );

  /** A card within what is told of: nothing that was still being looked for comes over it. */
  function show(card: MarkerCardContent): void {
    take();
    teller.show(card);
  }

  /** Tells of a region's people, flying to it unless the view is there. */
  function open(cell: number, arrival: Arrival): void {
    const now = regions.picked(cell, arrival);
    if (now === null) return;
    const { data, year } = now;
    const there = isWith(teller.told(), data, cell);
    regions.read(now, 'show');
    if (!there) {
      teller.fly({ id: String(cell), point: middle(elementAt(data.cells, cell)) }, year);
    } else if (year !== counted().year) {
      context.change((state) => atYear(state, year), 'step');
    }
  }

  const stories = storyTeller({
    counted,
    show,
    open,
    go({ id, places, year }: SiteStory) {
      const { corner: at } = elementAt(places, 0);
      teller.fly({ id: STORY_PICK + id, point: middle(at) }, year);
    },
  });
  const regionOf = regionTeller(context, {
    show,
    open,
    isAt: (data, cell) => isWith(teller.told(), data, cell),
    tell: stories.tell,
    only(method) {
      only(method);
      // Seen among the others it dated, from above.
      if (teller.told() !== null) teller.rise();
    },
    people(data, rows, then) {
      const told = teller.told();
      const mine = take();
      void peopleFor(data, rows).then((personAt) => {
        if (mine() && told !== null && teller.told() === told) then(personAt);
      });
    },
  });

  return {
    pick(id) {
      const story = storyPicked(id);
      if (story !== undefined) stories.tell(story);
      else if (regions.picked(Number(id)) !== null) {
        regions.forget();
        teller.go(id);
      }
    },
    keep(state, cells) {
      if (teller.keep(state, cells)) regions.keepUp(teller.told());
    },
  };
}
