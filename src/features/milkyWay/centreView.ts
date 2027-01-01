/**
 * Sagittarius A* close up: the view gone in to it (`centre=sgra`), drawn by `centreLayer.ts`, the
 * stars round it moving a year a second from the moment shown, so S2 goes round in 16 seconds.
 * Its story is told beside the view as the camera comes nearer (`centreStory.ts`), and a tap on a
 * name zooms in. With `centre=eht` the Event Horizon Telescope's picture is laid over the black
 * hole, and the camera flies to see it as from Earth, the picture and the model one over the
 * other. The stars' orbits, and the picture, are fetched once, the first time they are wanted.
 */

import { cameraAlong } from './galaxyViews';
import { yearOf } from '../../astro/starOrbits';
import { evidencePictures, loadGalacticCentrePictures } from '../../data/galacticCentrePictures';
import type { CraftPictureSet } from '../../data/telescopePictures';
import { loadSStars, type SStars } from '../../data/sStars';
import type { GlobeCamera, ViewState } from '../../state/viewState';
import { animationLoop, type AnimationScheduler } from '../../util/animationLoop';
import type { FeatureContext } from '../feature';
import type { RelatedStep } from '../../ui/markerCard';
import { element } from '../../ui/dom';
import { centreLayer } from './centreLayer';
import { centreStory } from './centreStory';
import {
  CENTRE_WAY_IN,
  centreStop,
  centreStretchAt,
  ORBITS_FROM_AU,
  SHADOW_FROM_AU,
  type CentreStretch,
} from './centreWayIn';
// The corner the story is told in looks and lies as it does beyond the Galaxy.
import '../../ui/told/corner.css';
import './outerSpace.css';

type Triple = readonly [number, number, number];

/** Years a second the stars move by. */
const YEARS_PER_SECOND = 1;

/** Light-years in an AU. */
const LY_PER_AU = 1 / 63_241.077;

/** The black hole's pictures, as its story shows them; and the telescope's, to lay over it. */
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
export function centreVantage(au = ORBITS_FROM_AU, raised = 35): GlobeCamera {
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
  return centreVantage(SHADOW_FROM_AU, 0);
}

/** Whether a view is gone in to the black hole: on the globe, today. */
function centreOn(state: ViewState): boolean {
  return state.centre !== null && state.mode === 'globe' && (state.ma ?? 0) === 0;
}

/** The black hole's part of the feature. */
export interface CentreView {
  /** Draw at the camera chosen by the tap, link or history entry. */
  show(state: ViewState, jdTT: number, sunKm: Triple): void;
  /** A name tapped, by its key: in to the black hole, or to where its star passes nearest. */
  pick(key: string): void;
}

/** The black hole's pictures, for its story, and the telescope's picture's address, to lay over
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

/**
 * Lays the picture over or takes it away, as the view asks: fetched the first time; laid over
 * after going in, seen as from Earth.
 */
function photoShower(
  context: Pick<FeatureContext<'camera'>, 'notify' | 'change' | 'camera'>,
  held: Held,
  then: { picture: () => Promise<Pictures | null>; draw: () => void },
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
    if (held.shown === null || !wanted) return;
    const camera = fromEarth();
    context.change((state) => ({ ...state, camera }));
    context.camera.setCamera(camera);
  };
}

/** The story in its corner of the view, in the page only while it tells something. */
function storyCorner(
  context: FeatureContext<'camera'>,
  ways: readonly RelatedStep[],
  does: { readonly play: () => void; readonly photo: () => void },
) {
  const to = (stretch: CentreStretch) => {
    context.camera.zoomTo(centreStop(stretch));
  };
  const story = centreStory({ ...does, to, ways });
  const corner = element(
    'section',
    { class: 'sky-notes centre-notes', 'aria-label': 'Sagittarius A*' },
    story.root,
  );
  const layer = context.globe.addLayer(
    centreLayer((au, container) => {
      const stretch = au === null ? undefined : centreStretchAt(au);
      story.tell(stretch, au ?? 0);
      if (stretch === undefined) corner.remove();
      else if (!corner.isConnected) container.append(corner);
    }),
  );
  return { to, story, layer };
}

/** `ways`: where else its story leads. */
export function centreView(
  context: FeatureContext<'camera'>,
  ways: readonly RelatedStep[],
  scheduler?: AnimationScheduler,
): CentreView {
  const held: Held = {
    stars: null,
    shown: null,
    played: 0,
    playing: true,
    withPhoto: false,
    photo: null,
    pictures: undefined,
  };
  const { to, story, layer } = storyCorner(context, ways, {
    play() {
      held.playing = !held.playing;
      if (held.playing) loop.start();
      else loop.stop();
      draw();
    },
    photo() {
      context.change((state) => ({ ...state, centre: held.withPhoto ? 'sgra' : 'eht' }));
    },
  });
  const orbits = orbitsOnce(context);
  const picture = picturesOnce(context);
  const draw = () => {
    const { shown, stars } = held;
    if (shown === null || stars === null) return;
    const photo = held.withPhoto ? held.photo : null;
    story.show(held);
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
  const photoShown = photoShower(context, held, { picture, draw });
  return {
    show(state, jdTT, sunKm) {
      if (!centreOn(state)) {
        Object.assign(held, { shown: null, played: 0, withPhoto: false });
        loop.stop();
        layer.update(null);
        return;
      }
      // A new moment shown starts the years played from it again.
      const year = yearOf(jdTT);
      if (held.shown?.year !== year) held.played = 0;
      photoShown(state.centre === 'eht');
      held.shown = { year, sunKm };
      if (held.stars !== null) {
        draw();
        if (held.playing) loop.start();
        return;
      }
      void Promise.all([orbits(), picture()]).then(([found, pictures]) => {
        held.pictures = pictures?.set;
        if (held.shown === null) return;
        if (found === null) {
          // Release a pending focus so orbit controls work even offline.
          context.change((state) => ({ ...state, centre: null }));
          context.notify('The stars round the black hole could not be loaded');
          return;
        }
        held.stars = found;
        draw();
        if (held.playing) loop.start();
      });
    },
    pick(key) {
      const id = key === 'centre-sgra' ? 'shadow' : 'pass';
      const stretch = CENTRE_WAY_IN.find((each) => each.id === id);
      if (stretch !== undefined) to(stretch);
    },
  };
}
