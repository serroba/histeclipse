/**
 * The great mass extinctions, the feature's body (#220): loaded the first time the layer is on in
 * deep time, as its front (`index.ts`) asks. Their places loaded and drawn near each extinction
 * where the plates had them, a place's card when tapped, play easing near each as deep time runs
 * past, and each extinction's own clock handed over to as play reaches it.
 */

import { loadExtinctionSites, type ExtinctionSites } from '../../data/extinctions';
import { CHICXULUB } from '../../explore/destinations';
import { strikeMoment } from '../../deepTime/strikeClock';
import { loadOnce } from '../../state/loadOnce';
import type { FeatureContext, FeatureInstance } from '../feature';
import { extinctionLayer } from './extinctionLayer';
import { createFollow } from './follow';
import { ownTimeOf } from './ownTimeEvents';
import {
  extinctionCard,
  extinctionMarks,
  extinctionMoments,
  extinctionsOn,
  extinctionsPassed,
  extinctionsText,
  pickedMark,
  platesFact,
  type ExtinctionMark,
} from './view';

import type { ExtinctionsNeeds } from './needs';

function present(
  context: FeatureContext<ExtinctionsNeeds>,
  data: ExtinctionSites,
  mark: ExtinctionMark,
  at: { ma: number; onTimeline: boolean; play: boolean; pausedAt: number | undefined },
) {
  const event = ownTimeOf(data, mark.extinction.id, at.ma);
  const watch =
    event === null
      ? null
      : () => {
          context.ownTime.watch(
            at.onTimeline
              ? {
                  ...event,
                  onTimeline: true,
                  title: 'Chicxulub impact',
                  ...(at.pausedAt === undefined ? {} : { pausedAt: at.pausedAt }),
                }
              : event,
            at.ma,
          );
        };
  if (at.play && watch) {
    watch();
    return;
  }
  const card = extinctionCard(mark, watch, platesFact(data, mark.site, mark.extinction));
  if (at.onTimeline && context.cards.evidence) context.cards.evidence(card);
  else context.cards.show(card);
}

export function mountExtinctions(context: FeatureContext<ExtinctionsNeeds>): FeatureInstance {
  const onGlobe = context.globe.addLayer(extinctionLayer);
  const load = loadOnce<ExtinctionSites>({
    fetch: () => loadExtinctionSites(`${context.base}data/extinctions.json`, context.fetchJson),
    what: 'the extinctions’ places',
    context,
  });
  let loadOn = false;
  let said: string | null = null;
  let marks: readonly ExtinctionMark[] = [];
  let latest: number | null = null;
  let onTimeline = false;
  // Where deep time was in the frame before, while it plays.
  let from: number | null = null;
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // The globe turned to the extinction deep time is near (#1266).
  const follow = createFollow(context.strikes, () => context.ownTime.watching());
  // A place a passage opened before its mark was drawn (#1233): its card opens once it is.
  let pending: string | null = null;

  /** A place's card, or a visitor asking to watch directly from the globe. */
  function openPlace(id: string): boolean {
    const pausedAt = id.startsWith('paused:') ? Number(id.slice('paused:'.length)) : undefined;
    if (pausedAt !== undefined && (!onTimeline || !strikeMoment(pausedAt))) return false;
    const play = pausedAt !== undefined || id.startsWith('watch:');
    const site = pausedAt !== undefined ? 'chicxulub' : id.replace(/^watch:/, '');
    const mark = pickedMark(marks, site);
    const data = load.value();
    if (mark === undefined || data === null || latest === null) return false;
    pending = null;
    present(context, data, mark, { ma: latest, onTimeline, play, pausedAt });
    return true;
  }

  /**
   * As deep time plays past an extinction that can be watched in its own time, it hands over to
   * its clock at Slow and offers it faster (#1191), once though Impacts reaches it too.
   */
  function handOver(data: ExtinctionSites, ma: number): void {
    const before = from;
    from = context.timeline.playing() ? ma : null;
    if (before === null || from === null || lessMotion.matches) return;
    for (const extinction of extinctionsPassed(before, ma)) {
      const event = ownTimeOf(data, extinction.id, ma);
      if (event !== null) context.ownTime.arrive(event, ma);
    }
  }

  return {
    show(state) {
      const on = extinctionsOn(state);
      loadOn = on;
      latest = state.ma;
      onTimeline = state.explore === CHICXULUB.id && state.ma === 66;
      if (!on || state.ma === null) {
        from = null;
        pending = null;
        said = null;
        marks = [];
        onGlobe.update(null);
        follow.end();
        return;
      }
      const data = load.value();
      if (data === null) {
        load.want();
        said =
          load.status() === 'failed'
            ? 'Could not load the extinctions’ places.'
            : 'Loading the extinctions’ places…';
        return;
      }
      marks = extinctionMarks(data, state.ma);
      onGlobe.update(marks);
      said = extinctionsText(marks);
      handOver(data, state.ma);
      if (pending !== null) openPlace(pending);
      // A restored clock has its own camera. Let it claim the view before the default flight.
      if (!lessMotion.matches) follow.at(marks);
    },
    pick(id) {
      pending = openPlace(id) ? null : id;
    },
    unpick() {
      pending = null;
    },
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near each extinction while the layer is on (#1077).
    finds: (state) => (state.layers.has('extinctions') ? extinctionMoments() : []),
  };
}
