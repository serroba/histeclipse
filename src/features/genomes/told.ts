/**
 * Telling of the ancient genomes in the corner of the view, with no card over the globe. A count is
 * flown to, and the region's places are told of there; one of its places, a line its people share
 * and how they were dated are steps within its story. A place's own story (#2213) is told where the
 * place is.
 */

import { cellRows, type AncientGenomes } from '../../data/ancientGenomes';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import { elementAt } from '../../util/arrays';
import { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { waitingCard } from './card';
import { keepDated } from './datedOnly';
import { atYear } from './key';
import { regionTeller, type Arrival, type RegionPicked } from './openRegion';
import { storyPicked, storyTeller, STORY_PICK } from './openStory';
import { peopleLoader } from './people';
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

/** The region told of or asked for, for the year and dating it is told for. */
interface Region {
  readonly id: string;
  readonly key: string;
  readonly people: number;
  /** Null until its people's files have come. */
  card: MarkerCardContent | null;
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

const keyOf = ({ data, dated }: Counted, year: number): string =>
  `${String(data !== null)}:${String(year)}:${String(dated)}`;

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

export function genomesTold(context: Context, counted: () => Counted): GenomesTold {
  const peopleFor = peopleLoader(context.base, context.fetchJson);
  const only = showOnly(context);
  const where = whereabouts();
  const take = turns();
  let region: Region | null = null;
  /** What was counted when the corner was last kept up to date with it. */
  let keptFor = '';
  /** On the way to one: what was told of has gone, and it is not told of yet. */
  let going = false;

  function picked(cell: number, { year = counted().year, at }: Arrival = {}): RegionPicked | null {
    const { data, dated } = counted();
    if (data === null) return null;
    const keep = keepDated(data, dated);
    const rows = cellRows(data, cell, year, keep);
    return rows.length === 0 ? null : { data, cell, rows, year, keep, at };
  }

  /** Reads who a region's people were: then it is told of, or told again if it is already. */
  function read(now: RegionPicked, then: 'show' | 'again'): void {
    const id = String(now.cell);
    const reading: Region = {
      id,
      key: keyOf(counted(), now.year),
      people: now.rows.length,
      // Kept until the new one is known.
      card: region?.id === id ? region.card : null,
    };
    region = reading;
    const mine = take();
    void peopleFor(now.data, now.rows).then((personAt) => {
      if (region !== reading) return;
      reading.card = regions(now, personAt);
      if (then === 'again') teller.again();
      else if (mine()) teller.show(reading.card);
    });
  }

  function cardOf(id: string): MarkerCardContent | null {
    if (id.startsWith(STORY_PICK)) return stories.card(id);
    if (region?.id !== id) {
      const now = picked(Number(id));
      if (now === null) return null;
      read(now, 'again');
    }
    return region?.card ?? waitingCard(region?.people ?? 0);
  }

  const teller = markerTeller('genome', context, { card: cardOf, near: () => NEAR });

  /** A card within what is told of: nothing that was still being looked for comes over it. */
  function show(card: MarkerCardContent): void {
    take();
    teller.show(card);
  }

  /** Flies to a spot and tells of it, in `year`: one step, from which Back returns to both. */
  function fly(spot: Spot, year: number): void {
    const before = counted().year;
    where.ask(spot);
    teller.keep(where.at, where.spots(), true);
    going = true;
    teller.go(spot.id);
    if (year !== before) context.change((state) => atYear(state, year));
    going = false;
  }

  /** Whether the view is with a region: with its story, or with the story of a place in it. */
  function isAt(data: AncientGenomes, cell: number): boolean {
    const told = teller.told();
    if (told === null) return false;
    const story = storyPicked(told);
    return story === undefined
      ? told === String(cell)
      : cellFor(data, elementAt(story.places, 0)) === cell;
  }

  /** Tells of a region's people, flying to it unless the view is there. */
  function open(cell: number, arrival: Arrival): void {
    const now = picked(cell, arrival);
    if (now === null) return;
    const { data, year } = now;
    const there = isAt(data, cell);
    read(now, 'show');
    if (!there) {
      const [south, west] = elementAt(data.cells, cell);
      fly({ id: String(cell), point: middle([south, west]) }, year);
    } else if (year !== counted().year) {
      context.change((state) => atYear(state, year), 'step');
    }
  }

  const stories = storyTeller({
    counted,
    show,
    open,
    go(story: SiteStory) {
      const { corner } = elementAt(story.places, 0);
      fly({ id: STORY_PICK + story.id, point: middle(corner) }, story.year);
    },
  });
  const regions = regionTeller(context, {
    show,
    open,
    isAt,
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

  /** Another year, another method, or the genomes at last: what is told of is told for it. */
  function keepUp(): void {
    const key = keyOf(counted(), counted().year);
    if (key === keptFor) return;
    keptFor = key;
    const told = teller.told();
    if (told === null) return;
    if (told !== region?.id) {
      teller.again();
      return;
    }
    const now = region.key === key ? null : picked(Number(told));
    if (now !== null) read(now, 'again');
  }

  return {
    pick(id) {
      const story = storyPicked(id);
      if (story !== undefined) {
        stories.tell(story);
        return;
      }
      if (picked(Number(id)) === null) return;
      // Asked for anew: what could not be loaded is tried again.
      region = null;
      teller.go(id);
    },
    keep(state, cells) {
      const travelling = context.timeline.travelling();
      where.at = overEarth(state);
      where.mark(cells ?? []);
      if (cells === null && !going) where.settle(null);
      teller.keep(where.at, where.spots(), travelling);
      if (going) return;
      where.settle(teller.told());
      // While the years play it waits for them to rest.
      if (!travelling) keepUp();
    },
  };
}
