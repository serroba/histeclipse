/**
 * Sagittarius A* close up (the black hole's card leads here): the view gone in to it
 * (`centre=sgra`), drawn by `centreLayer.ts`, the stars round it moving a year a second from the
 * moment shown, so S2 goes round in 16 seconds; flown to, and its card opened, when gone in to.
 * The stars' orbits are fetched once, the first time they are wanted.
 */

import { cameraAlong } from './galaxyViews';
import { yearOf } from '../../astro/starOrbits';
import { loadSStars, type SStars } from '../../data/sStars';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import { animationLoop, type AnimationScheduler } from '../../util/animationLoop';
import type { FeatureContext } from '../feature';
import { centreCard, type CentreGoes } from './centreCard';
import { centreLayer } from './centreLayer';

type Triple = readonly [number, number, number];

/** Years a second the stars move by. */
const YEARS_PER_SECOND = 1;

/** Light-years in an AU. */
const LY_PER_AU = 1 / 63_241.077;

/**
 * Where the camera stands to see the stars go round: 5,000 AU out, about as far as the nearer
 * stars' orbits reach, on Earth's side, raised 35° towards the sky's north, so the orbits are seen
 * much as the telescopes see them, but with depth.
 */
export function centreVantage(): GlobeCamera {
  // Earth's side is the way back along the line of sight: −away, J2000 (`starOrbits.skyAxes`).
  const [ra, dec] = [(266.416_837 * Math.PI) / 180, (-29.007_811 * Math.PI) / 180];
  const back: Triple = [
    -Math.cos(dec) * Math.cos(ra),
    -Math.cos(dec) * Math.sin(ra),
    -Math.sin(dec),
  ];
  const north: Triple = [
    -Math.sin(dec) * Math.cos(ra),
    -Math.sin(dec) * Math.sin(ra),
    Math.cos(dec),
  ];
  const [c, s] = [Math.cos((35 * Math.PI) / 180), Math.sin((35 * Math.PI) / 180)];
  const direction: Triple = [
    back[0] * c + north[0] * s,
    back[1] * c + north[1] * s,
    back[2] * c + north[2] * s,
  ];
  const identity = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ] as const;
  return cameraAlong(direction, 5000 * LY_PER_AU, identity);
}

/** Whether a view is gone in to the black hole: on the globe, today. */
function centreOn(state: ViewState): boolean {
  return state.centre !== null && state.mode === 'globe' && (state.ma ?? 0) === 0;
}

/** The black hole's part of the feature. */
export interface CentreView {
  /** Show it, if the view is gone in to it; `first` for the page's first view, not flown to. */
  show(state: ViewState, jdTT: number, sunKm: Triple, first: boolean): void;
  /** A star's name tapped: the card again. */
  pick(): void;
}

/** Going in to the black hole: from Earth, today, on the globe, the camera free. */
export function goInside(context: Pick<FeatureContext, 'change'>): () => void {
  return () => {
    context.change((state) => ({
      ...state,
      mode: 'globe',
      focus: 'earth',
      view: 'free',
      ma: null,
      on: null,
      centre: 'sgra',
    }));
  };
}

/** The stars' orbits, fetched the first time they are wanted; null if they cannot be had. */
function orbitsOnce(context: Pick<FeatureContext, 'base' | 'fetchJson'>) {
  let orbits: Promise<SStars | null> | null = null;
  return () =>
    (orbits ??= loadSStars(`${context.base}data/s-stars.json`, context.fetchJson).catch(
      () => null,
    ));
}

export function centreView(
  context: FeatureContext<'cards' | 'camera'>,
  scheduler?: AnimationScheduler,
): CentreView {
  const layer = context.globe.addLayer(centreLayer);
  const orbits = orbitsOnce(context);
  let stars: SStars | null = null;
  // The moment shown, the years played on from it, and whether they are playing.
  let shown: { year: number; sunKm: Triple } | null = null;
  let played = 0;
  let playing = true;
  let flown = false;
  const draw = () => {
    if (shown !== null && stars !== null) {
      layer.update({ stars, year: shown.year + played, sunKm: shown.sunKm });
    }
  };
  const loop = animationLoop(
    (seconds) => {
      played += seconds * YEARS_PER_SECOND;
      draw();
    },
    0,
    scheduler,
  );
  const goes: CentreGoes = {
    closer: () => {
      const to = centreVantage();
      context.change((state) => ({ ...state, camera: to }));
      context.camera.setCamera(to);
    },
    play: () => {
      playing = !playing;
      if (playing) loop.start();
      else loop.stop();
      context.cards.show(centreCard(goes, playing));
    },
    leave: () => {
      context.change((state) => ({ ...state, centre: null }));
    },
  };
  return {
    show(state, jdTT, sunKm, first) {
      if (!centreOn(state)) {
        shown = null;
        played = 0;
        flown = false;
        loop.stop();
        layer.update(null);
        return;
      }
      // A new moment shown starts the years played from it again.
      const year = yearOf(jdTT);
      if (shown?.year !== year) played = 0;
      shown = { year, sunKm };
      if (stars !== null) {
        draw();
        if (playing) loop.start();
        return;
      }
      void orbits().then((found) => {
        if (shown === null) return;
        if (found === null) {
          context.notify('The stars round the black hole could not be loaded');
          return;
        }
        stars = found;
        draw();
        if (playing) loop.start();
        if (flown) return;
        flown = true;
        // A page that opens gone in keeps where its link put the camera.
        if (first) return;
        goes.closer();
        context.cards.show(centreCard(goes, playing));
      });
    },
    pick() {
      context.cards.show(centreCard(goes, playing));
    },
  };
}
