/**
 * The great mass extinctions, the feature's body (#220): loaded the first time the layer is on in
 * deep time, as its front (`index.ts`) asks. Their places loaded and drawn near each extinction
 * where the plates had them, a place flown to when tapped and told of in the corner, play easing
 * near each as deep time runs past, and each extinction's own clock handed over to as play
 * reaches it.
 */

import { loadExtinctionSites, type ExtinctionSites } from '../../data/extinctions';
import { CHICXULUB } from '../../explore/destinations';
import { strikeMoment } from '../../deepTime/strikeClock';
import { loadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import type { MarkerCardContent } from '../../ui/markerCard';
import { markerTeller, type Spot } from '../../ui/told/markers';
import { onlyMoved, overEarth } from '../../ui/told/onEarth';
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

/** How near a tap takes the camera, Earth radii from its centre: a whole province of lava, */
const PROVINCE = 1.6;
/** or the crater, or a place where it is read in the rocks. */
const PLACE = 1.25;

const nearTo = (mark: ExtinctionMark | undefined): number =>
  mark?.site.role === 'cause' && mark.site.id !== 'chicxulub' ? PROVINCE : PLACE;

/** Whether the view is as near as a place is told of from. */
const nearGround = (state: ViewState): boolean =>
  (overEarth(state)?.distance ?? Infinity) <= PROVINCE;

/** A place to watch at once, and not to be told of: from a moment paused at, or from the start. */
function watched(id: string): { readonly site: string; readonly pausedAt?: number } | null {
  if (id.startsWith('paused:'))
    return { site: 'chicxulub', pausedAt: Number(id.slice('paused:'.length)) };
  return id.startsWith('watch:') ? { site: id.slice('watch:'.length) } : null;
}

/** What is shown now: the places marked, deep time, and whether the impact's journey has it. */
interface Now {
  marks: readonly ExtinctionMark[];
  spots: readonly Spot[];
  ma: number | null;
  onTimeline: boolean;
}

/** What is told of each place marked now, and its extinction's own clock to watch. */
function tellPlaces(
  context: FeatureContext<ExtinctionsNeeds>,
  now: Readonly<Now>,
  places: () => ExtinctionSites | null,
) {
  // A place asked for before its mark was drawn (#1233): it is gone to once it is.
  let pending: string | null = null;

  /** Opens an extinction's own clock, on the timeline of the journey that leads there or off it. */
  function watcher(
    data: ExtinctionSites,
    { extinction }: ExtinctionMark,
    ma: number,
    pausedAt?: number,
  ): (() => void) | null {
    const event = ownTimeOf(data, extinction.id, ma);
    if (event === null) return null;
    const paused = pausedAt === undefined ? {} : { pausedAt };
    const journeys = now.onTimeline
      ? { ...event, onTimeline: true, title: 'Chicxulub impact', ...paused }
      : event;
    return () => {
      teller.leave();
      context.ownTime.watch(journeys, ma);
    };
  }

  /** What is told of a place marked now. */
  function told(id: string): MarkerCardContent | null {
    const mark = pickedMark(now.marks, id);
    const data = places();
    if (mark === undefined || data === null || now.ma === null) return null;
    const plates = platesFact(data, mark.site, mark.extinction);
    return extinctionCard(mark, watcher(data, mark, now.ma), plates);
  }
  const teller = markerTeller('extinction', context, {
    card: told,
    near: (id) => nearTo(pickedMark(now.marks, id)),
    // Where this is, and when it was.
    inSight: 2,
  });

  /** Goes to a place, or watches its extinction at once: whether it is marked now. */
  function openPlace(id: string): boolean {
    const watch = watched(id);
    const pausedAt = watch?.pausedAt;
    if (pausedAt !== undefined && (!now.onTimeline || !strikeMoment(pausedAt))) return false;
    const site = watch?.site ?? id;
    const mark = pickedMark(now.marks, site);
    const data = places();
    const content = told(site);
    if (mark === undefined || data === null || now.ma === null || content === null) return false;
    pending = null;
    const play = watch === null ? null : watcher(data, mark, now.ma, pausedAt);
    if (play !== null) play();
    else if (now.onTimeline && context.cards.evidence) context.cards.evidence(content);
    else teller.ask(site);
    return true;
  }

  function unpick(): void {
    pending = null;
    teller.unask();
  }
  return {
    ...teller,
    pick: (id: string): void => {
      unpick();
      if (!openPlace(id)) pending = id;
    },
    unpick,
    /** Goes to a place asked for before, now that it is marked: whether it has the view. */
    drawn: () => pending !== null && openPlace(pending),
  };
}

/**
 * As deep time plays past an extinction that can be watched in its own time, it hands over to
 * its clock at Slow and offers it faster (#1191), once though Impacts reaches it too.
 */
function handsOver(context: FeatureContext<ExtinctionsNeeds>, still: () => boolean) {
  // Where deep time was in the frame before, while it plays.
  let from: number | null = null;
  return (data: ExtinctionSites | null, ma: number | null): void => {
    const before = from;
    from = data !== null && context.timeline.playing() ? ma : null;
    if (data === null || ma === null || before === null || from === null || still()) return;
    for (const extinction of extinctionsPassed(before, ma)) {
      const event = ownTimeOf(data, extinction.id, ma);
      if (event !== null) context.ownTime.arrive(event, ma);
    }
  };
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
  const now: Now = { marks: [], spots: [], ma: null, onTimeline: false };
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  // The globe turned to the extinction deep time is near (#1266).
  const follow = createFollow(context.strikes, () => context.ownTime.watching());
  const places = tellPlaces(context, now, () => load.value());
  const handOver = handsOver(context, () => lessMotion.matches);
  // What was last shown: where the view alone has moved since, nothing is drawn again.
  let was: ViewState | null = null;

  function clear(): void {
    handOver(null, null);
    places.unpick();
    said = null;
    [now.marks, now.spots] = [[], []];
    onGlobe.update(null);
    follow.end();
  }

  function draw(state: ViewState): void {
    loadOn = extinctionsOn(state);
    now.ma = state.ma;
    now.onTimeline = state.explore === CHICXULUB.id && state.ma === 66;
    if (!loadOn || state.ma === null) {
      clear();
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
    now.marks = extinctionMarks(data, state.ma);
    now.spots = now.marks.map(({ site, point }) => ({ id: site.id, point }));
    onGlobe.update(now.marks);
    said = extinctionsText(now.marks);
    handOver(data, state.ma);
    // A restored clock has its own camera. Let it claim the view before the default flight. A
    // place gone to has the view too, and one the reader is already at, as from a link.
    const going = places.drawn();
    const there = places.told() !== null || (!context.timeline.playing() && nearGround(state));
    if (!going && !there && !lessMotion.matches) follow.at(now.marks);
  }

  return {
    show(state) {
      if (!onlyMoved(was, state)) draw(state);
      was = state;
      // A journey tells of the impact itself, and a clock has the view.
      const theirs = now.onTimeline || context.ownTime.watching();
      places.keep(theirs ? null : overEarth(state), now.spots, context.timeline.playing());
    },
    pick: places.pick,
    unpick: places.unpick,
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near each extinction while the layer is on (#1077).
    finds: (state) => (state.layers.has('extinctions') ? extinctionMoments() : []),
  };
}
