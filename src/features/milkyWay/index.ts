/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. And, whether the layer is on or not, the Galaxy in 3D out in the
 * globe's own space (`galaxyLayer.ts`), reached by zooming out past the Solar System, turning
 * with deep time. A tap on one of its names opens its card (`galaxyCards.ts`), with views to go
 * on to. And the stars round the Sun (`starsLayer.ts`), on the way out. Nothing loads but those
 * stars, when the camera heads out, and the pictures of the black hole, when its card opens: the
 * Galaxy is a handful of published numbers (`astro/milkyWay.ts`, `astro/galaxyModel.ts`). Outside this
 * folder, import from here only (#487).
 */

import { GALAXY_VIEW } from '../../state/slices/display';
import { outerLayer } from './outerLayer';
import { TODAY } from '../../astro/expansion';
import { galaxiesShown } from '../../deepTime/cosmicTime';
import type { Matrix3 } from '../../astro/matrix';
import { earthFixedToJ2000, sunPositionJ2000 } from '../../astro/precession';
import { evidencePictures, loadGalacticCentrePictures } from '../../data/galacticCentrePictures';
import { loadNearbyStars, starPoints } from '../../data/nearbyStars';
import type { CraftPictureSet } from '../../data/telescopePictures';
import type { JulianDay } from '../../time/julianDay';
import { formatMa } from '../../time/format';
import type { Fetch } from '../../util/fetchJson';
import {
  momentJulianDay,
  withLayer,
  type GlobeCamera,
  type ViewState,
} from '../../state/viewState';
import { starColor } from '../../sky/starColor';
import { feature, type FeatureContext } from '../feature';
import { centreView, goInside } from './centreView';
import { figureView } from './figureView';
import { galaxyCard, type GalaxyGoes } from './galaxyCards';
import { galaxyLayer } from './galaxyLayer';
import { galaxyPanel } from './galaxyPanel';
import { windComparison } from './windComparison';
import { faceOn, towardsCentre } from './galaxyViews';
import { systemMarkers, NEIGHBOURHOOD } from './systemMarkers';
import { starsLayer } from './starsLayer';

/** The rail's Kuiper belt stop, in Earth radii: the planets' orbits in view. */
const SOLAR_SYSTEM = 3_750_000;

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: ['cards', 'camera'],
  picks: 'galaxy',
  watches: (state) => [
    state.layers,
    state.cosmos,
    state.outflow,
    state.mode,
    state.ma,
    state.culture,
    state.constellation,
    state.centre,
    // A body beyond the Galaxy gone to, held for the camera to turn round (#2036).
    state.close,
    state.on,
    state.view,
    state.focus,
    // The universe's clock draws space as it was then (#1950).
    state.ageGyr,
    // …and as we observe them, on the past light cone (#1953).
    state.galaxies,
    state.epoch,
  ],
  mount(context) {
    let picked: string | null = null;
    let last: ViewState | null = null;
    // Earth as it is turned at the moment shown, which a view of the Galaxy is seen past.
    let turned: Matrix3 | null = null;
    const openWinds = () => {
      context.change((state) => ({ ...state, outflow: 'padma' }));
    };
    const winds = context.globe.addLayer(windComparison(context));
    function pickArm(arm: string | null) {
      picked = arm;
      if (last !== null) panel.update(panelView(last, picked));
    }
    const panel = context.globe.addLayer(galaxyPanel(pickArm, localGroup(context), openWinds));
    const galaxy = context.globe.addLayer(galaxyLayer);
    const outer = context.globe.addLayer(outerLayer(context));
    // The stars round the Sun, fetched once the camera heads out to them.
    const stars = nearbyLayer(context);
    const fly = flier(context, () => turned);
    const go: GalaxyGoes = {
      goInside: goInside(context),
      towardsCentre: fly(towardsCentre),
      faceOn: fly(faceOn),
      winds: openWinds,
      exoplanets: neighbourhood(context),
      solarSystem: solarSystem(context),
      pickArm: (id) => {
        pickArm(id);
        context.change((state) => ({
          ...state,
          layers: withLayer(state.layers, 'milkyWay', true),
        }));
      },
    };
    // A constellation's figure in 3D (`figureView.ts`); Sagittarius A* close up (`centreView.ts`).
    const figures = figureView(context, fly);
    const centre = centreView(context);
    const evidence = evidenceOnce(context.base, context.fetchJson);
    return {
      show(state, jdTT) {
        const before = last;
        last = state;
        turned = earthFixedToJ2000(momentJulianDay(state.time), jdTT as JulianDay);
        // The panel itself draws again only when what it shows changes.
        panel.update(panelView(state, picked));
        winds.update({ selected: state.outflow, turned });
        // The Galaxy in space: on the globe, at the moment shown, deep time's or today's.
        const sunKm = sunPositionJ2000(jdTT as JulianDay);
        const globe = state.mode === 'globe';
        const ma = state.ma ?? 0;
        const nearby = canVisit(state) && ma === 0;
        const atCentre = state.centre !== null;
        // Before the earliest galaxy seen, the Galaxy too had not formed (#1950).
        const formed = galaxiesShown(state.ageGyr ?? TODAY);
        galaxy.update(globe ? { ma, sunKm, atCentre, nebulae: nearby, formed } : null);
        outer.update({
          state,
          turned,
          available: globe && ma === 0 && !atCentre && state.view === 'free' && state.on === null,
        });
        stars.update(globe && ma === 0 ? { sunKm, nearby } : null);
        figures.show(state, sunKm, before === null);
        centre.show(state, jdTT, sunKm, before === null);
      },
      pick(id) {
        if (id === 'nearby') {
          go.exoplanets();
          return;
        }
        // A figure's name, or a name among the black hole's stars.
        if (id === 'figure' || id.startsWith('centre-')) {
          (id === 'figure' ? figures : centre).pick();
          return;
        }
        // The black hole's card waits for its pictures; without them, it shows all the same.
        const shown = id === 'centre' ? evidence() : Promise.resolve(undefined);
        void shown.then((set) => {
          const card = galaxyCard(id, set, go);
          if (card !== null) context.cards.show(card);
        });
      },
    };
  },
});

/** The black hole's pictures, fetched the first time they are wanted; undefined if they fail. */
function evidenceOnce(base: string, fetchJson: Fetch): () => Promise<CraftPictureSet | undefined> {
  let pictures: Promise<CraftPictureSet | undefined> | null = null;
  return () =>
    (pictures ??= loadGalacticCentrePictures(
      `${base}data/galactic-centre-pictures.json`,
      fetchJson,
    ).then(
      (all) => evidencePictures(all, base),
      () => undefined,
    ));
}

function panelView(state: ViewState, picked: string | null) {
  if (!state.layers.has('milkyWay') || state.mode !== 'globe') return null;
  const { ma } = state;
  return { picked, past: ma === null || ma === 0 ? null : { ma, when: formatMa(ma) } };
}

function nearbyLayer(context: FeatureContext<'camera' | 'cards'>) {
  return context.globe.addLayer(
    starsLayer(
      () =>
        loadNearbyStars(`${context.base}data/nearby-stars.json`, context.fetchJson).then(
          (all) => starPoints(all, starColor),
          () => null,
        ),
      (host, points, cloud) =>
        systemMarkers(host, points, cloud, (hip) => {
          context.change((state) => ({ ...state, exo: String(hip) }));
        }),
    ),
  );
}
/**
 * Fly about Earth to a view of the Galaxy from wherever the camera is, with Earth as `turned`
 * gives it: back about Earth from a body beyond the Galaxy turned round (#2036), too.
 */
function flier(context: FeatureContext<'camera' | 'cards'>, turned: () => Matrix3 | null) {
  return (camera: (turned: Matrix3) => GlobeCamera) => () => {
    const now = turned();
    if (now === null) return;
    const to = camera(now);
    context.change((state) => ({
      ...state,
      mode: 'globe',
      focus: 'earth',
      close: null,
      camera: to,
    }));
    context.camera.setCamera(to);
  };
}

function neighbourhood(context: FeatureContext<'camera' | 'cards'>) {
  return () => {
    context.change((state) => {
      const camera = { ...state.camera, distance: NEIGHBOURHOOD };
      context.camera.setCamera(camera);
      return {
        ...state,
        camera,
        ma: null,
        focus: 'earth',
        on: null,
        view: 'free',
        centre: null,
        constellation: null,
        close: null,
      };
    });
  };
}
function canVisit(state: ViewState) {
  return (
    state.centre === null &&
    state.constellation === null &&
    state.on === null &&
    state.view === 'free' &&
    state.focus === 'earth'
  );
}

function solarSystem(context: FeatureContext<'camera' | 'cards'>) {
  return () => {
    context.change((state) => {
      const to = { ...state.camera, distance: SOLAR_SYSTEM };
      context.camera.setCamera(to);
      return { ...state, close: null, camera: to };
    });
  };
}

function localGroup(context: FeatureContext<'camera' | 'cards'>) {
  return () => {
    context.change((state) => {
      const camera = { ...state.camera, distance: 1.6e16 };
      // Let the app release an attached viewpoint or another body before flying.
      queueMicrotask(() => {
        context.camera.setCamera(camera);
      });
      return {
        ...state,
        camera,
        ...GALAXY_VIEW,
        cosmos: null,
        layers: withLayer(state.layers, 'milkyWay', false),
      };
    });
  };
}
