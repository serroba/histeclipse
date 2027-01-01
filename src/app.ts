/** The page's wiring (#442): builds each part and lends it what it needs; e2e covers it. */
import { mountInterior } from './features/interior';
import { mountCosmos } from './features/universe';
import { mountExoplanets } from './features/exoplanets';
import { mountJourney } from './features/lifeJourney';
import { findRoutes, followFindHistory } from './features/findHistory';
import { retryingFetch } from './util/fetchJson';
import { startupCatalogues } from './data/startupCatalogues';
import { createDatingCard } from './ui/datingCard';
import { focusOf, ROUND_EARTH } from './globe/focus';
import { orbitsToggled } from './globe/smallBodies';
import { createGlobe } from './globe/scene';
import { loadImpacts } from './data/impacts';
import {
  DEEP_TIME,
  drawAll,
  FOCUS,
  FOUND_THE_WAY_IN,
  HISTORY,
  PATH,
  LAYERS_PANEL,
  placePin,
  momentChanged,
  momentKept,
  on,
  onChange,
  SKY_SHOWN,
  VIEW_SWITCH,
  VIEWPOINT,
  type Drawn,
} from './state/redraws';
import { createStore } from './state/store';
import { parseViewState } from './state/url';
import { createRedrawRequests } from './state/redrawRequests';
import { browserUrlWriter, createUrlSync } from './state/urlSync';
import { awayFromEarth, toggledLayer, withLayer, type ViewState } from './state/viewState';
import { element } from './ui/dom';
import { layOutPage } from './ui/pageLayout';
import { earthShaderFor, FEATURES, FINDER_STORIES } from './features';
import { deepChipsOf, mountFeatures } from './features/mounted';
import { featureChange, type AppCapabilities, type FeatureCore } from './features/feature';
import { arrivalSearch } from './explore/destinations';
import { viewOpener } from './explore/open';
import { createWelcome } from './ui/welcome';
import { createMarkerCard } from './ui/markerCard';
import { createViewSwitch } from './ui/viewSwitch';
import { countryRings, loadNamedPeriods } from './data/namedPeriods';
import { createWhySheet } from './ui/whySheet';
import { lazyImpactPaths } from './ui/impactPathsLazy';
import { lateDeltaT, lateEphemerides, lateTimeline, type PartContext } from './features/part';
import { mountBoundaries } from './features/boundaries';
import { mountTreeOfLife } from './features/treeOfLife';
import { createLifeEvidence, mountLife } from './features/life';
import { mountSky } from './features/sky';
import { mountAsteroids } from './features/asteroids';
import { mountBodies } from './features/bodies';
import { mountRecords } from './features/records';
import { mountCycle } from './features/cycle';
import { mountTimeBars } from './features/timeBars';
import { mountFamous } from './features/famous';
import { mountShower } from './features/shower';
import { mountWave } from './features/ligo';
import { mountTelescopeList } from './features/telescopes';
import { mountThings } from './ui/told/things';
import { createHoloceneNote } from './features/iceAges';
import { createCo2ArchiveFile, createPlateMasks } from './features/deepSurfaces';
import { createBorderFiles, createStatesNote } from './features/empires';
import { earthSurface } from './atlas/earth';
import { mountAtlas } from './atlas';
import { mountEarthProjection } from './ui/mountEarthProjection';
import { mountDeepTime } from './features/deepTime';
import { mountYears } from './features/years';
import { ECLIPSE_EARTH_PARTS, mountEclipses } from './features/eclipses';
import { createDayEvents } from './ui/dayEvents';
import { mountTexts } from './features/texts';
import {
  createAsking,
  createSourcesList,
  hereVersion,
  hereView,
  whyMoment,
  whyVersion,
  type HereData,
} from './features/whyHere';
import { bodiesSeen, mountMoment, namedPlace, observerOf, placeName } from './features/moment';
import { mountLayersPanel } from './features/layersPanel';
import { mountExplore } from './features/explore';
import { mountTimelineScale } from './features/timelineScale';
import {
  createNotices,
  createPanels,
  foldForSky,
  followHistory,
  keepCentred,
  listenForInput,
  openOverRegion,
} from './features/shell';
import { autoHideZoomLabels } from './ui/zoomLabels';
import { createZoomRail } from './ui/zoomRail';
import { railView } from './ui/railView';
import { createWaysLegend } from './ui/waysLegend';
export async function startApp(root: HTMLElement): Promise<void> {
  const base = import.meta.env.BASE_URL;
  const now = new Date();
  // The link as the reader opened it (a destination's, its view), before the view is written back.
  const openedSearch = arrivalSearch(window.location.search);
  const parsed = parseViewState(openedSearch, now);
  const store = createStore<ViewState>(parsed.state);
  const sync = createUrlSync(browserUrlWriter(window.location, window.history));
  // Parts ask each other to redraw by name, answered once each is mounted (#606).
  const redraws = createRedrawRequests(store);
  // A server error is asked once more, past the browser's copy of it.
  const fetchJson = retryingFetch((url, init) => fetch(url, init));
  // Full view: the panels hidden for a clear view, and the ways to bring them back.
  const panels = createPanels(root);
  const notices = createNotices();
  const { notify } = notices;
  const viewSwitch = createViewSwitch((choice) => {
    input.choose(choice);
  });
  // Why anything is on screen: the book marks beside things, and the panel they open.
  // The panel follows the view, so the link names the why open and opens it again.
  const whySheet = createWhySheet(
    (why) => {
      asking.request(why);
    },
    () => hereView(store.get(), hereData(), asking.related()),
    (id) => whyMoment(id, store.get()),
  );
  // Time's playing, kept by the years and deep time and asked of by the parts (#606).
  const time = lateTimeline(540);
  const ephemerides = lateEphemerides();
  // ΔT, loaded with the catalogues before anything is drawn (#606).
  const clock = lateDeltaT();
  const markerCard = createMarkerCard(() => deepTime.holdForReading());
  const partContext: PartContext = {
    base,
    fetchJson,
    fossilEvidence: { life: createLifeEvidence(base, fetchJson), show: markerCard.show },
    store,
    notify,
    timeline: time.timeline,
    ephemerides: ephemerides.ephemerides,
    deltaT: clock.deltaT,
    why: (id, label) => whySheet.mark(id, label),
    goToDeepTime(ma, layer, where, scale = 'all') {
      deepTime.enterDeepTime(ma, scale);
      // The layer on to mark it, and the globe turned to face it where it lay then.
      store.set((state) => ({ ...state, layers: withLayer(state.layers, layer, true) }));
      globe.flyTo(where);
    },
  };
  const sky = mountSky({
    ...partContext,
    bodiesSeen: (state) =>
      bodiesSeen(state, (jd) => clock.deltaT().terrestrialTime(jd), bodies.moon()),
    namedPlace,
    togglePanels: panels.toggle,
    marks: (state) => records.marks(state),
  });
  const impactPathsSheet = lazyImpactPaths(
    (craters) => {
      store.set((state) => ({ ...state, craters }));
    },
    (cratersIn) => {
      store.set((state) => ({ ...state, cratersIn }));
    },
    async () => {
      const [loaded, periods] = await Promise.all([
        loadImpacts(`${base}data/impacts.json`, fetchJson),
        loadNamedPeriods(`${base}data/periods.json`, fetchJson),
      ]);
      return { impacts: loaded, coasts: countryRings(periods) };
    },
    (ma, where) => {
      store.set((state) => ({ ...state, craters: null }));
      partContext.goToDeepTime(ma, 'impacts', where);
    },
    whySheet.mark('impacts', 'Impact craters'),
    notify,
  );
  const sources = createSourcesList(whySheet);
  const step = () => {
    sync.step();
  };
  const layersPanel = mountLayersPanel({
    ...partContext,
    step,
    goToSpan: (span) => {
      deepTime.goToSpan(span);
    },
    enterDeepTime: (ma, scale) => {
      deepTime.enterDeepTime(ma, scale);
    },
    setScale: (scale) => {
      deepTime.setScale(scale);
    },
    openStories: () => {
      life.openStories();
    },
    said: () => features.said(),
    // Each layer's load (#751), step (#909) and chip's words (#1159), as its feature has them.
    loads: () => features.loads(),
    briefs: () => features.briefs(),
    actions: () => features.actions(),
  });
  const stop = () => {
    deepTime.stopPlay();
    years.stop();
  };
  const interior = mountInterior(partContext, stop);
  const zoomRail = createZoomRail(
    {
      onInterior: interior.open,
      onZoom(distance, transition) {
        input.zoom(distance, transition);
      },
      onWhyHere() {
        asking.toggle();
      },
      onOrbits() {
        store.set((state) => orbitsToggled(state));
      },
      onSpacecraft() {
        store.set((state) => toggledLayer(state, 'spacecraft'));
      },
      onEarth() {
        store.set((state) => ({ ...state, ...ROUND_EARTH, view: 'free' }));
      },
    },
    layersPanel.rail,
  );
  // "Why here?": while on, a tap on the globe says what each layer has there.
  const scenes = () => ({ choose: input.choose, enter: deepTime.enterDeepTime });
  const asking = createAsking({ store, zoomRail, root, stop, sync, scenes });
  const waysLegend = createWaysLegend(whySheet.mark('ways', 'Ways of life'));
  const globeContainer = element('div', { class: 'globe', 'data-testid': 'globe' });
  const zoomLabels = autoHideZoomLabels(zoomRail.root, globeContainer);
  const globeStart = performance.now();
  const globe = createGlobe(globeContainer, {
    camera: store.get().camera,
    textureUrl: `${base}textures/earth-blue-marble-2048.webp`,
    moonTextureUrl: `${base}textures/moon-lroc-1k.jpg`,
    focus: focusOf(store.get()),
    // Earth shader parts (#379): the first view's eclipses at once, the rest when made (#1426).
    earthParts: earthShaderFor(ECLIPSE_EARTH_PARTS, store.get()),
  });
  performance.measure('viewer.globe', { start: globeStart });
  interior.connect(globe);
  const treeOfLife = mountTreeOfLife(partContext, () => deepTime.held, globe);
  const boundaries = mountBoundaries({ ...partContext, globe, deepAgain: redraws.ask('deepTime') });
  // Deep time (#445): its span and moment, playing through it, its bar and glance, Earth's
  // surface from the elevation maps and magnetic north.
  // Two files deep time itself asks about, shared with the plates' and the air's features.
  const plateMasks = createPlateMasks(base, fetchJson);
  const co2Archive = createCo2ArchiveFile(base, fetchJson, {
    notify,
    arrived: redraws.ask('deepTime'),
  });
  const deepTime = mountDeepTime({
    ...partContext,
    globe,
    chips: deepChipsOf(FEATURES),
    step: (joined) => {
      sync.step(joined);
    },
    marked: (on) => {
      bottom.dataset['deep'] = on ? 'on' : 'off';
    },
    header: (ma, story, when) => {
      moment.deepHeader(ma, story, when);
    },
    storyPlay: boundaries.play,
    storyDate: () => boundaries.storyDate() ?? features.storyDate(),
    bar: (state, moment) => ({
      ...features.deepBar(state, moment),
      chips: features.deep(state, moment),
    }),
    off: (state) => {
      features.deepOff(state);
    },
    layers: { finds: (state) => features.finds(state), spans: (state) => features.spans(state) },
    playAxis: (state) => features.playAxis(state),
    platesReach: () => plateMasks.reach(),
    watchFormation: () => features.watchFormation(store.get()),
    showCard: markerCard.show,
    loadArchive: () => {
      co2Archive.load();
    },
  });
  const life = mountLife({ ...partContext, globe, deepTime, stories: FINDER_STORIES });
  const opener = viewOpener({ store, deepTime, sync: () => sync, globe });
  boundaries.connect(opener);
  const openAnchor = opener.anchor;
  const records = mountRecords({
    ...partContext,
    root,
    globe,
    sky,
    layout: () => ({ hud, bottom }),
    stop,
    join: () => {
      sync.step(true);
    },
    flush: () => {
      sync.flush();
    },
  });
  const famous = mountFamous({
    ...partContext,
    eclipsesInYear: (kind, year) =>
      (kind === 'solar' ? solarCatalog : lunarCatalog).eclipsesInYear(year),
    flyToPicked(place) {
      eclipses.flyToPicked(place);
    },
    loaded: () => {
      eclipses.renderSelection(store.get());
    },
    openTablet: records.open,
  });
  const bodies = mountBodies({
    ...partContext,
    globe,
    zoomRail,
    refresh: redraws.ask('moment'),
    moonArrived: () => {
      const now = store.get();
      moment.show(now);
      showViewSwitch(now);
      sky.render(now);
    },
  });
  // The moment shown (#451): the header's date line, and what is placed by the moment.
  const moment = mountMoment({
    ...partContext,
    globe,
    now,
    atMoment: (state, terrestrial) => {
      bodies.setMoment(terrestrial);
      showBody(state);
      bodies.showOrbits(state, terrestrial);
      asteroids.show(state, terrestrial);
      features.show(state, terrestrial);
    },
    subsolar: (point) => {
      root.dataset['subsolar'] = point;
    },
  });
  const discover = (query: string) => explore.discover(query);
  const texts = mountTexts({ ...partContext, openAnchor, discover });
  const exoplanets = mountExoplanets(partContext);
  const cosmos = mountCosmos(partContext, stop);
  const explore = mountExplore({
    view: () => store.get(),
    skyTime: { store, stop, step, deltaT: clock.deltaT },
    insideEarth: interior.open,
    cosmos: cosmos.open,
    fetchJson,
    opener,
    pick: (key) => features.pick(key),
    search: texts.search,
    famous: famous.button,
    exoplanets: exoplanets.open,
    investigation: records.investigate,
    animals: life,
  });
  const welcome = createWelcome(window.location.search === '', explore.button);
  for (const tool of [explore.button, texts.search.button, layersPanel.button]) {
    tool.addEventListener('click', welcome.dismiss, { once: true });
  }
  const datingCard = createDatingCard();
  const shower = mountShower({
    ...partContext,
    globe,
    closeLayers: layersPanel.dialog.close.bind(layersPanel.dialog),
  });
  // A gravitational wave passing (#829): space stretched and squeezed, over the globe.
  const wave = mountWave({ ...partContext, globe, stop, sync, showCard: markerCard.show });
  const tell = mountThings(globeContainer);
  const telescopeList = mountTelescopeList({ ...partContext, tell });
  // Cliopatria borders for states and eclipses, and the last states shown on the years track.
  const borderFiles = createBorderFiles(base, fetchJson);
  const statesNote = createStatesNote(redraws.ask('years'));
  const holoceneNote = createHoloceneNote(redraws.ask('years'));
  // The years (#446): the track, playing them, travelling through them, and carbon-14 in the air.
  const years = mountYears({
    ...partContext,
    globe,
    datingCard,
    travelChanged: (now) => {
      features.show(now, moment.terrestrial());
      showLayers(now);
      features.deepOff(now);
    },
    statesSaid: () => statesNote.said(),
    holoceneText: () => holoceneNote.said(),
    land: deepTime.land,
    step,
  });
  // The bar tracks each body's cycle (#447) or spacecraft launches (#702).
  const history = { ...years.track, stop: years.stop };
  const cycle = mountCycle({ ...partContext, moment: () => moment.terrestrial(), history });
  const launches = mountTimeBars({ ...partContext, history, step });
  // The eclipses (#447): the year's on the bar, picking one, and the moment shown of it.
  const days = createDayEvents(openAnchor);
  const eclipses = mountEclipses({
    ...partContext,
    globe,
    catalogs: () => ({ lunar: lunarCatalog, solar: solarCatalog }),
    famous: () => famous.list(),
    placeName,
    territoryOf: (name, shown) => borderFiles.territoryOf(name, shown),
    centuryFor: (year) => borderFiles.centuryFor(year),
    timelineButtons: [famous.button, records.button],
    timelineExtras: [years.track.extras, cycle.extras, launches.extras],
  });
  eclipses.timeline.append(days.root);
  const { hud, hudActions, bottom, add } = layOutPage(root, {
    under: [
      globeContainer,
      sky.container,
      zoomRail.root,
      mountEarthProjection(store, globe.projection),
      ...treeOfLife.elements,
      ...life.elements,
      impactPathsSheet.element,
      ...boundaries.elements,
      whySheet.dialog,
    ],
    header: {
      home: base,
      tools: [explore.button, layersPanel.button, texts.search.button],
      moreTools: [life.button, boundaries.button, panels.fullView],
      date: explore.timeTrigger(moment.dateText),
      time: moment.timeText,
      context: explore.context,
      detail: moment.detailText,
      welcome: welcome.root,
      actions: [layersPanel.chips],
      viewSwitch: viewSwitch.root,
      skyControls: sky.controls,
      bodySwitches: [treeOfLife.perspective, ...bodies.switches],
      skyCaptions: sky.captions,
      recordsBanner: records.banner,
      sources: sources.list,
      textsHere: texts.here,
      evidence: deepTime.evidence,
    },
    between: [notices.list, deepTime.glance, deepTime.hypotheses, panels.showControls],
    bottom: {
      eclipseCard: eclipses.card,
      eclipseScrubber: eclipses.scrubber,
      holocene: [
        deepTime.yearsScale,
        bodies.bar,
        waysLegend.root,
        ...years.rows,
        cycle.root,
        launches.root,
        eclipses.timeline,
      ],
      deepBar: deepTime.bar,
    },
    over: [
      famous.dialog,
      texts.search.dialog,
      records.dialog,
      layersPanel.dialog,
      ...explore.dialogs,
      markerCard.dialog,
      datingCard.dialog,
      shower.container,
      shower.stage,
      ...[wave, interior, exoplanets, cosmos].flatMap(({ elements }) => elements),
    ],
  });
  const timelineScale = mountTimelineScale(bottom, hud, years.stop, store, globe);
  parsed.warnings.forEach((warning) => {
    notify(warning);
  });

  // The features on the contract (#380): mounted once, shown with each moment, picked by kind.
  const featureCore: FeatureCore = {
    base,
    fetchJson,
    globe,
    notify,
    change: featureChange(store, sync),
    refresh: () => {
      const now = store.get();
      moment.show(now);
      if (now.ma !== null) deepTime.show(now);
      showLayers(now);
      showSheets(now);
    },
  };
  // What a feature may ask for by name (#909): each is lent only those in its `needs`.
  const earth = earthSurface(globeContainer, globe);
  const capabilities: AppCapabilities = {
    cards: {
      show: markerCard.show,
      evidence: explore.evidence,
      unfold: treeOfLife.unfold,
      ...findRoutes(window.history, store, opener, (key) => features.pick(key)),
      open: () => markerCard.dialog.open,
      tell,
      atlas: mountAtlas(store, deepTime, earth, base),
    },
    anchors: { open: openAnchor },
    camera: globe,
    ephemerides: ephemerides.ephemerides,
    timeline: time.timeline,
    zoomRail,
    tree: {
      openLineages: treeOfLife.openLineagesAt,
      loadGroup: treeOfLife.loadGroup,
    },
    settledLand: globe,
    evenLight: globe,
    deepTime: {
      enter: deepTime.enterDeepTime,
      again: redraws.ask('deepTime'),
      goTo: (ma, layer, where) => {
        partContext.goToDeepTime(ma, layer, where);
      },
      play: (ma, scale, maPerSecond) => {
        deepTime.playFrom(ma, scale, maPerSecond);
      },
      ...deepTime.held,
      chartSlot: deepTime.chartSlot,
      reportStory: life.reportStory,
    },
    strikes: {
      playImpact: (spec) => globe.playImpact(spec),
      flyTo: globe.flyTo.bind(globe),
      zoomTo: globe.zoomTo.bind(globe),
      setInsets: globe.setInsets.bind(globe),
      on: globeContainer,
    },
    radiocarbon: { curves: () => years.curves() },
    datingCard,
    carbonGlow: globe,
    shower: { watch: shower.watch },
    overPage: { add },
    stateBorders: borderFiles,
    yearsTrack: { ...statesNote, ...years.lane },
    whyHere: {
      again: () => {
        if (store.get().why === 'here') whySheet.show('here', hereVersion(store.get(), hereData()));
      },
    },
    iceAgeEarth: globe,
    temperatureMaps: globe,
    holoceneNote,
    plateOutlines: globe,
    plateMasks,
    co2Archive,
    waysKey: waysLegend,
  };
  const featuresStart = performance.now();
  const features = mountFeatures(FEATURES, featureCore, capabilities);
  performance.measure('viewer.features', { start: featuresStart });
  const asteroids = mountAsteroids({ ...partContext, globe, showCard: markerCard.show });
  const [deltaT, lunarCatalog, solarCatalog] = await startupCatalogues(base, fetchJson);
  clock.bind(deltaT);
  famous.load();

  globe.onMarkerPick(features.pick);
  globe.onMarkerPick(asteroids.pick);
  opener.onPick(asteroids.pick);
  opener.onPick(features.pick);
  opener.onPick(life.pick);

  /** Away from Earth (or at Earthrise, #1465): Earth's own bits rest, and the body in view shows. */
  function showBody(state: ViewState): void {
    const away = awayFromEarth(state);
    timelineScale.render(state);
    cycle.show(state);
    launches.show(state);
    days.render(state.time.date.year);
    hudActions.hidden = away;
    bodies.show(state);
  }

  /** What the layers have loaded, for "Why here?" to read. */
  function hereData(): HereData {
    return { features: features.here(store.get()) };
  }

  /** The sky, entered or left: the globe makes way for it. */
  function showSky(state: ViewState, previous: ViewState | null): void {
    foldForSky(hud, previous?.mode, state.mode);
    globeContainer.hidden = state.mode === 'sky';
    sky.render(state);
  }

  /** The sheets the view names open: the impacts' paths, the boundaries, and the why. */
  function showSheets(state: ViewState): void {
    impactPathsSheet.show(state.craters, state.ma ?? 0, state.cratersIn);
    boundaries.render(state);
    whySheet.show(state.why, whyVersion(state, hereData));
  }

  /**
   * The views offered, the Moon's own too: picking one asks for its theory (#981). Not in deep
   * time, whose sky and Moon are not drawn: there the globe is the view (#1154).
   */
  function showViewSwitch(state: ViewState): void {
    viewSwitch.render(state, true);
  }

  /** The Layers panel, and Explore's view of the layers. */
  function showLayers(state: ViewState): void {
    layersPanel.show(state);
    zoomRail.setLayers(layersPanel.railOffered());
    explore.show(state);
  }

  time.bind({ years, deepTime, launches });
  ephemerides.bind(bodies);
  redraws.answer('moment', moment.show);
  redraws.answer('deepTime', deepTime.show);
  redraws.answer('years', years.show);
  redraws.answer('layers', showLayers);

  // What is drawn as the view changes, in this order (#474): each when what it watches changes.
  const drawn: readonly Drawn[] = [
    // The moment worked out again shows every feature; kept, those whose watches changed.
    { name: 'moment', when: momentChanged, draw: moment.show },
    {
      name: 'features',
      when: momentKept,
      draw: (state, was) => {
        features.redraw(state, was, moment.terrestrial());
      },
    },
    { name: 'deepTime', when: on(DEEP_TIME), draw: deepTime.show },
    { name: 'sky', when: on(SKY_SHOWN), draw: showSky },
    {
      name: 'focus',
      when: onChange(FOCUS),
      draw: (state) => {
        globe.setFocus(focusOf(state));
      },
    },
    { name: 'bodies', draw: bodies.render },
    asteroids,
    { name: 'layers', when: on(LAYERS_PANEL), draw: showLayers },
    { name: 'yearsSettle', draw: years.settle },
    {
      name: 'zoomRail',
      draw: (state) => {
        zoomRail.render(railView(state, globe.tileLimits !== null));
        zoomLabels(state.camera.distance);
      },
    },
    { name: 'sources', draw: sources.show },
    { name: 'texts', draw: texts.show },
    { name: 'body', draw: showBody },
    { name: 'sharpen', draw: bodies.sharpen },
    { name: 'asking', draw: asking.render },
    { name: 'wave', when: on(wave.watches), draw: wave.render },
    { name: 'interior', when: on(interior.watches), draw: interior.render },
    { name: 'cosmos', when: on(cosmos.watches), draw: cosmos.render },
    { name: 'exo', when: on(exoplanets.watches), draw: exoplanets.render },
    { name: 'telescopes', when: on(telescopeList.watches), draw: telescopeList.render },
    { name: 'tree', when: on(treeOfLife.watches), draw: treeOfLife.render },
    { name: 'life', when: on(life.watches), draw: life.render },
    { name: 'sheets', draw: showSheets },
    // The time changed elsewhere (the year typed, the slider) ends the cycle's play.
    { name: 'cycle', draw: cycle.render },
    { name: 'launches', draw: launches.render },
    { name: 'years', when: on(HISTORY), draw: years.show },
    { name: 'path', when: onChange(PATH), draw: moment.showPath },
    placePin(globe),
    {
      name: 'viewpoint',
      when: on(VIEWPOINT),
      draw: (state) => {
        globe.setViewpoint(state.view, state.stand);
      },
    },
    { name: 'viewSwitch', when: on(VIEW_SWITCH), draw: showViewSwitch },
    { name: 'records', draw: records.render },
    { name: 'eclipses', draw: eclipses.render },
    { name: 'url', draw: sync.update.bind(sync) },
    { name: 'welcome', when: onChange(FOUND_THE_WAY_IN), draw: welcome.dismiss },
  ];
  store.subscribe((state, previous) => {
    drawAll(drawn, state, previous);
  });
  mountJourney(store, opener, FEATURES, features.pick, markerCard);
  const drawStart = performance.now();
  drawAll(drawn, store.get(), null);
  performance.measure('viewer.draw', { start: drawStart });
  sync.flush();

  keepCentred({
    root,
    top: hud,
    bottom,
    zoomRail: zoomRail.root,
    onInsets: (above, below, left) => {
      earth.insets(above, below, left);
      sky.setInsets(above, below);
    },
  });

  const input = listenForInput({
    store,
    globe,
    panels,
    openSearch: () => {
      texts.search.open();
    },
    asking: () => asking.on(),
    selected: (state) => eclipses.selected(state),
    sky: { observer: observerOf, aimAt: (state, target) => sky.aimAt(state, target) },
  });
  // A first visit whose link names no view of its own opens over the reader's region.
  openOverRegion({
    search: openedSearch,
    base,
    fetchJson,
    store,
    flyTo: globe.flyTo.bind(globe),
  });
  followHistory({ window, store, sync, globe });
  records.followLinks();
  followFindHistory(window, markerCard.dialog, features.pick);
}
