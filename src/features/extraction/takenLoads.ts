/**
 * What people take each year (#2080) as it loads, with Extraction on, and what the halo, its list
 * and its card show of it.
 */

import { HALO_NAMES } from '../../data/haloCurves';
import { MaterialsTakenSchema } from '../../data/materialsTaken';
import { loadOnce, type LoadOnce, type LoadOnceOptions } from '../../state/loadOnce';
import { citedParagraph } from '../../ui/citedText';
import type { MarkerCardContent } from '../../ui/markerCard';
import { getJson, type Fetch } from '../../util/fetchJson';
import { kept } from './kept';
import type { OwnShown } from './madeLoads';
import { links } from './sourcesCard';
import {
  takenCurve,
  takenFacts,
  takenNote,
  takenSaid,
  takenShort,
  type MaterialsTaken,
} from './takenCurve';

export function takenLoad(
  context: LoadOnceOptions<unknown>['context'] & {
    readonly base: string;
    readonly fetchJson: Fetch;
  },
): LoadOnce<MaterialsTaken> {
  return loadOnce<MaterialsTaken>({
    fetch: () =>
      getJson(
        context.fetchJson,
        `${context.base}data/extraction/materials-taken.json`,
        MaterialsTakenSchema,
      ),
    what: 'the weight of what we take',
    context,
  });
}

export function takenWhile(load: LoadOnce<MaterialsTaken>): OwnShown {
  const laid = kept(takenCurve);
  const once = <T>(show: (taken: MaterialsTaken) => T, before: T): T => {
    const taken = load.value();
    return taken === null ? before : show(taken);
  };
  return {
    load,
    curve: () => once<ReturnType<typeof takenCurve> | null>(laid, null),
    short: (year) => once((taken) => takenShort(taken, year), ''),
    note: (year) => once((taken) => takenNote(taken, year), ''),
    said: (year) => once((taken) => takenSaid(taken, year), ''),
  };
}

/** Where it comes from, on a card: what it counts, how it grew, and how sure it is. */
export function takenSources(taken: MaterialsTaken): MarkerCardContent {
  return {
    title: `${HALO_NAMES.taken}: sources`,
    guide: [
      citedParagraph(
        'All that people harvest, mine and quarry in a year, the world over: food and wood, fuel, metal, and what we build with ([Krausmann et al. 2018](doi:10.1016/j.gloenvcha.2018.07.003)).',
      ),
    ],
    facts: takenFacts(taken),
    links: links(['krausmannFlows']),
    note: 'The authors state no licence for these figures. They are used here, rounded, with credit.',
  };
}
