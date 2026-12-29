/**
 * Impact craters and deposits as a feature (#380, #474, #909): loaded the first time the layer
 * is turned on, in either time; drawn where they lay at the moment shown; struck as deep time
 * runs past them; a crater's card, and a play of it.
 */

import {
  greatImpacts,
  loadImpacts,
  impactsAt,
  impactsText,
  placeThen,
  type Impact,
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
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { withDating } from '../../ui/datingSteps';
import { craterDating } from './dating';
import { onlyCratersText, onlyDatedCraters } from './datedOnly';
import { showOnly } from '../datedOnly';
import { whenItStruck } from '../../explore/related';
import { loadPictures, pictureFor, type Pictures } from '../../data/pictures';
import { errorMessage } from '../../util/errors';
import { loadOnce } from '../../state/loadOnce';
import { feature, RESTING, type FeatureContext, type FeatureInstance } from '../feature';
import {
  impactCard,
  impactPlay,
  impactsOn,
  impactsScale,
  pickedImpact,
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

const NEEDS = ['cards', 'timeline', 'deepTime', 'strikes', 'ownTime'] as const;
/** How long a strike is followed, ms: longer than the longest plays, on a slow device too. */
const FOLLOW_MS = 30_000;
type ImpactsContext = FeatureContext<(typeof NEEDS)[number]>;

/** From a crater (#731): the Earth when it struck, facing where the plates had it. */
function struckFrom(
  data: Impacts,
  impact: Impact,
  shownMa: number | null,
  deepTime: ImpactsContext['deepTime'],
): RelatedStep[] {
  const step = whenItStruck(impact.olderMa, impact.youngerMa, shownMa);
  const where = step === null ? null : placeThen(data, impact, step.ma);
  if (step === null || where === null) return [];
  return [
    {
      label: step.label,
      explain: step.explain,
      run: () => {
        deepTime.goTo(step.ma, 'impacts', where);
      },
    },
  ];
}

function mountImpacts(context: ImpactsContext): FeatureInstance {
  const globe = context.strikes;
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
  // The craters' photos (#1088), loaded the first time a card opens; the crater last tapped.
  let pictures: Pictures | null = null;
  let picturesAsked = false;
  let picked: Impact | null = null;
  // Whether the crater's card has opened a dating method's (#1485): photos coming leave it be.
  let aside = false;
  // The strikes still playing, by crater, and until when (ms): they follow their crater as the
  // plates carry it, deep time running on while they play.
  const following = new Map<string, { readonly playing: PlayingImpact; readonly until: number }>();
  function follow(name: string, playing: PlayingImpact): void {
    following.set(name, { playing, until: performance.now() + FOLLOW_MS });
  }
  // The strikes as deep time runs, held with it as the reader pauses; and the card's
  // illustration last played, which the shared keys pause and step (#807).
  const struck = heldStrikes();
  let illustration: PlayedImpact | null = null;
  playKeys.add(
    illustrationKeys(
      () => illustration,
      () => context.timeline.playing(),
    ),
  );

  // The craters, loaded the first time the layer is on (#762).
  const load = loadOnce<Impacts>({
    fetch: () => loadImpacts(`${context.base}data/impacts.json`, context.fetchJson),
    what: 'the impact craters',
    context,
  });
  let loadOn = false;

  function show(state: ViewState): ImpactsView {
    latest = state;
    const { ma } = state;
    const scale = impactsScale(state, context.timeline.oldest());
    const on = impactsOn(state, scale);
    loadOn = on;
    if (!on || (context.timeline.travelling() && ma === null)) {
      said = on ? RESTING : null;
      onGlobe.update(null);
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
      onGlobe.update(marks);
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
    onGlobe.update(shown.marks);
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
    const playing = context.timeline.playing();
    struck.sync(context.timeline.paused());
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

  /** A crater's card, with its photo and Wikipedia page once they have come (#1088). */
  function cardOf(data: Impacts, impact: Impact): MarkerCardContent {
    const shownMa = latest?.ma ?? null;
    // The card can stay open while the reader scrubs. Use the marker's map at Play.
    const locate = () => {
      const ma = placeMaFor(latest?.deepScale ?? 'all', latest?.ma ?? 0);
      const place = placeThen(data, impact, ma);
      if (place === null)
        context.notify(`No reconstructed position for ${impact.name} at this time.`);
      return place;
    };
    const card = impactCard(impact, locate, play);
    const photo = pictureFor(pictures, String(impact.id), `The ${impact.name} impact structure`);
    const content = {
      ...card,
      ...(photo.image === undefined ? {} : { image: photo.image }),
      links: [...card.links, ...photo.links],
      related: struckFrom(data, impact, shownMa, context.deepTime),
    };
    // How it was dated (#1485); back from a method's card, with its photo if it came meanwhile.
    return withDating(
      content,
      { ...craterDating(impact.name), again: () => cardOf(data, impact), only },
      (shown) => {
        aside = shown.title !== content.title;
        context.cards.show(shown);
      },
    );
  }

  function showCard(data: Impacts, impact: Impact): void {
    aside = false;
    context.cards.show(cardOf(data, impact));
  }

  /** Load the photos once; the card still open shows its photo when they come. */
  function askPictures(): void {
    if (picturesAsked) return;
    picturesAsked = true;
    loadPictures(`${context.base}data/impact-pictures.json`, context.fetchJson).then(
      (loaded) => {
        pictures = loaded;
        if (impacts !== null && picked !== null && !aside && context.cards.open())
          showCard(impacts, picked);
      },
      (error: unknown) => {
        picturesAsked = false;
        context.notify(`Could not load the craters’ photos: ${errorMessage(error)}`);
      },
    );
  }

  /** Play an impact at its place: turn the globe to it, come in close, and let it fall. */
  function play(spec: ImpactPlay): void {
    context.change((state) =>
      state.focus === 'earth' ? state : { ...state, focus: 'earth', on: null, view: 'free' },
    );
    globe.flyTo(spec.place);
    // How far out the view is now, read as the view is: no nearer than it already is. One that
    // reached the whole globe is watched from further out, its front crossing the globe (#1167).
    let distance = spec.worldwide > 0.5 ? 3.4 : 2.2;
    context.change((state) => {
      distance = spec.worldwide > 0.5 ? distance : Math.min(state.camera.distance, distance);
      return state;
    });
    globe.zoomTo(distance);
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
      show(state);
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
    pick(id) {
      const impact = pickedImpact(impacts, `impact:${id}`);
      if (impacts === null || impact === undefined) return;
      picked = impact;
      showCard(impacts, impact);
      askPictures();
    },
    unpick() {
      picked = null;
    },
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
  ],
  picks: 'impact',
  deepChip: IMPACTS_CHIP,
  // After the others' chips in deep time's bar, as it was.
  deepChipOrder: 1,
  mount: mountImpacts,
});
