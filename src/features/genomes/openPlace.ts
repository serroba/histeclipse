/**
 * Opening a place of ancient genomes (#2210): its card, once the files of its people have come,
 * with how they were dated. Only the last place asked for opens.
 */

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import type { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { placeCard } from './card';
import { genomeDating } from './dating';
import { measuredSteps } from './measured';
import { peopleLoader } from './people';
import type { GenomePlace } from './places';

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

export interface PlaceOpener {
  open(data: AncientGenomes, place: GenomePlace, year: number): void;
  /** Something else was picked: a card still loading should not open. */
  cancel(): void;
}

export function placeOpener(context: Context, only: ReturnType<typeof showOnly>): PlaceOpener {
  const peopleFor = peopleLoader(context.base, context.fetchJson);
  let asked = 0;
  return {
    open(data, place, year) {
      asked += 1;
      const ticket = asked;
      void peopleFor(data, place.rows).then((personAt) => {
        if (ticket !== asked) return;
        const people = place.rows.map(personAt).filter((person) => person !== undefined);
        const show = (content: MarkerCardContent): void => {
          context.cards.show(content);
        };
        const dating = cardDating(context, people, place.latitude < 0);
        show(
          withDating(
            placeCard(data, place, personAt),
            { ...dating, only, now: () => yearsAgo(year) },
            show,
          ),
        );
      });
    },
    cancel() {
      asked += 1;
    },
  };
}
