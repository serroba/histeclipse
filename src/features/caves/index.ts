/**
 * Caves on the feature contract (#380, #1493): on the ice-age span, the caves with a stalagmite
 * or flowstone growing at the moment shown (SISALv3), one to tap at each; their chip and note in
 * the deep-time bar; each cave's card, its speleothems and how they were dated (#1485); and, with
 * one dating method picked, only the caves it dated.
 */

import { cavesAt, cavesText, loadCaves, type CaveMark, type Caves } from '../../data/caves';
import { loadCaveDates } from '../../data/caveDates';
import { loadOnce } from '../../state/loadOnce';
import { readOnce } from '../../util/readOnce';
import { yearsAgo as ladderYearsAgo } from '../../sources/timeLadder';
import { withDating } from '../../ui/datingSteps';
import type { DeepNotePart } from '../../ui/deepChips';
import type { MarkerCardContent } from '../../ui/markerCard';
import { showOnly } from '../datedOnly';
import { feature } from '../feature';
import { caveCard, caveDating } from './card';
import { caveLayer } from './caveLayer';
import { chemistryStep } from './chemistryStep';
import { onlyDatedCaves } from './datedOnly';

/** The note under the bar: what is marked, and the source. */
function note(marks: readonly CaveMark[], total: number): DeepNotePart[] {
  return [
    cavesText(marks, total),
    ' Source: ',
    { text: 'SISALv3', href: 'https://doi.org/10.5287/ora-2nanwp4rk' },
    ' (Kaushal et al. 2024, CC BY 4.0).',
  ];
}

export const cavesFeature = feature({
  id: 'caves',
  needs: ['cards'],
  picks: 'cave',
  deepChip: { label: 'Caves', why: 'caves' },
  // Shown in deep time, by the deep-time view: nothing to watch besides.
  watches: () => [],
  mount(context) {
    const marksOnGlobe = context.globe.addLayer(caveLayer);
    const load = loadOnce<Caves>({
      fetch: () => loadCaves(`${context.base}data/caves.json`, context.fetchJson),
      what: 'the caves',
      context,
    });
    let loadOn = false;
    // The moment shown, years before 1950, for a card's "growing then".
    let yearsAgo = 0;

    const dates = readOnce(() =>
      loadCaveDates(`${context.base}data/cave-dates.json`, context.fetchJson),
    );
    const show = (content: MarkerCardContent): void => {
      context.cards.show(content);
    };

    /** A cave's card, with how its speleothems were dated and the step to their measurements. */
    function cardFor(id: string): MarkerCardContent | null {
      const cave = load.value()?.caves.find((each) => String(each.id) === id);
      if (cave === undefined) return null;
      const measurements = chemistryStep(cave, {
        dates,
        show,
        back: () => cardFor(id) ?? caveCard(cave, yearsAgo),
        notify: (message) => {
          context.notify(message);
        },
      });
      const card = caveCard(cave, yearsAgo);
      return withDating(
        measurements === null ? card : { ...card, related: [measurements] },
        {
          ...caveDating(cave),
          only: showOnly(context),
          // Before 1950, as the caves count, and the years since.
          now: () => yearsAgo + ladderYearsAgo(1950),
        },
        show,
      );
    }

    return {
      load: () => load.report(loadOn),
      deep(state, moment) {
        // Speleothems date the last few hundred thousand years: the ice-age scale's.
        const on = state.deepScale === 'ice' && state.layers.has('caves');
        loadOn = on && moment !== null;
        if (moment === null || !on) {
          marksOnGlobe.update(null);
          return moment === null
            ? null
            : { offered: moment.scale === 'ice', on: false, note: null };
        }
        const offered = moment.scale === 'ice';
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
        marksOnGlobe.update(shown.marks);
        return {
          offered,
          on: true,
          note: [...note(shown.marks, caves.caves.length), ...shown.note],
        };
      },
      pick(id) {
        const card = cardFor(id);
        if (card !== null) context.cards.show(card);
      },
    };
  },
});
