/**
 * Impact craters and deposits as a feature (#380, #474, #909): loaded the first time the layer
 * is turned on, in either time; drawn where they lay at the moment shown; struck as deep time
 * runs past them; a crater flown to and told of in the corner of the view (`craterTold.ts`), and a
 * play of it.
 */

import {
  greatImpacts,
  loadImpacts,
  impactsAt,
  impactsText,
  type ImpactMark,
  type Impacts,
  type ImpactsMode,
} from '../../data/impacts';
import { impactLayer } from './impactLayer';
import type { PlayedImpact, PlayingImpact } from '../../globe/heldStrikes';
import { playKeys } from '../../ui/playKeys';
import { illustrationKeys } from './illustrationKeys';
import { heldStrikes } from '../../globe/heldStrikes';
import type { EarthPart } from '../../globe/earthParts';
import { STRIKE_GROUND_PART } from './strikeGroundPart';
import { strikeEvent } from './strikeEvent';
import { strikePhasesOf } from './strikePhases';
import type { ViewState } from '../../state/viewState';
import { IMPACTS_CHIP, impactsChip, type ImpactsView } from './chip';
import type { Spot } from '../../ui/told/markers';
import { movesOverEarth, onlyMoved, overEarth } from '../../ui/told/onEarth';
import { craterTeller } from './craterTold';
import { onlyCratersText, onlyDatedCraters } from './datedOnly';
import { showOnly } from '../datedOnly';
import { loadOnce } from '../../state/loadOnce';
import { feature, RESTING, type FeatureInstance } from '../feature';
import { NEEDS, type ImpactsContext } from './needs';
import {
  impactPlay,
  impactsOn,
  impactsScale,
  placeMaFor,
  sinceYear,
  strikePlaces,
  strikesToPlay,
  struckList,
  type ImpactPlay,
} from './view';

// What Extinctions watches the end-Cretaceous with (#1191).
export { strikeEvent } from './strikeEvent';
export { strikePhasesOf } from './strikePhases';
export { impactPlay } from './view';

/** The impacts' parts of the Earth shader: the ground round a strike watched in its own time. */
export const IMPACT_EARTH_PARTS: readonly EarthPart[] = [STRIKE_GROUND_PART];

/** How long a strike is followed, ms: longer than the longest plays, on a slow device too. */
const FOLLOW_MS = 30_000;

function mountImpacts(context: ImpactsContext): FeatureInstance {
  const { strikes: globe, timeline } = context;
  const only = showOnly(context);
  const onGlobe = context.globe.addLayer(impactLayer);
  // The view last shown: what a crater tapped is read against.
  let latest: ViewState | null = null;
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let impacts: Impacts | null = null;
  let said: string | null = null;
  let mode: ImpactsMode = 'around';
  // Where deep time was in the frame before, while it plays.
  let strikeFrom: number | null = null;
  // The strikes still playing, by crater, and until when (ms): they follow their crater as the
  // plates carry it, deep time running on while they play.
  const following = new Map<string, { readonly playing: PlayingImpact; readonly until: number }>();
  function follow(name: string, playing: PlayingImpact): void {
    following.set(name, { playing, until: performance.now() + FOLLOW_MS });
  }
  // The strikes as deep time runs, held with it as the reader pauses; and the
  // illustration last played from a crater's story, which the shared keys pause and step (#807).
  const struck = heldStrikes();
  let illustration: PlayedImpact | null = null;
  playKeys.add(
    illustrationKeys(
      () => illustration,
      () => timeline.playing(),
    ),
  );

  // The craters, loaded the first time the layer is on (#762).
  const load = loadOnce<Impacts>({
    fetch: () => loadImpacts(`${context.base}data/impacts.json`, context.fetchJson),
    what: 'the impact craters',
    context,
  });
  let loadOn = false;
  let spots: readonly Spot[] = [];
  const teller = craterTeller(context, { data: () => impacts, latest: () => latest, play });
  // What is drawn for, besides the state: with the same, the view moving over it changes nothing.
  const besides = () =>
    [load.status(), mode, String(timeline.playing()), String(timeline.paused())].join(' ');
  let drawnFor = '';

  function mark(marks: readonly ImpactMark[] | null): void {
    spots = (marks ?? []).map(({ impact, point }) => ({ id: String(impact.id), point }));
    onGlobe.update(marks);
  }

  /** The craters drawn for the view, and one of them told of while the view is at it. */
  function show(state: ViewState): ImpactsView {
    const view = draw(state);
    drawnFor = besides();
    teller.keep(overEarth(state), spots, timeline.playing());
    return view;
  }

  /** As the view alone moves: what is drawn stays as it is. */
  function moved(state: ViewState): boolean {
    if (!onlyMoved(latest, state) || drawnFor !== besides()) return false;
    latest = state;
    teller.keep(overEarth(state), spots, timeline.playing());
    return true;
  }

  function draw(state: ViewState): ImpactsView {
    latest = state;
    const { ma } = state;
    const scale = impactsScale(state, timeline.oldest());
    const on = impactsOn(state, scale);
    loadOn = on;
    if (!on || (timeline.travelling() && ma === null)) {
      said = on ? RESTING : null;
      mark(null);
      return { on: false };
    }
    impacts = load.value();
    if (impacts === null) {
      load.want();
      said =
        load.status() === 'failed'
          ? 'Could not load the impact craters.'
          : 'Loading the impact craters…';
      return { on: true, text: null, mode };
    }
    // With one dating method picked, only the craters it dated (#1485).
    const { dated } = state;
    if (ma === null) {
      const { marks } = onlyDatedCraters(
        impacts,
        impactsAt(impacts, sinceYear(state), true),
        dated,
        only,
      );
      mark(marks);
      said = impactsText(impacts, marks, null);
      if (dated !== null) said = `${said} ${onlyCratersText(impacts, dated)}`;
      return { on: true, text: said, mode };
    }
    const placeMa = placeMaFor(scale, ma);
    const shown = onlyDatedCraters(
      impacts,
      impactsAt(impacts, ma, false, placeMa, mode),
      dated,
      only,
    );
    mark(shown.marks);
    strikeAsItPasses(state, impacts, ma, placeMa);
    followStrikes(impacts, placeMa);
    said = null;
    return {
      on: true,
      text: impactsText(impacts, shown.marks, ma, mode),
      mode,
      only: shown.note,
    };
  }

  // As deep time plays, each crater strikes when the time passes it (#242, #314): several at
  // once, only on the side of the globe in view, and never for a reader who asks for less motion.
  function strikeAsItPasses(state: ViewState, data: Impacts, ma: number, placeMa: number): void {
    const from = strikeFrom;
    const playing = timeline.playing();
    struck.sync(timeline.paused());
    strikeFrom = playing ? ma : null;
    if (from === null || !playing || lessMotion.matches || state.focus !== 'earth') return;
    for (const { impact, place } of strikesToPlay(data, from, ma, placeMa, state.camera.target)) {
      globe.on.dataset['strikes'] = struckList(globe.on.dataset['strikes'], impact.name);
      const spec = impactPlay(impact.name, place, impact.diameterKm ?? 0);
      const phases = strikePhasesOf(impact.name);
      // One watched in its own time (#1174, #1191): at Slow, deep time hands over to its clock;
      // faster, it strikes as the others do, and the clock is offered for a while. Once open or
      // offered by another layer (Extinctions), it is left to that.
      const handed = phases === null ? null : context.ownTime.arrive(strikeEvent(spec, phases), ma);
      if (handed === 'clock' || handed === 'already') continue;
      follow(impact.name, struck.add(globe.playImpact(spec)));
    }
  }

  /** Carry each strike still playing to where the plates have its crater now. */
  function followStrikes(data: Impacts, placeMa: number): void {
    const now = performance.now();
    for (const [name, { until }] of following) if (now > until) following.delete(name);
    if (following.size === 0) return;
    for (const { impact, place } of strikePlaces(data, following.keys(), placeMa)) {
      following.get(impact.name)?.playing.moveTo(place);
    }
  }

  /**
   * Play an impact at its place: back from it, far enough to see it come, and let it fall. One
   * that reached the whole globe is watched from further out, its front crossing it (#1167).
   */
  function play(spec: ImpactPlay): void {
    context.change((state) =>
      state.focus === 'earth' ? state : { ...state, focus: 'earth', on: null, view: 'free' },
    );
    globe.flyTo(spec.place);
    globe.zoomTo(spec.worldwide > 0.5 ? 3.4 : 2.2);
    const phases = strikePhasesOf(spec.key);
    // Once the globe has turned to it: in its own time, where the clock tells it (#1173).
    window.setTimeout(() => {
      if (phases === null) {
        illustration = globe.playImpact(spec);
        follow(spec.key, illustration);
        return;
      }
      context.ownTime.watch(strikeEvent(spec, phases), latest?.ma ?? null);
    }, 1000);
  }

  return {
    show(state) {
      if (!moved(state)) show(state);
    },
    // Its chip in deep time's bar, drawing the craters for the view.
    deep: (state, moment) =>
      moment === null
        ? null
        : impactsChip(show(state), moment.scale, (next) => {
            mode = next;
            context.refresh();
          }),
    said: () => said,
    load: () => load.report(loadOn),
    // Play eases near the great impacts while the layer is on (#1077).
    finds: (state) =>
      impacts === null || !state.layers.has('impacts') ? [] : greatImpacts(impacts),
    pick: teller.go,
    // What the Layers panel offers under the layer: every crater again, while one dating
    // method's show (#1485); else the craters' paths through time, in 3D.
    action: () =>
      (latest?.dated ?? null) === null
        ? {
            label: 'Their paths through time, in 3D',
            run: () => {
              context.change((state) => ({ ...state, craters: 'all' }));
            },
          }
        : {
            label: 'Show every crater again',
            run: () => {
              only(null);
            },
          },
  };
}

export const impactsFeature = feature({
  id: 'impacts',
  needs: NEEDS,
  watches: (state) => [
    state.layers,
    state.mode,
    state.ma,
    state.deepScale,
    state.focus,
    state.dated,
    // While on, where the view is: one come near to is told of.
    state.layers.has('impacts') ? movesOverEarth(state) : null,
  ],
  picks: 'impact',
  deepChip: IMPACTS_CHIP,
  // After the others' chips in deep time's bar, as it was.
  deepChipOrder: 1,
  mount: mountImpacts,
});
