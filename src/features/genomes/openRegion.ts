/**
 * Opening a region of ancient genomes (#2210), once the files of its people have come: its places
 * to choose from, or its one place's people, with how they were dated. Only the last asked opens.
 */

import { cellRows, type AncientGenomes, type KeepDating } from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { cardsAreSheets } from '../../ui/mobileSheet';
import { calibrateFor } from '../calibrate';
import type { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { beforeAfter, beforeAfterSteps, cellOf } from './beforeAfter';
import { placeCard, regionCard } from './card';
import { genomeDating } from './dating';
import { atYear } from './key';
import type { Back } from './lineCards';
import { measuredSteps } from './measured';
import { linesStep, regionView, type LineHost } from './openLines';
import { placeStory, type TellStory } from './openStory';
import { peopleLoader } from './people';
import { placesOf, type GenomePlace } from './places';

type Context = FeatureContext<'cards' | 'radiocarbon' | 'datingCard' | 'camera'>;

/** How a place's people were dated, the curve for its hemisphere, and their own measurements. */
function cardDating(
  context: Context,
  people: readonly Person[],
  south: boolean,
): Omit<Dating, 'only'> {
  return {
    ...genomeDating(people),
    calibrate: calibrateFor(context, south),
    measured: measuredSteps(people, (sample) => {
      calibrateFor(context, south, sample)();
    }),
  };
}

/** What was tapped: some genomes of a region, near a year. */
interface RegionPicked {
  readonly rows: readonly number[];
  /** South of the equator, whose radiocarbon curve differs. */
  readonly south: boolean;
  readonly year: number;
  /** Which datings are counted: those of the method picked, or all. */
  readonly keep: KeepDating;
  /** One of its places to open at once, and the way back from it: followed there by a line. */
  readonly at?: { readonly place: string; readonly back: Back };
}

export interface RegionOpener {
  open(data: AncientGenomes, picked: RegionPicked): void;
  /** Show a card of its own, over any still loading. */
  show(card: MarkerCardContent): void;
  /** Something else was picked: a card still loading should not open. */
  cancel(): void;
}

/** Whose turn it is to show a card: taking one gives a way to ask if it still is. */
function turns(): () => () => boolean {
  let last = 0;
  return () => {
    last += 1;
    const mine = last;
    return () => mine === last;
  };
}

/** What following a line from a place needs: nothing late shows over another card, or none. */
function lineHost(
  context: Context,
  data: AncientGenomes,
  { year, keep }: RegionPicked,
  {
    take,
    peopleFor,
    open,
  }: {
    readonly take: ReturnType<typeof turns>;
    readonly peopleFor: ReturnType<typeof peopleLoader>;
    readonly open: RegionOpener['open'];
  },
): LineHost {
  return {
    data,
    year,
    keep,
    show(card) {
      take();
      context.cards.show(card);
    },
    people(rows, then) {
      const mine = take();
      void peopleFor(data, rows).then((personAt) => {
        if (mine() && context.cards.open()) then(personAt);
      });
    },
    // The globe goes to the place's region, and its card opens there, with the way back.
    go(to, back) {
      context.change((state) => {
        const camera = regionView(data, to.cell, state.camera, cardsAreSheets());
        context.camera.setCamera(camera);
        return { ...state, camera };
      }, 'step');
      open(data, {
        rows: cellRows(data, to.cell, year, keep),
        south: (data.cells[to.cell]?.[0] ?? 0) < 0,
        year,
        keep,
        at: { place: to.name, back },
      });
    },
  };
}

/** The same region at another time (#2213): the globe goes there, and its card opens there. */
function otherTimes(
  context: Context,
  data: AncientGenomes,
  { rows: from, year: now, south, keep }: RegionPicked,
  open: RegionOpener['open'],
): readonly RelatedStep[] {
  return beforeAfterSteps(beforeAfter(data, cellOf(data, from), now, keep), ({ year, rows }) => {
    context.change((state) => atYear(state, year), 'step');
    open(data, { rows, south, year, keep });
  });
}

export function regionOpener(
  context: Context,
  only: ReturnType<typeof showOnly>,
  tell: TellStory,
): RegionOpener {
  const peopleFor = peopleLoader(context.base, context.fetchJson);
  const show = (content: MarkerCardContent): void => {
    context.cards.show(content);
  };
  const take = turns();

  function showPeople(data: AncientGenomes, picked: RegionPicked, personAt: PersonAt): void {
    const places = placesOf(picked.rows, personAt);
    const steps = otherTimes(context, data, picked, open);
    const region: MarkerCardContent = {
      ...regionCard(places, (place) => {
        showPlace(place);
      }),
      related: steps,
    };
    function showPlace(place: GenomePlace): void {
      const people = place.rows.map(personAt).filter((person) => person !== undefined);
      const toRegion: Back = {
        label: region.title,
        run: () => {
          show(region);
        },
      };
      const back =
        picked.at?.place === place.name ? picked.at.back : places.length > 1 ? toRegion : undefined;
      const here: Back = {
        label: place.name,
        run: () => {
          show(placed());
        },
      };
      const card = withDating(
        placeCard(data, place, personAt, back, placeStory(place.name, tell, here)),
        {
          ...cardDating(context, people, picked.south),
          only,
          now: () => yearsAgo(picked.year),
          again: placed,
        },
        show,
      );
      const lines = linesStep(
        lineHost(context, data, picked, { take, peopleFor, open }),
        place.name,
        people,
        here,
      );
      /** The place's card, where to go next before how its people were dated. */
      function placed(): MarkerCardContent {
        return { ...card, related: [...steps, ...lines, ...(card.related ?? [])] };
      }
      show(placed());
    }
    const [first] = places;
    const followed = places.find(({ name }) => name === picked.at?.place);
    if (followed !== undefined) showPlace(followed);
    else if (places.length > 1) show(region);
    // Their file could not be had: what the genomes file alone tells, and a word to try again.
    else showPlace(first ?? { name: 'Ancient genomes', rows: picked.rows });
  }

  function open(data: AncientGenomes, picked: RegionPicked): void {
    const mine = take();
    void peopleFor(data, picked.rows).then((personAt) => {
      if (mine()) showPeople(data, picked, personAt);
    });
  }

  return {
    open,
    show(card) {
      take();
      show(card);
    },
    cancel() {
      take();
    },
  };
}
