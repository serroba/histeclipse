/**
 * The snowball glaciations, the feature's body (#220, #1547): loaded the first time the layer is
 * on in deep time, as its front (`index.ts`) asks. Their places loaded and drawn near each
 * glaciation where the plates had them, a place's card when tapped, play easing near each
 * glaciation's start and end as deep time runs past, and each glaciation's own clock (#1548),
 * handed over to as play reaches its start, or opened from a card.
 */

import { loadSnowballSites, type SnowballSites } from '../../data/snowball';
import type { SnowballModel } from '../../deepTime/sketch';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import type { SnowballNeeds } from './needs';
import { createSnowballClocks } from './clocks';
import { makganyeneCard } from './makganyene';
import { iceLayerFor } from './iceLayer';
import { snowballLayer } from './snowballLayer';
import {
  pickedMark,
  playedIce,
  platesFact,
  snowballCard,
  snowballMarks,
  snowballMoments,
  snowballSpans,
  snowballOn,
  snowballText,
  type DrawnMark,
} from './view';

export function mountSnowball(context: FeatureContext<SnowballNeeds>): FeatureInstance {
  const onGlobe = context.globe.addLayer(snowballLayer);
  // The ice deep time passes through, its skin to zoom into (#1573).
  const ice = context.globe.addLayer(iceLayerFor('snowballPlayIce', context.base));
  const load = loadOnce<SnowballSites>({
    fetch: () => loadSnowballSites(`${context.base}data/snowball.json`, context.fetchJson),
    what: 'the snowball glaciations’ places',
    context,
  });
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly DrawnMark[] = [];
  let latest: number | null = null;
  // A place a passage opened before its mark was drawn: its card opens once it is.
  let pending: string | null = null;
  const clocks = createSnowballClocks(context);
  // The snowball the reader has chosen, whose evidence a card says.
  let chosen: SnowballModel = 'hard';

  /**
   * A place's card, with its glaciation's clock to watch; the Makganyene's, with none: whether it
   * opened.
   */
  function openCard(id: string): boolean {
    const mark = pickedMark(marks, id);
    const data = load.value();
    if (mark === undefined || data === null || latest === null) return false;
    if (mark.kind === 'makganyene') {
      context.cards.show(makganyeneCard());
      return true;
    }
    const card = snowballCard(mark, platesFact(data, mark.site, latest), chosen);
    context.cards.show({
      ...card,
      action: {
        label: 'Watch it in its own time',
        run: () => {
          clocks.watch(data, mark.glaciation.id);
        },
      },
    });
    return true;
  }

  return {
    show(state) {
      const on = snowballOn(state);
      loadOn = on;
      ice.update(on ? playedIce(state) : null);
      latest = state.ma;
      chosen = state.snowball;
      clocks.choose(chosen);
      if (!on || state.ma === null) {
        clocks.played(null, null);
        pending = null;
        said = null;
        marks = [];
        onGlobe.update(null);
        return;
      }
      const data = load.value();
      if (data === null) {
        load.want();
        said =
          load.status() === 'failed'
            ? 'Could not load the snowball glaciations’ places.'
            : 'Loading the snowball glaciations’ places…';
        return;
      }
      marks = snowballMarks(data, state.ma);
      onGlobe.update(marks);
      said = snowballText(marks);
      clocks.played(data, state.ma);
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
    // Play eases near each glaciation's start and end while the layer is on.
    finds: (state) => (state.layers.has('snowball') ? snowballMoments() : []),
    // And slows through each, so it can be watched as it passes (#1566).
    spans: (state) => (state.layers.has('snowball') ? snowballSpans() : []),
  };
}
