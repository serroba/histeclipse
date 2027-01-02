/**
 * The snowball glaciations, the feature's body (#220, #1547): loaded the first time the layer is
 * on in deep time, as its front (`index.ts`) asks. Their places loaded and drawn near each
 * glaciation where the plates had them, a place flown to when tapped and told of in the corner of
 * the view, play easing near each glaciation's start and end as deep time runs past, and each glaciation's own clock (#1548),
 * handed over to as play reaches its start, or opened from a place's story.
 */

import { loadSnowballSites, type SnowballSites } from '../../data/snowball';
import type { SnowballModel } from '../../deepTime/sketch';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { onlyMoved, overEarth } from '../../ui/told/onEarth';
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

/** How near a tap takes the camera, Earth radii from its centre: its province, or its basin. */
const NEAR = 1.4;

const loading = (failed: boolean): string =>
  failed
    ? 'Could not load the snowball glaciations’ places.'
    : 'Loading the snowball glaciations’ places…';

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
  let spots: readonly Spot[] = [];
  // What was last shown: where the view alone has moved since, nothing is drawn again.
  let was: ViewState | null = null;
  const clocks = createSnowballClocks(context);
  // The snowball the reader has chosen, whose evidence is told.
  let chosen: SnowballModel = 'hard';

  /** What is told of a place, with its glaciation's clock to watch; the Makganyene has none. */
  function told(id: string): MarkerCardContent | null {
    const mark = pickedMark(marks, id);
    const data = load.value();
    if (mark === undefined || data === null || latest === null) return null;
    if (mark.kind === 'makganyene') return makganyeneCard();
    return {
      ...snowballCard(mark, platesFact(data, mark.site, latest), chosen),
      action: {
        label: 'Watch it in its own time',
        run: () => {
          teller.leave();
          clocks.watch(data, mark.glaciation.id);
        },
      },
    };
  }
  const teller = markerTeller('snowball', context, {
    card: told,
    near: () => NEAR,
    // Where this is, and when it was.
    inSight: 2,
  });

  function draw(state: ViewState): void {
    loadOn = snowballOn(state);
    ice.update(loadOn ? playedIce(state) : null);
    latest = state.ma;
    chosen = state.snowball;
    clocks.choose(chosen);
    if (!loadOn || state.ma === null) {
      clocks.played(null, null);
      teller.unask();
      said = null;
      [marks, spots] = [[], []];
      onGlobe.update(null);
      return;
    }
    const data = load.value();
    if (data === null) {
      load.want();
      said = loading(load.status() === 'failed');
      return;
    }
    marks = snowballMarks(data, state.ma);
    spots = marks.map(({ site, point }) => ({ id: site.id, point }));
    onGlobe.update(marks);
    said = snowballText(marks);
    clocks.played(data, state.ma);
  }

  return {
    show(state) {
      if (!onlyMoved(was, state)) draw(state);
      was = state;
      // A clock has the view.
      const at = context.ownTime.watching() ? null : overEarth(state);
      teller.keep(at, spots, context.timeline.playing());
    },
    pick: teller.ask,
    unpick: teller.unask,
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near each glaciation's start and end while the layer is on.
    finds: (state) => (state.layers.has('snowball') ? snowballMoments() : []),
    // And slows through each, so it can be watched as it passes (#1566).
    spans: (state) => (state.layers.has('snowball') ? snowballSpans() : []),
  };
}
