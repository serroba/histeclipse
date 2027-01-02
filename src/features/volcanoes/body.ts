/**
 * Volcanic eruptions near the year shown, the feature's body (#220): loaded the first time the
 * layer is on, as its front (`index.ts`) asks. A marker for each volcano that erupted near the year
 * shown (Smithsonian GVP). A tap flies to it, and it is told of in the corner of the view, with its
 * summary and photo once those load, the first time one is told of.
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
import type { ViewState } from '../../state/viewState';
import { loadOnce } from '../../state/loadOnce';
import { withDating, type Dating } from '../../ui/datingSteps';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { overEarth } from '../../ui/told/onEarth';
import { calibrateFor } from '../calibrate';
import { showOnly } from '../datedOnly';
import { RESTING, type FeatureContext, type FeatureInstance, type LayerAction } from '../feature';
import { onlyDated, volcanoDating, volcanoesSaid } from './dating';
import type { VolcanoesNeeds } from './needs';
import { volcanoLayer } from './volcanoLayer';
import './volcanoes.css';

/** How near a tap takes the camera, Earth radii from its centre: the volcano and the land round it. */
const NEAR = 1.06;

/** How a volcano's eruptions were dated, with the curve for its hemisphere and its card again. */
function datingOf(
  context: FeatureContext<VolcanoesNeeds>,
  mark: VolcanoMark,
  again: () => MarkerCardContent,
  rise: () => void,
): Dating {
  return {
    ...volcanoDating(mark),
    calibrate: calibrateFor(context, mark.point.latitude < 0),
    again,
    // From above, where the others are seen too.
    only: (method) => {
      showOnly(context)(method);
      rise();
    },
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

const idOf = ({ volcano }: VolcanoMark): string => String(volcano.number);

export function mountVolcanoes(context: FeatureContext<VolcanoesNeeds>): FeatureInstance {
  // The volcanoes' summaries and photos, loaded when the first is told of, and told when they come.
  const details = loadOnce<VolcanoDetails>({
    fetch: () => loadVolcanoDetails(`${context.base}data/volcano-details.json`, context.fetchJson),
    what: 'the volcano’s summary',
    retryInNotice: true,
    context: {
      ...context,
      refresh: () => {
        teller.again();
      },
    },
  });
  /** What is told of a volcano, with how its eruptions were dated and, for radiocarbon, the curve. */
  const cardOf = (mark: VolcanoMark): MarkerCardContent =>
    withDating(
      volcanoCard(mark, details.value()),
      datingOf(context, mark, () => cardOf(mark), teller.rise),
      teller.show,
    );
  const marksOnGlobe = context.globe.addLayer(volcanoLayer);
  const volcanoesLoad = eruptionsLoad(context);
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly VolcanoMark[] = [];
  let spots: readonly Spot[] = [];
  // The one method whose eruptions alone show (#1485); null for all.
  let dated: MethodId | null = null;
  // What was last drawn, so the moments of one year (many a second as time plays) cost nothing.
  let drawnFor = '';

  const teller = markerTeller('volcano', context, {
    card(id) {
      const mark = marks.find((each) => idOf(each) === id);
      if (mark === undefined) return null;
      details.want();
      return cardOf(mark);
    },
    near: () => NEAR,
    // What it is, and its eruption nearest the year shown.
    inSight: 2,
  });

  function mark(now: readonly VolcanoMark[] | null): void {
    marks = now ?? [];
    spots = marks.map((each) => ({ id: idOf(each), point: each.point }));
    marksOnGlobe.update(now);
  }

  function draw(state: ViewState, on: boolean): void {
    const resting = context.timeline.travelling();
    const year = state.time.date.year;
    const key = `${String(on)}:${String(resting)}:${volcanoesLoad.status()}:${String(year)}:${dated ?? ''}`;
    if (key === drawnFor) return;
    drawnFor = key;
    if (!on || resting) {
      said = on ? RESTING : null;
      mark(null);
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
    mark(onlyDated(eruptionsNear(volcanoes, year), dated));
    said = volcanoesSaid(volcanoes, marks, year, dated);
  }

  return {
    show(state) {
      loadOn = state.layers.has('volcanoes') && state.mode === 'globe' && state.ma === null;
      dated = state.dated;
      draw(state, loadOn);
      teller.keep(overEarth(state), spots);
    },
    pick: teller.go,
    said: () => said,
    action: () => everyEruption(context, dated),
    load: () => volcanoesLoad.report(loadOn),
  };
}
