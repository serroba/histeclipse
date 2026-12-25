/**
 * Opening a region of ancient genomes (#2210), once the files of its people have come: its places
 * to choose from, or its one place's people, with how they were dated. Only the last asked opens.
 */

import type { AncientGenomes, KeepDating } from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import type { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { beforeAfter, beforeAfterSteps, cellOf } from './beforeAfter';
import { placeCard, regionCard } from './card';
import { genomeDating } from './dating';
import { atYear } from './key';
import { measuredSteps } from './measured';
import { peopleLoader } from './people';
import { placesOf, type GenomePlace } from './places';

type Context = FeatureContext<'cards' | 'radiocarbon' | 'datingCard'>;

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
}

export interface RegionOpener {
  open(data: AncientGenomes, picked: RegionPicked): void;
  /** Something else was picked: a card still loading should not open. */
  cancel(): void;
}

export function regionOpener(context: Context, only: ReturnType<typeof showOnly>): RegionOpener {
  const peopleFor = peopleLoader(context.base, context.fetchJson);
  const show = (content: MarkerCardContent): void => {
    context.cards.show(content);
  };
  let asked = 0;

  function showPeople(data: AncientGenomes, picked: RegionPicked, personAt: PersonAt): void {
    const places = placesOf(picked.rows, personAt);
    // The same region at another time (#2213): the globe goes there, and its card opens there.
    const steps = beforeAfterSteps(
      beforeAfter(data, cellOf(data, picked.rows), picked.year, picked.keep),
      ({ year, rows }) => {
        context.change((state) => atYear(state, year), 'step');
        open(data, { ...picked, year, rows });
      },
    );
    const region: MarkerCardContent = {
      ...regionCard(places, (place) => {
        showPlace(place);
      }),
      related: steps,
    };
    /** A place's card with those steps first, before how its people were dated. */
    const placed = (card: MarkerCardContent): MarkerCardContent => ({
      ...card,
      related: [...steps, ...(card.related ?? [])],
    });
    function showPlace(place: GenomePlace): void {
      const people = place.rows.map(personAt).filter((person) => person !== undefined);
      const several = places.length > 1;
      const back = several
        ? {
            label: region.title,
            run: () => {
              show(region);
            },
          }
        : undefined;
      const card = withDating(
        placeCard(data, place, personAt, back),
        {
          ...cardDating(context, people, picked.south),
          only,
          now: () => yearsAgo(picked.year),
          again: () => placed(card),
        },
        show,
      );
      show(placed(card));
    }
    const [first] = places;
    if (places.length > 1) show(region);
    // Their file could not be had: what the genomes file alone tells, and a word to try again.
    else showPlace(first ?? { name: 'Ancient genomes', rows: picked.rows });
  }

  function open(data: AncientGenomes, picked: RegionPicked): void {
    asked += 1;
    const ticket = asked;
    void peopleFor(data, picked.rows).then((personAt) => {
      if (ticket === asked) showPeople(data, picked, personAt);
    });
  }

  return {
    open,
    cancel() {
      asked += 1;
    },
  };
}
