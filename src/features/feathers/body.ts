/**
 * Feathered animals, the feature's body (#1575): loaded the first time the layer is on in deep
 * time, as its front (`index.ts`) asks. The finds' places loaded once and marked near when each
 * lived where the plates had them, a find's card when tapped, and play easing near each find;
 * and "How feathers evolved", the figure in deep time's bar above the slider (`figure.ts`).
 */

import { loadFeatherSites, type FeatherSites } from '../../data/feathers';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import { createFeatherFigure, type FeatherFigure } from './figure';
import { featherMarksLayer } from './marksLayer';
import {
  featherCard,
  findAges,
  findCard,
  featherMarks,
  featherMoments,
  feathersOn,
  feathersText,
  pickedMark,
  type FeatherMark,
} from './view';

import type { FeathersNeeds } from './needs';

export function mountFeathers(context: FeatureContext<FeathersNeeds>): FeatureInstance {
  const onGlobe = context.globe.addLayer(featherMarksLayer);
  const load = loadOnce<FeatherSites>({
    fetch: () => loadFeatherSites(`${context.base}data/feathers.json`, context.fetchJson),
    what: 'the feathered finds’ places',
    context,
  });
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly FeatherMark[] = [];
  // A find a link or search opened before its mark was drawn: its card opens once it is.
  let pending: string | null = null;
  // Made the first time it shows; each find's age once the places are in.
  let figure: FeatherFigure | null = null;
  let ages: ReadonlyMap<string, number> = new Map();
  let agesOf: FeatherSites | null = null;

  /** A find's card: whether it opened. */
  function openCard(id: string): boolean {
    const mark = pickedMark(marks, id);
    if (mark === undefined) return false;
    context.cards.show(featherCard(mark.find, mark.site));
    return true;
  }

  return {
    show(state) {
      const on = feathersOn(state);
      loadOn = on;
      if (!on || state.ma === null) {
        pending = null;
        said = null;
        marks = [];
        onGlobe.update(null);
        figure?.update(null);
        return;
      }
      const data = load.value();
      figure ??= createFeatherFigure(context.deepTime.chartSlot, (id) => {
        const card = agesOf === null ? null : findCard(agesOf, id);
        if (card !== null) context.cards.show(card);
      });
      if (data !== null && data !== agesOf) {
        agesOf = data;
        ages = findAges(data);
      }
      figure.update({ ma: state.ma, ages });
      if (data === null) {
        load.want();
        said =
          load.status() === 'failed'
            ? 'Could not load the feathered finds’ places.'
            : 'Loading the feathered finds’ places…';
        return;
      }
      marks = featherMarks(data, state.ma);
      onGlobe.update(marks);
      said = feathersText(marks);
      if (pending !== null && openCard(pending)) pending = null;
    },
    pick(id) {
      pending = openCard(id) ? null : id;
    },
    unpick() {
      pending = null;
    },
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near each find while the layer is on, once their ages are in.
    finds: (state) => {
      const data = load.value();
      return state.layers.has('feathers') && data !== null ? featherMoments(data) : [];
    },
  };
}
