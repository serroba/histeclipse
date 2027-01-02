/**
 * What is told of a region of ancient genomes (#2210), once the files of its people have come: its
 * places to choose from, or its one place's people, with how they were dated.
 */

import type { AncientGenomes, KeepDating } from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import type { MethodId } from '../../sources/datingMethods';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import type { FeatureContext } from '../feature';
import { beforeAfter, beforeAfterSteps } from './beforeAfter';
import { placeCard, regionCard, wayBack, type Back } from './card';
import { genomeDating } from './dating';
import { measuredSteps } from './measured';
import { linesStep, type LineHost } from './openLines';
import { placeStory, type TellStory } from './openStory';
import { placesOf, type GenomePlace } from './places';

type Context = FeatureContext<'radiocarbon' | 'datingCard'>;

/** How a region is come to: the year it is told for, and one of its places to tell of at once. */
export interface Arrival {
  /** The year shown, if not said. */
  readonly year?: number;
  readonly at?: { readonly place: string; readonly back?: Back | undefined } | undefined;
}

/** Some genomes of a region, near a year. */
export interface RegionPicked {
  readonly data: AncientGenomes;
  readonly cell: number;
  readonly rows: readonly number[];
  readonly year: number;
  /** Which datings are counted: those of the method picked, or all. */
  readonly keep: KeepDating;
  readonly at: Arrival['at'];
}

/** What telling of a region needs of the corner and the view. */
export interface RegionHost {
  /** Tells of a step within what is told of. */
  readonly show: (card: MarkerCardContent) => void;
  /** Goes to a region, unless the view is with it, and tells of its people. */
  readonly open: (cell: number, arrival: Arrival) => void;
  /** Whether the view is with a region. */
  readonly isAt: (data: AncientGenomes, cell: number) => boolean;
  /** Look people up once their files have come, if the reader still waits for them. */
  readonly people: (
    data: AncientGenomes,
    rows: readonly number[],
    then: (personAt: PersonAt) => void,
  ) => void;
  /** Show only what a method dated. */
  readonly only: (method: MethodId) => void;
  readonly tell: TellStory;
}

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

/** What following a line from a place needs. */
function lineHost(host: RegionHost, { data, year, keep }: RegionPicked): LineHost {
  return {
    data,
    year,
    keep,
    show: host.show,
    people(rows, then) {
      host.people(data, rows, then);
    },
    go(to, back) {
      host.open(to.cell, { year, at: { place: to.name, back } });
    },
  };
}

/** What is told first of a region, and from there on. */
export function regionTeller(
  context: Context,
  host: RegionHost,
): (picked: RegionPicked, personAt: PersonAt) => MarkerCardContent {
  return (picked, personAt) => {
    const { data, cell, rows, year, keep, at } = picked;
    // South of the equator, where the radiocarbon curve differs.
    const south = (data.cells[cell]?.[0] ?? 0) < 0;
    const places = placesOf(rows, personAt);
    // The same region at another time (#2213).
    const times = beforeAfterSteps(beforeAfter(data, cell, year, keep), (to) => {
      host.open(cell, { year: to.year });
    });
    const region: MarkerCardContent = {
      ...regionCard(places, (place) => {
        host.show(placed(place));
      }),
      related: times,
    };

    function backFrom(place: GenomePlace): readonly RelatedStep[] {
      const from = at?.place === place.name ? at.back : undefined;
      if (from !== undefined) return [wayBack(from)];
      if (places.length < 2) return [];
      return [
        wayBack({
          label: region.title,
          run: () => {
            host.show(region);
          },
        }),
      ];
    }

    /** A place's people: where to go next, before how they were dated. */
    function placed(place: GenomePlace): MarkerCardContent {
      const people = place.rows.map(personAt).filter((person) => person !== undefined);
      const again = (): MarkerCardContent => placed(place);
      const here: Back = {
        label: place.name,
        run: () => {
          // A line followed from here may have taken the view elsewhere.
          if (host.isAt(data, cell)) host.show(again());
          else host.open(cell, { year, at: { place: place.name, back: at?.back } });
        },
      };
      const card = placeCard(data, place, personAt, placeStory(place.name, host.tell, here));
      const { related: dated = [] } = withDating(
        card,
        {
          ...cardDating(context, people, south),
          only: host.only,
          now: () => yearsAgo(year),
          again,
        },
        host.show,
      );
      const lines = linesStep(lineHost(host, picked), place.name, people, here);
      return { ...card, related: [...backFrom(place), ...times, ...lines, ...dated] };
    }

    const followed = places.find(({ name }) => name === at?.place);
    if (followed !== undefined) return placed(followed);
    if (places.length > 1) return region;
    // Their file could not be had: what the genomes file alone tells, and a word to try again.
    return placed(places[0] ?? { name: 'Ancient genomes', rows });
  };
}
