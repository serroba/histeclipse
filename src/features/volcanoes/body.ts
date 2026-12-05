/**
 * Volcanic eruptions near the year shown, the feature's body (#220): loaded the first time the
 * layer is on, as its front (`index.ts`) asks. A marker for each volcano that erupted near the year
 * shown (Smithsonian GVP), a tap opening its card, with its summary and photo once those load, the
 * first time a card opens.
 */

import {
  eruptionsNear,
  loadVolcanoDetails,
  loadVolcanoes,
  volcanoCard,
  type VolcanoDetails,
  type VolcanoMark,
  type Volcanoes,
} from '../../data/volcanoes';
import type { MethodId } from '../../sources/datingMethods';
import { errorMessage } from '../../util/errors';
import { loadOnce } from '../../state/loadOnce';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { calibrateFor } from '../calibrate';
import { showOnly } from '../datedOnly';
import { RESTING, type FeatureContext, type FeatureInstance, type LayerAction } from '../feature';
import { onlyDated, volcanoDating, volcanoesSaid } from './dating';
import type { VolcanoesNeeds } from './needs';
import { volcanoLayer } from './volcanoLayer';
import './volcanoes.css';

/** How a volcano's eruptions were dated, with the curve for its hemisphere and its card again. */
function datingOf(
  context: FeatureContext<VolcanoesNeeds>,
  mark: VolcanoMark,
  again: () => MarkerCardContent,
): Dating {
  return {
    ...volcanoDating(mark),
    calibrate: calibrateFor(context, mark.point.latitude < 0),
    again,
    only: showOnly(context),
  };
}

/** The step in the Layers panel back to every eruption, while one method's alone show. */
function everyEruption(
  context: FeatureContext<VolcanoesNeeds>,
  method: MethodId | null,
): LayerAction | null {
  return method === null
    ? null
    : {
        label: 'Show every eruption again',
        run: () => {
          showOnly(context)(null);
        },
      };
}

/** The eruptions, loaded once, the first time the layer is on. */
function eruptionsLoad(context: FeatureContext<VolcanoesNeeds>) {
  return loadOnce<Volcanoes>({
    fetch: () => loadVolcanoes(`${context.base}data/volcanoes.json`, context.fetchJson),
    what: 'the eruptions',
    context,
  });
}

export function mountVolcanoes(context: FeatureContext<VolcanoesNeeds>): FeatureInstance {
  // The title of the card last shown: a summary that arrives late refreshes the volcano's card
  // only while it is the one open, not a method's card opened from it.
  let showing = '';
  const show = (content: MarkerCardContent): void => {
    showing = content.title;
    context.cards.show(content);
  };
  let details: VolcanoDetails | null = null;
  /**
   * A volcano's card, with how its eruptions were dated and, for radiocarbon, the curve; back from
   * a method's card, with its summary if that has loaded meanwhile.
   */
  const cardOf = (mark: VolcanoMark, known: VolcanoDetails | null): MarkerCardContent =>
    withDating(
      volcanoCard(mark, known),
      datingOf(context, mark, () => cardOf(mark, details)),
      show,
    );
  const marksOnGlobe = context.globe.addLayer(volcanoLayer);
  const volcanoesLoad = eruptionsLoad(context);
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly VolcanoMark[] = [];
  let detailsLoading = false;
  let shown: VolcanoMark | null = null;
  // The one method whose eruptions alone show (#1485); null for all.
  let dated: MethodId | null = null;
  // What was last drawn, so the moments of one year (many a second as time plays) cost nothing.
  let drawnFor = '';

  return {
    show(state) {
      const on = state.layers.has('volcanoes') && state.mode === 'globe' && state.ma === null;
      loadOn = on;
      dated = state.dated;
      const resting = context.timeline.travelling();
      const year = state.time.date.year;
      const key = `${String(on)}:${String(resting)}:${volcanoesLoad.status()}:${String(year)}:${dated ?? ''}`;
      if (key === drawnFor) return;
      drawnFor = key;
      if (!on || resting) {
        said = on ? RESTING : null;
        marks = [];
        marksOnGlobe.update(null);
        return;
      }
      const volcanoes = volcanoesLoad.value();
      if (volcanoes === null) {
        volcanoesLoad.want();
        said =
          volcanoesLoad.status() === 'failed'
            ? 'Could not load the eruptions.'
            : 'Loading the eruptions…';
        return;
      }
      marks = onlyDated(eruptionsNear(volcanoes, year), dated);
      marksOnGlobe.update(marks);
      said = volcanoesSaid(volcanoes, marks, year, dated);
    },
    pick(number) {
      const mark = marks.find((each) => String(each.volcano.number) === number);
      if (mark === undefined) return;
      shown = mark;
      show(cardOf(mark, details));
      if (details !== null || detailsLoading) return;
      detailsLoading = true;
      loadVolcanoDetails(`${context.base}data/volcano-details.json`, context.fetchJson).then(
        (loaded) => {
          details = loaded;
          // Its summary and photo, if its card is still the one open.
          if (shown !== null && context.cards.open() && showing === shown.volcano.name)
            show(cardOf(shown, loaded));
        },
        (error: unknown) => {
          detailsLoading = false;
          context.notify(`Could not load the volcano’s summary: ${errorMessage(error)}`);
        },
      );
    },
    unpick() {
      shown = null;
    },
    said: () => said,
    action: () => everyEruption(context, dated),
    load: () => volcanoesLoad.report(loadOn),
  };
}
