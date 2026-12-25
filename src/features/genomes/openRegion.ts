/** Open the last region picked once its people have loaded. */

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person, PersonAt } from '../../data/genomePeople';
import { yearsAgo } from '../../sources/timeLadder';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import type { showOnly } from '../datedOnly';
import type { FeatureContext } from '../feature';
import { byRelatives, regionCard } from './card';
import { genomeDating } from './dating';
import { measuredSteps } from './measured';
import { peopleLoader } from './people';

type Context = FeatureContext<'cards' | 'radiocarbon' | 'datingCard'>;

/** How a region's people were dated, the curve for its hemisphere, and their own measurements. */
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
    const people = byRelatives(picked.rows.map(personAt).filter((person) => person !== undefined));
    show(
      withDating(
        regionCard(data, picked.rows, people),
        {
          ...cardDating(context, people, picked.south),
          only,
          now: () => yearsAgo(picked.year),
        },
        show,
      ),
    );
  }

  return {
    open(data, picked) {
      asked += 1;
      const ticket = asked;
      void peopleFor(data, picked.rows).then((personAt) => {
        if (ticket === asked) showPeople(data, picked, personAt);
      });
    },
    cancel() {
      asked += 1;
    },
  };
}
