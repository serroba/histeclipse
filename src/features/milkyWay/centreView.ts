/**
 * Sagittarius A* close up (the black hole's card leads here): the view gone in to it
 * (`centre=sgra`), drawn by `centreLayer.ts`, the stars round it moving a year a second from the
 * moment shown, so S2 goes round in 16 seconds; flown to, and its card opened, when gone in to.
 * With `centre=eht` the Event Horizon Telescope's picture is laid over the black hole, and the
 * camera flies to see it as from Earth, the picture and the model one over the other. The stars'
 * orbits, and the picture, are fetched once, the first time they are wanted.
 */

import { cameraAlong } from './galaxyViews';
import { yearOf } from '../../astro/starOrbits';
import { evidencePictures, loadGalacticCentrePictures } from '../../data/galacticCentrePictures';
import type { CraftPictureSet } from '../../data/telescopePictures';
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

/** The black hole's pictures, as its card shows them; and the telescope's, to lay over it. */
interface Pictures {
  readonly set: CraftPictureSet;
  readonly photo: string | null;
}

/** The Event Horizon Telescope's picture of the black hole, in ESO's pictures of it. */
const EHT_PICTURE = 'eso2208-eht-mwa';

/**
 * Where the camera stands to see the stars go round: 5,000 AU out, about as far as the nearer
 * stars' orbits reach, on Earth's side, raised 35° towards the sky's north, so the orbits are seen
 * much as the telescopes see them, but with depth. Given other `au` and `raised`, from there.
 */
export function centreVantage(au = 5000, raised = 35): GlobeCamera {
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
  const [c, s] = [Math.cos((raised * Math.PI) / 180), Math.sin((raised * Math.PI) / 180)];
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
  return cameraAlong(direction, au * LY_PER_AU, identity);
}

/**
 * Where the camera stands to see the black hole as from Earth: straight along the line of sight,
 * 2.4 AU off, where its shadow fills nearly a third of the view’s height, north up.
 */
export function fromEarth(): GlobeCamera {
  return centreVantage(2.4, 0);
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

/** Going in to the black hole: from Earth, today, on the globe, the camera free; with the
 * telescope's picture over it, for `eht`. */
export function goInside(
  context: Pick<FeatureContext<'camera'>, 'change' | 'camera'>,
): (centre?: 'sgra' | 'eht') => void {
  return (centre = 'sgra') => {
    // Set the destination before the stars load. Otherwise the first orbit update
    // still has the distance of the Galaxy we just left.
    const camera = centre === 'eht' ? fromEarth() : centreVantage();
    context.change((state) => ({
      ...state,
      mode: 'globe',
      focus: 'earth',
      view: 'free',
      ma: null,
      on: null,
      close: null,
      constellation: null,
      centre,
      camera,
    }));
    context.camera.setCamera(camera);
  };
}

/** The black hole's pictures, for its card, and the telescope's picture's address, to lay over
 * it: fetched the first time they are wanted; null if they cannot be had. */
function picturesOnce(context: Pick<FeatureContext, 'base' | 'fetchJson'>) {
  let pictures: Promise<Pictures | null> | null = null;
  return () =>
    (pictures ??= loadGalacticCentrePictures(
      `${context.base}data/galactic-centre-pictures.json`,
      context.fetchJson,
    ).then(
      (all) => {
        const found = all.pictures.find((picture) => picture.key === EHT_PICTURE);
        const photo = found === undefined ? null : `${context.base}${found.large}`;
        return { set: evidencePictures(all, context.base), photo };
      },
      () => null,
    ));
}

/** The stars' orbits, fetched the first time they are wanted; null if they cannot be had. */
function orbitsOnce(context: Pick<FeatureContext, 'base' | 'fetchJson'>) {
  let orbits: Promise<SStars | null> | null = null;
  return () =>
    (orbits ??= loadSStars(`${context.base}data/s-stars.json`, context.fetchJson).catch(
      () => null,
    ));
}

/** What the view holds as it goes: the stars once had, the moment shown and the years played on
 * from it, whether they are playing, and the telescope's picture
 * (whether it is laid over, and its address once had). */
interface Held {
  stars: SStars | null;
  shown: { year: number; sunKm: Triple } | null;
  played: number;
  playing: boolean;
  withPhoto: boolean;
  photo: string | null;
  pictures: CraftPictureSet | undefined;
}

/** Where the card's steps go, flying the camera and changing the view. */
function centreGoes(
  context: FeatureContext<'cards' | 'camera'>,
  held: Held,
  loop: { start(): void; stop(): void },
  card: () => void,
): CentreGoes {
  const fly = (to: GlobeCamera) => {
    context.change((state) => ({ ...state, camera: to }));
    context.camera.setCamera(to);
  };
  return {
    closer: () => {
      fly(centreVantage());
    },
    fromEarth: () => {
      fly(fromEarth());
    },
    play: () => {
      held.playing = !held.playing;
      if (held.playing) loop.start();
      else loop.stop();
      card();
    },
    photo: () => {
      context.change((state) => ({ ...state, centre: held.withPhoto ? 'sgra' : 'eht' }));
    },
    leave: () => {
      context.change((state) => ({ ...state, centre: null }));
    },
  };
}

/**
 * Lays the picture over or takes it away, as the view asks: fetched the first time; laid over
 * after going in, seen as from Earth.
 */
function photoShower(
  context: Pick<FeatureContext, 'notify'>,
  held: Held,
  then: {
    picture: () => Promise<Pictures | null>;
    draw: () => void;
    goes: CentreGoes;
    card: () => void;
  },
): (wanted: boolean) => void {
  return (wanted) => {
    if (wanted === held.withPhoto) return;
    held.withPhoto = wanted;
    if (wanted) {
      void then.picture().then((found) => {
        const address = found?.photo ?? null;
        held.photo = address;
        if (address === null) context.notify('The telescope’s picture could not be loaded');
        then.draw();
      });
    }
    if (held.shown === null) return;
    if (wanted) then.goes.fromEarth();
    then.card();
  };
}

export function centreView(
  context: FeatureContext<'cards' | 'camera'>,
  scheduler?: AnimationScheduler,
): CentreView {
  const layer = context.globe.addLayer(centreLayer);
  const orbits = orbitsOnce(context);
  const picture = picturesOnce(context);
  const held: Held = {
    stars: null,
    shown: null,
    played: 0,
    playing: true,
    withPhoto: false,
    photo: null,
    pictures: undefined,
  };
  const draw = () => {
    const { shown, stars } = held;
    if (shown === null || stars === null) return;
    const photo = held.withPhoto ? held.photo : null;
    layer.update({ stars, year: shown.year + held.played, sunKm: shown.sunKm, photo });
  };
  const loop = animationLoop(
    (seconds) => {
      held.played += seconds * YEARS_PER_SECOND;
      draw();
    },
    0,
    scheduler,
  );
  const card = () => {
    context.cards.show(centreCard(goes, held));
  };
  const goes = centreGoes(context, held, loop, card);
  const photoShown = photoShower(context, held, { picture, draw, goes, card });
  return {
    show(state, jdTT, sunKm, first) {
      if (!centreOn(state)) {
        Object.assign(held, { shown: null, played: 0, withPhoto: false });
        loop.stop();
        layer.update(null);
        return;
      }
      // A new moment shown starts the years played from it again.
      const year = yearOf(jdTT);
      if (held.shown?.year !== year) held.played = 0;
      const entering = held.shown === null && !first;
      photoShown(state.centre === 'eht');
      held.shown = { year, sunKm };
      if (held.stars !== null) {
        draw();
        if (held.playing) loop.start();
        if (entering) card();
        return;
      }
      void Promise.all([orbits(), picture()]).then(([found, pictures]) => {
        held.pictures = pictures?.set;
        if (held.shown === null) return;
        if (found === null) {
          context.notify('The stars round the black hole could not be loaded');
          return;
        }
        held.stars = found;
        draw();
        if (held.playing) loop.start();
        if (entering) card();
      });
    },
    pick() {
      card();
    },
  };
}
