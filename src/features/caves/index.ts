/**
 * Caves on the feature contract (#380, #1493): on the ice-age span, the caves with a stalagmite
 * or flowstone growing at the moment shown (SISALv3), one to tap at each; their chip and note in
 * the deep-time bar. A tap flies to a cave, and it is told of in the corner of the view: its
 * speleothems and how they were dated (#1485). With one dating method picked, only the caves it
 * dated.
 */

import { cavesAt, cavesText, loadCaves, type CaveMark, type Caves } from '../../data/caves';
import { loadCaveDates } from '../../data/caveDates';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { readOnce } from '../../util/readOnce';
import { yearsAgo as ladderYearsAgo } from '../../sources/timeLadder';
import { withDating } from '../../ui/datingSteps';
import type { DeepNotePart } from '../../ui/deepChips';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type MarkerTeller, type Spot } from '../../ui/told/markers';
import { movesOverEarth, overEarth } from '../../ui/told/onEarth';
import { showOnly } from '../datedOnly';
import { feature, type FeatureContext } from '../feature';
import { caveCard, caveDating } from './card';
import { caveLayer } from './caveLayer';
import { chemistryStep } from './chemistryStep';
import { onlyDatedCaves } from './datedOnly';

/** The note under the bar: what is marked, and the source. */
function note(marks: readonly CaveMark[], total: number): DeepNotePart[] {
  return [cavesText(marks, total), ' Source: [SISALv3 (Kaushal et al. 2024)](sisal) (CC BY 4.0).'];
}

const NEEDS = ['cards', 'camera', 'timeline'] as const;
/** How near a tap takes the camera, Earth radii from its centre: the cave's hills and valleys. */
const NEAR = 1.06;

/** Speleothems date the last few hundred thousand years: the ice-age scale's. */
const shownIn = (state: ViewState): boolean =>
  state.ma !== null && state.deepScale === 'ice' && state.layers.has('caves');

/** A cave told of: how its speleothems were dated, and the step to their measurements. */
function caveTeller(
  context: FeatureContext<(typeof NEEDS)[number]>,
  caves: () => Caves | null,
  yearsAgo: () => number,
): MarkerTeller {
  const dates = readOnce(() =>
    loadCaveDates(`${context.base}data/cave-dates.json`, context.fetchJson),
  );
  const only = showOnly(context);

  function cardFor(id: string): MarkerCardContent | null {
    const cave = caves()?.caves.find((each) => String(each.id) === id);
    if (cave === undefined) return null;
    const card = caveCard(cave, yearsAgo());
    // The measurements may come once another cave is told of, or none.
    const show = (content: MarkerCardContent): void => {
      if (teller.told() === id) teller.show(content);
    };
    const measurements = chemistryStep(cave, {
      dates,
      show,
      back: () => cardFor(id) ?? card,
      notify: (message) => {
        context.notify(message);
      },
    });
    return withDating(
      measurements === null ? card : { ...card, related: [measurements] },
      {
        ...caveDating(cave),
        only: (method) => {
          only(method);
          teller.rise();
        },
        // Before 1950, as the caves count, and the years since.
        now: () => yearsAgo() + ladderYearsAgo(1950),
      },
      show,
    );
  }

  const teller = markerTeller('cave', context, { card: cardFor, near: () => NEAR, inSight: 2 });
  return teller;
}

export const cavesFeature = feature({
  id: 'caves',
  needs: NEEDS,
  picks: 'cave',
  deepChip: { label: 'Caves', why: 'caves' },
  // Drawn by the deep-time view. While on, where the view is: a cave come near to is told of.
  watches: (state) => [shownIn(state) ? movesOverEarth(state) : null],
  mount(context) {
    const marksOnGlobe = context.globe.addLayer(caveLayer);
    const load = loadOnce<Caves>({
      fetch: () => loadCaves(`${context.base}data/caves.json`, context.fetchJson),
      what: 'the caves',
      context,
    });
    let loadOn = false;
    let spots: readonly Spot[] = [];
    // The moment shown, years before 1950, for a cave's "growing then".
    let yearsAgo = 0;
    const teller = caveTeller(
      context,
      () => load.value(),
      () => yearsAgo,
    );

    function mark(marks: readonly CaveMark[] | null): void {
      spots = (marks ?? []).map(({ cave, point }) => ({ id: String(cave.id), point }));
      marksOnGlobe.update(marks);
    }
    function keep(state: ViewState): void {
      teller.keep(overEarth(state), spots, context.timeline.playing());
    }

    return {
      load: () => load.report(loadOn),
      show: keep,
      deep(state, moment) {
        const on = moment !== null && shownIn(state);
        loadOn = on;
        const offered = moment?.scale === 'ice';
        if (!on) {
          mark(null);
          keep(state);
          return moment === null ? null : { offered, on: false, note: null };
        }
        const caves = load.value();
        if (caves === null) {
          load.want();
          const failed = load.status() === 'failed';
          return {
            offered,
            on: true,
            note: [failed ? 'Caves: could not load.' : 'Caves: loading…'],
          };
        }
        yearsAgo = moment.ma * 1e6;
        // One dating method's caves only, if the reader asked (#1485).
        const shown = onlyDatedCaves(
          caves,
          cavesAt(caves, yearsAgo),
          state.dated,
          showOnly(context),
        );
        mark(shown.marks);
        keep(state);
        return {
          offered,
          on: true,
          note: [...note(shown.marks, caves.caves.length), ...shown.note],
        };
      },
      pick: teller.go,
    };
  },
});
