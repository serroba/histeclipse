/**
 * The Milky Way (layer `milkyWay`) on the feature contract (#380): our Galaxy face on beside the
 * globe, the Sun's place in it, and an arm picked by a tap; in deep time, where the Sun was on its
 * orbit round the centre then. And, whether the layer is on or not, the Galaxy in 3D out in the
 * globe's own space (`galaxyLayer.ts`), reached by zooming out past the Solar System, turning
 * with deep time. A tap on a name flies there, and the place is told of beside the view
 * (`told/`), with the way back at the top. Sagittarius A* (`centreStory.ts`) and Omega Centauri
 * (`cluster/`) have a story all the way in.
 * Nearby stars load as the camera heads out, the black hole's orbits and pictures on arrival.
 * Outside this folder, import from here only (#487).
 */

import { OMEGA_CENTAURI } from '../../astro/blackHoleNames';
import { ARMS } from '../../astro/milkyWay';
import { patternsShown } from '../../astro/galaxyModel';
import { outerLayer } from './outerLayer';
import { TODAY } from '../../astro/expansion';
import { galaxiesShown } from '../../deepTime/cosmicTime';
import type { Matrix3 } from '../../astro/matrix';
import type { WindId } from '../../data/galaxyWinds';
import { earthFixedToJ2000, sunPositionJ2000 } from '../../astro/precession';
import type { JulianDay } from '../../time/julianDay';
import { momentJulianDay, withLayer, type ViewState } from '../../state/viewState';
import { feature, type FeatureContext } from '../feature';
import { galaxyTravel, type PlaceDoes } from './galaxyTravel';
import { centreView } from './centreView';
import { clusterDoor } from './cluster/clusterDoor';
import type { FigureView } from './figureView';
import { blackHoleCensus } from './blackHoleCensus';
import { centreWays, galaxyCard, type GalaxyGoes } from './galaxyCards';
import { galaxyHere } from './galaxyHere';
import { galaxyLayer } from './galaxyLayer';
import { panelBeside, type PanelBeside } from './sidePanel';
import { insideGalaxy, topicsOnPhones, listingHoles } from './galaxyTopics';
import { visitFlare } from './flareJourney';
import { windComparison } from './windComparison';
import { galaxyStop } from './galaxyStop';
import { flier, localGroup, neighbourhood, solarSystem, waysOut } from './galaxyWays';
import { towardsCentre } from './galaxyViews';
import { nearbyLayer, openSystem } from './nearbyLayer';
import { LIT_PICK, litBy } from './starChart';
import { COLOUR_PICK, colouredBy } from './starColours';
import { ruledFigures } from './railPoint';
import { chartStars, starFile } from './starFile';
import { groupNumber } from './starGroups';
import { starsIn } from './starsLayer';
import { placeTeller } from './told/placeTeller';
import { haloShown, knownAt } from './topicLight';

/** What the pick of a star with planets starts with, before its Hipparcos number. */
const SYSTEM = 'system-';

export const milkyWayFeature = feature({
  id: 'milkyWay',
  needs: ['cards', 'camera', 'zoomRail', 'overPage'],
  picks: 'galaxy',
  watches: (state) => [
    state.layers,
    state.wave,
    state.cosmos,
    state.outflow,
    state.flare,
    state.mode,
    state.ma,
    state.culture,
    state.constellation,
    state.exo !== null,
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
    // …or held at today's spacing, round a light followed.
    state.cosmicScale,
    // What a phone names in the whole Galaxy (#2322).
    // …and what its colours say (#2339).
    // Refresh the row on entering or leaving the stars, without watching every zoom step.
    insideGalaxy(state),
    state.topic,
    state.colourBy,
    state.lit,
  ],
  mount(context) {
    let picked: string | null = null;
    let last: ViewState | null = null;
    // Earth as it is turned at the moment shown, which a view of the Galaxy is seen past.
    let turned: Matrix3 | null = null;
    function pickArm(arm: string | null) {
      picked = arm;
      if (last === null) return;
      panel.again();
      if (arm !== null && last.layers.has('milkyWay') && patternsShown(last.ma ?? 0) > 0.5)
        travel.pick(arm);
    }
    // On a wide screen; a phone has the same in its drawer (#2333).
    const panel = panelBeside(
      context,
      { pickArm, travel: () => travel, beyond: localGroup(context) },
      () => ({ phone: topics.phone(), picked, ...listed() }),
    );
    const galaxy = context.globe.addLayer(galaxyLayer);
    // The black holes stars left. After the Galaxy, whose own names find room first.
    // And the Galaxy's drawer on a phone (#2333): their list is in it there.
    const { holes, topics, here, file, listed } = listedHoles(
      context,
      () => travel,
      pickArm,
      panel,
      () => ({ places, faceOn }),
    );
    const outer = context.globe.addLayer(outerLayer(context, compare));
    // The stars round the Sun, fetched once the camera heads out to them.
    const stars = nearbyLayer(context, here.stars, file);
    const fly = flier(context, () => turned);
    const out = waysOut(context, () => turned);
    // The rail's Milky Way stop: face on, as far out as fills this screen (#2331).
    const { faceOn, vantage, leave } = faceOnFlight(context, fly, () =>
      last === null || turned === null ? null : { state: last, turned },
    );
    const places = placeTeller(context, (id) => galaxyCard(id, go, holes.all()));
    const { travel, cluster } = travels(context, faceOn, {
      tell: places.tell,
      closeUp: holes.closeUp,
      leave,
    });
    const flare = visitFlare(context, travel.back);
    // Another galaxy's wind drawn on ours, seen whole from above.
    const winds = context.globe.addLayer(windComparison(context, vantage));
    function compare(wind: WindId): void {
      travel.compare(wind, vantage());
    }
    const go = ways(context, { fly, faceOn, compare }, travel, holes, (id) => {
      picked = id;
      context.change(withPanel);
      panel.again();
    });
    // Sagittarius A* close up (`centreView.ts`), and a constellation's figure in 3D (`figureView.ts`).
    const centre = centreView(context, centreWays(go));
    const figures = ruledFigures(context, fly, faceOn, file.stars);

    return {
      show(state, jdTT) {
        const before = last;
        last = state;
        if (state.galactic !== before?.galactic)
          picked = ARMS.find((arm) => arm.id === state.galactic)?.id ?? null;
        travel.show(state);
        turned = earthFixedToJ2000(momentJulianDay(state.time), jdTT as JulianDay);
        // The panel itself draws again only when what it shows changes.
        const map = state.galactic === 'flare' ? null : panel.view(state);
        const visiting = flare(state);
        winds.update({ wind: state.outflow, turned, distance: state.camera.distance });
        // The Galaxy in space: on the globe, at the moment shown, deep time's or today's.
        const sunKm = sunPositionJ2000(jdTT as JulianDay);
        const seen = topics.show(state, galaxyAt(state, sunKm), map);
        // A wide screen's panel stands where a phone's drawer does (#2343).
        panel.show(state, seen?.topic ?? null);
        const space = knownAt(seen);
        galaxy.update(space);
        holes.show(here.update(visiting ? null : space));
        holes.visit(state.hole, momentJulianDay(state.time));
        outer.update({ state, turned, available: outerAvailable(state) });
        stars.update(visibleStars(state, sunKm, space));
        figures.show(state, sunKm, jdTT as JulianDay);
        centre.show(state, jdTT, sunKm);
        cluster.show(state, sunKm);
      },
      pick: picks(context, { go, holes, figures, out, centre, travel }),
    };
  },
});

/** Going to a place in the Galaxy, and on into the one that is flown into. */
function travels(context: FeatureContext<'camera'>, overview: () => void, does: PlaceDoes) {
  const travel = galaxyTravel(context, overview, {
    ...does,
    closeUp(id) {
      if (id === OMEGA_CENTAURI.key) cluster.goIn();
      else does.closeUp(id);
    },
  });
  const cluster = clusterDoor(context, () => {
    travel.visitHole('omega-centauri-bh2');
  });
  return { travel, cluster };
}

function faceOnFlight(
  context: FeatureContext<'camera' | 'zoomRail'>,
  fly: ReturnType<typeof flier>,
  now: Parameters<typeof galaxyStop>[1],
) {
  const stop = galaxyStop(context, now);
  return {
    faceOn: () => {
      stop.keep();
      fly(stop.faceOn)();
    },
    /** Where that flight ends, for one that changes more than the camera. */
    vantage: () => {
      const at = now();
      if (at === null) return null;
      stop.keep();
      return stop.faceOn(at.turned);
    },
    leave: stop.leave,
  };
}

function visibleStars(
  state: ViewState,
  sunKm: ReturnType<typeof sunPositionJ2000>,
  space:
    (Parameters<typeof starsIn>[1] & { ma: number; topic: Parameters<typeof haloShown>[0] }) | null,
) {
  return state.galactic !== 'flare' && state.wave === null && space?.ma === 0
    ? starsIn(sunKm, space, haloShown(space.topic))
    : null;
}

/** The black holes stars left, the phone's drawer that lists them, and what a tap finds (#2334). */
function listedHoles(
  context: FeatureContext<'camera' | 'cards'>,
  travel: () => { pick(key: string): void },
  pickArm: (arm: string | null) => void,
  panel: Pick<PanelBeside, 'again' | 'browse'>,
  /** Who tells of the place the view is at, and the way out to the whole Galaxy. */
  to: () => { readonly places: { again(): void }; readonly faceOn: () => void },
) {
  // Their file come, or failed, or a tap's finds: the drawer's list says so, and the side panel's,
  // and the story of the one gone to.
  const refill = (): void => {
    topics.refill();
    panel.again();
    to().places.again();
  };
  const holes = blackHoleCensus(context, travel, () => ({
    open() {
      if (topics.browse() || panel.browse()) return;
      // Nowhere to list them here: they are in the whole Galaxy, one step back from there.
      context.change(listingHoles, 'step');
      to().faceOn();
    },
    refill,
  }));
  const topics: ReturnType<typeof topicsOnPhones> = topicsOnPhones(
    context,
    {
      pickHole(key) {
        travel().pick(key);
      },
      pickArm,
    },
    () => listed(),
  );
  const here = galaxyHere(context, () => ({ refill }), holes.all);
  // The measured stars' file, and their chart in the Stars topic as far as it has come (#2341).
  const file = starFile(context);
  const charted = chartStars(file, refill);
  // What the drawer and the side panel both list.
  const listed = () => ({ ...holes.listed(), here: here.shown(), stars: charted() });
  return { holes, topics, here, file, listed };
}

/** What a name leads to, tapped in the Galaxy or in a phone's row of them (`galaxyTopics.ts`). */
function picks(
  context: FeatureContext<'cards'>,
  to: {
    readonly go: Pick<GalaxyGoes, 'exoplanets' | 'winds'>;
    readonly holes: Pick<ReturnType<typeof blackHoleCensus>, 'browse'>;
    readonly figures: Pick<FigureView, 'pick'>;
    /** Out to the farthest galaxy measured, to a light on its way to us, and to the cosmic web. */
    readonly out: ReturnType<typeof waysOut>;
    readonly centre: Pick<ReturnType<typeof centreView>, 'pick'>;
    readonly travel: Pick<ReturnType<typeof galaxyTravel>, 'pick' | 'visitHole'>;
  },
) {
  return (id: string): void => {
    if (id.startsWith(COLOUR_PICK)) context.change(colouredBy(id));
    else if (id.startsWith(LIT_PICK)) context.change(litBy(id));
    else if (id === 'nearby') to.go.exoplanets();
    else if (id === 'winds') to.go.winds();
    else if (id === 'gas-stream') to.travel.visitHole('v616-mon');
    else if (id === 'black-holes') to.holes.browse();
    else if (id === 'distant' || id === 'light' || id === 'web') to.out[id]();
    else if (id.startsWith(SYSTEM)) openSystem(context, id.slice(SYSTEM.length));
    // A figure's name, or a name among the black hole's stars.
    else if (id === 'figure') to.figures.pick();
    else if (id.startsWith('centre-')) to.centre.pick(id);
    else to.travel.pick(id);
  };
}

/** Where a card's steps lead: about the Galaxy, in to a black hole, or home to the planets. */
const ways = (
  context: FeatureContext<'cards' | 'camera'>,
  {
    fly,
    faceOn,
    compare,
  }: {
    readonly fly: ReturnType<typeof flier>;
    readonly faceOn: () => void;
    readonly compare: (wind: WindId) => void;
  },
  { goInside, visitHole }: ReturnType<typeof galaxyTravel>,
  { browse }: ReturnType<typeof blackHoleCensus>,
  pickArm: GalaxyGoes['pickArm'],
): GalaxyGoes => ({
  goInside,
  visitHole,
  towardsCentre: fly(towardsCentre),
  faceOn,
  winds: () => {
    compare('padma');
  },
  blackHoles: browse,
  exoplanets: neighbourhood(context),
  solarSystem: solarSystem(context),
  pickArm,
});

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
    followingWave: state.wave !== null && state.ma === null,
    selected: state.galactic,
    known: state.colourBy === 'known',
    // A kind of star lit from the chart, which true colours alone show (#2341).
    lit: groupNumber(state.colourBy === 'light' ? state.lit : null),
    wind: state.outflow,
    atCentre: state.centre !== null && ma === 0,
    nebulae: canVisit(state) && ma === 0,
    // Before the earliest galaxy seen, the Galaxy too had not formed (#1950).
    formed: galaxiesShown(state.ageGyr ?? TODAY),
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
