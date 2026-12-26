/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. And, whether the layer is on or not, the Galaxy in 3D out in the
 * globe's own space (`galaxyLayer.ts`), reached by zooming out past the Solar System, turning
 * with deep time. A tap on a name flies there. The arrival controls open its card or go back.
 * Nearby stars load as the camera heads out, the black hole's orbits and pictures on arrival.
 * Outside this folder, import from here only (#487).
 */

import { ARMS } from '../../astro/milkyWay';
import { patternsShown } from '../../astro/galaxyModel';
import { GALAXY_VIEW } from '../../state/slices/display';
import { OUTER_START, outerLayer } from './outerLayer';
import { TODAY } from '../../astro/expansion';
import { galaxiesShown } from '../../deepTime/cosmicTime';
import type { Matrix3 } from '../../astro/matrix';
import { earthFixedToJ2000, sunPositionJ2000 } from '../../astro/precession';
import { loadNearbyStars, starPoints } from '../../data/nearbyStars';
import type { CraftPictureSet } from '../../data/telescopePictures';
import type { JulianDay } from '../../time/julianDay';
import { formatMa } from '../../time/format';
import {
  momentJulianDay,
  withLayer,
  type GlobeCamera,
  type ViewState,
} from '../../state/viewState';
import { starColor } from '../../sky/starColor';
import type { MarkerCardContent } from '../../ui/markerCard';
import { feature, type FeatureContext } from '../feature';
import { galaxyTravel } from './galaxyTravel';
import { centreView } from './centreView';
import { figureView } from './figureView';
import { blackHoleCensus } from './blackHoleCensus';
import { galaxyCard, type GalaxyGoes } from './galaxyCards';
import { galaxyLayer } from './galaxyLayer';
import { galaxyPanel } from './galaxyPanel';
import { topicsOnPhones } from './galaxyTopics';
import { windComparison } from './windComparison';
import { galaxyStop } from './galaxyStop';
import { towardsCentre } from './galaxyViews';
import { systemMarkers, NEIGHBOURHOOD } from './systemMarkers';
import { starsLayer } from './starsLayer';
import { starLight } from './starLight';
import { haloShown } from './topicLight';

/** The rail's Kuiper belt stop, in Earth radii: the planets' orbits in view. */
const SOLAR_SYSTEM = 3_750_000;
/** What the pick of a star with planets starts with, before its Hipparcos number. */
const SYSTEM = 'system-';

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: ['cards', 'camera', 'zoomRail'],
  picks: 'galaxy',
  watches: (state) => [
    state.layers,
    state.cosmos,
    state.outflow,
    state.mode,
    state.ma,
    state.culture,
    state.constellation,
    state.galactic,
    // A black hole a star left, close up over it all.
    state.hole,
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
    // What a phone names in the whole Galaxy (#2322).
    state.topic,
  ],
  mount(context) {
    let picked: string | null = null;
    let last: ViewState | null = null;
    // Earth as it is turned at the moment shown, which a view of the Galaxy is seen past.
    let turned: Matrix3 | null = null;
    const openWinds = windsOpener(context);
    const winds = context.globe.addLayer(windComparison(context));
    function pickArm(arm: string | null) {
      picked = arm;
      if (last === null) return;
      panel.update(panelView(last, picked));
      if (arm !== null && last.layers.has('milkyWay') && patternsShown(last.ma ?? 0) > 0.5)
        travel.pick(arm);
    }
    const panel = context.globe.addLayer(
      galaxyPanel(pickArm, localGroup(context), openWinds, () => {
        holes.browse();
      }),
    );
    const galaxy = context.globe.addLayer(galaxyLayer);
    // The black holes stars left. After the Galaxy, whose own names find room first.
    // And the Galaxy's drawer on a phone (#2333): their list is in it there.
    const { holes, topics } = listedHoles(context, () => travel);
    const outer = context.globe.addLayer(outerLayer(context));
    // The stars round the Sun, fetched once the camera heads out to them.
    const stars = nearbyLayer(context);
    const fly = flier(context, () => turned);
    // The rail's Milky Way stop: face on, as far out as fills this screen (#2331).
    const stop = galaxyStop(context, () =>
      last === null || turned === null ? null : { state: last, turned },
    );
    const faceOn = (): void => {
      stop.keep();
      fly(stop.faceOn)();
    };
    const centre = centreView(context);
    const travel = galaxyTravel(
      context,
      faceOn,
      (id) => {
        describe(
          context,
          (pictures) => galaxyCard(id, pictures, go, holes.all()),
          id === 'centre' ? centre : null,
          () => last !== null && last.centre !== null,
          // A link's black hole asked about before the file is here: the list says how it stands.
          holes.browse,
        );
      },
      holes.closeUp,
    );
    const go = ways(context, { fly, faceOn }, travel, holes, (id) => {
      picked = id;
      context.change(withPanel);
      if (last !== null) panel.update(panelView(last, picked, true));
    });
    // A constellation's figure in 3D (`figureView.ts`); Sagittarius A* close up (`centreView.ts`).
    const figures = figureView(context, fly);

    return {
      show(state, jdTT) {
        const before = last;
        last = state;
        if (state.galactic !== before?.galactic)
          picked = ARMS.find((arm) => arm.id === state.galactic)?.id ?? null;
        travel.show(state);
        turned = earthFixedToJ2000(momentJulianDay(state.time), jdTT as JulianDay);
        // The panel itself draws again only when what it shows changes.
        panel.update(panelView(state, picked));
        winds.update({ selected: state.outflow, turned });
        // The Galaxy in space: on the globe, at the moment shown, deep time's or today's.
        const sunKm = sunPositionJ2000(jdTT as JulianDay);
        const space = topics.show(state, galaxyAt(state, sunKm));
        galaxy.update(space);
        holes.show(space);
        holes.visit(state.hole, momentJulianDay(state.time));
        outer.update({ state, turned, available: outerAvailable(state) });
        stars.update(
          space?.ma === 0 ? { sunKm, nearby: space.nebulae, halo: haloShown(space.topic) } : null,
        );
        figures.show(state, sunKm, before === null);
        centre.show(state, jdTT, sunKm);
      },
      pick: picks(context, { go, holes, figures, centre, travel }),
    };
  },
});

/** The black holes stars left, and the phone's drawer that lists them. */
function listedHoles(
  context: FeatureContext<'camera' | 'cards'>,
  travel: () => { pick(key: string): void },
) {
  const holes = blackHoleCensus(context, travel, () => topics);
  const topics: ReturnType<typeof topicsOnPhones> = topicsOnPhones(
    context,
    (key) => {
      travel().pick(key);
    },
    holes.listed,
  );
  return { holes, topics };
}

/** What a name leads to, tapped in the Galaxy or in a phone's row of them (`galaxyTopics.ts`). */
function picks(
  context: FeatureContext<'cards'>,
  to: {
    readonly go: Pick<GalaxyGoes, 'exoplanets'>;
    readonly holes: Pick<ReturnType<typeof blackHoleCensus>, 'browse'>;
    readonly figures: Pick<ReturnType<typeof figureView>, 'pick'>;
    readonly centre: Pick<ReturnType<typeof centreView>, 'pick'>;
    readonly travel: Pick<ReturnType<typeof galaxyTravel>, 'pick'>;
  },
) {
  return (id: string): void => {
    if (id === 'nearby') to.go.exoplanets();
    else if (id === 'black-holes') to.holes.browse();
    else if (id.startsWith(SYSTEM)) openSystem(context, id.slice(SYSTEM.length));
    // A figure's name, or a name among the black hole's stars.
    else if (id === 'figure') to.figures.pick();
    else if (id.startsWith('centre-')) to.centre.pick();
    else to.travel.pick(id);
  };
}

/** Where a card's steps lead: about the Galaxy, in to a black hole, or home to the planets. */
const ways = (
  context: FeatureContext<'cards' | 'camera'>,
  { fly, faceOn }: { readonly fly: ReturnType<typeof flier>; readonly faceOn: () => void },
  { goInside }: ReturnType<typeof galaxyTravel>,
  { browse, closeUp }: ReturnType<typeof blackHoleCensus>,
  pickArm: GalaxyGoes['pickArm'],
): GalaxyGoes => ({
  goInside,
  towardsCentre: fly(towardsCentre),
  faceOn,
  winds: windsOpener(context),
  blackHoles: browse,
  closeUp,
  exoplanets: neighbourhood(context),
  solarSystem: solarSystem(context),
  pickArm,
});

function windsOpener(context: FeatureContext<'cards'>) {
  return () => {
    context.change((state) => ({ ...state, outflow: 'padma' }));
  };
}

/** The layer on, whose panel has the map of the arms. */
const withPanel = (state: ViewState): ViewState => ({
  ...state,
  layers: withLayer(state.layers, 'milkyWay', true),
});

/** The Galaxy round the globe at the moment shown; null on the flat map. */
function galaxyAt(state: ViewState, sunKm: ReturnType<typeof sunPositionJ2000>) {
  if (state.mode !== 'globe') return null;
  const ma = state.ma ?? 0;
  return {
    ma,
    sunKm,
    selected: state.galactic,
    atCentre: state.centre !== null && ma === 0,
    nebulae: canVisit(state) && ma === 0,
    // Before the earliest galaxy seen, the Galaxy too had not formed (#1950).
    formed: galaxiesShown(state.ageGyr ?? TODAY),
  };
}

/** Open a card, with the black hole's pictures once they load if it is `centre`'s. */
function describe(
  context: FeatureContext<'cards'>,
  card: (pictures?: CraftPictureSet) => MarkerCardContent | null,
  centre: ReturnType<typeof centreView> | null,
  atCentre: () => boolean,
  none: () => void,
) {
  const show = (set?: CraftPictureSet) => {
    const content = card(set);
    if (content === null) none();
    else context.cards.show(content);
  };
  if (centre === null) show();
  else
    void centre.evidence().then((pictures) => {
      if (atCentre()) show(pictures);
    });
}

function panelView(state: ViewState, picked: string | null, reveal = false) {
  if (!state.layers.has('milkyWay') || state.mode !== 'globe') return null;
  const { ma } = state;
  return {
    picked,
    reveal,
    visiting: state.galactic ?? state.centre ?? state.focus,
    past: ma === null || ma === 0 ? null : { ma, when: formatMa(ma) },
  };
}

function nearbyLayer(context: FeatureContext<'camera' | 'cards'>) {
  return context.globe.addLayer(
    starsLayer(
      () =>
        loadNearbyStars(`${context.base}data/nearby-stars.json`, context.fetchJson).then(
          (all) => ({ ...starPoints(all, starColor), ...starLight(all.stars) }),
          () => null,
        ),
      (host, points, cloud) =>
        systemMarkers(host, points, cloud, (hip) => {
          openSystem(context, String(hip));
        }),
    ),
  );
}

/** A star's planets, by its Hipparcos number. */
function openSystem(context: FeatureContext<'cards'>, exo: string) {
  context.change((state) => ({ ...state, exo }));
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
      ...GALAXY_VIEW,
      constellation: state.constellation,
      cosmos: null,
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
        galactic: null,
        centre: null,
        constellation: null,
        close: null,
      };
    });
  };
}
function outerAvailable(state: ViewState) {
  return (
    state.mode === 'globe' &&
    state.galactic === null &&
    (state.ma ?? 0) === 0 &&
    state.centre === null &&
    state.view === 'free' &&
    state.on === null
  );
}

function canVisit(state: ViewState) {
  return (
    state.galactic === null &&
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
      return { ...state, ...GALAXY_VIEW, cosmos: null, close: null, camera: to };
    });
  };
}

/**
 * The way on from the Galaxy, to the Local Group: given to the zoom, which has it beside its −
 * until the view is among the galaxies (#2337), and returned for the panel's own.
 */
function localGroup(context: FeatureContext<'camera' | 'cards' | 'zoomRail'>) {
  const go = (): void => {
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
        close: null,
        cosmos: null,
        layers: withLayer(state.layers, 'milkyWay', false),
      };
    });
  };
  context.zoomRail.setWayOut({
    label: 'Beyond the Milky Way',
    title: 'Out to the Local Group, including Andromeda',
    until: OUTER_START,
    go,
  });
  return go;
}
