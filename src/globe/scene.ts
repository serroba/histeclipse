/**
 * The WebGL globe: Earth lit by the Sun at a given moment, with orbit controls.
 * Rendering-only code. The math it relies on lives in tested modules (`geo.ts`,
 * `astro/sun.ts`); this file is exercised by the Playwright suite in a real browser.
 */

import { Playback } from './playback';
import { createC14Glow } from './c14Glow';
import type { IUniform, Mesh } from 'three';
import {
  LinearFilter,
  PerspectiveCamera,
  TextureLoader,
  type Object3D,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { CAMERA_DISTANCE_RANGE, type Body, type GlobeCamera } from '../state/viewState';
import { ORBITING } from '../astro/planets';
import { isMoonBody, moonsInView } from './moonLook';
import type { GlobeLayer, LayerCore } from './layerHost';
import { capturing, type LayerCapabilities, lend, needsOf } from './layerCapabilities';
import { createMoonMeshes } from './moonMeshes';
import { createDwarfMeshes } from './dwarfMeshes';
import { isDwarfPlanet, type DwarfOrbits } from '../astro/dwarfPlanets';
import type { MoonOrbits } from '../astro/moonOrbits';
import { createOrbitLoops } from './orbitLoops';
import { Picking } from './picking';
import { createSunMeshes } from './sunMeshes';
import { BodyMaps } from './bodyMaps';
import { setUpRenderer } from './rendererSetup';
import { ScreenLabels, settleSizes } from './screenLabels';
import { createPlanetMeshes } from './planetMeshes';
import { EarthSurfaces } from './earthSurfaces';
import { installEarthFold } from './earthFold';
import { createMoonMesh } from './moonMesh';
import { moonReliefPart } from './moonRelief';
import { createEarthTileLayer } from './earthTiles';
import { createReliefTileLayer } from './reliefTileLayer';
import { BodiesInSpace } from './bodiesInSpace';
import { createSpinAxis, PlacePin } from './earthMarks';
import {
  createEarthMeshes,
  earthSizer,
  MOON_RGB,
  plainTexture,
  type EarthPartsGiven,
} from './earthMesh';
import { EarthOverlays } from './earthOverlays';
import { CameraRig } from './cameraRig';
import { horizonPart } from './horizon';
import { delegate } from './delegate';
import { focusFrames, type Focus } from './focus';
import { Stage } from '../stage/stage';
import { tileLimits } from './tileLimits';
import './spaceMarkers.css';
import type { Globe } from './globe';

export function createGlobe(
  container: HTMLElement,
  options: {
    readonly camera: GlobeCamera;
    readonly textureUrl: string;
    readonly moonTextureUrl: string;
    readonly focus: Focus;
    /** The features' parts of the Earth shader (#379): built in from the start, or when asked for. */
    readonly earthParts?: EarthPartsGiven;
  },
): Globe {
  // No preserveDrawingBuffer: a buffer copy every frame, which stalls slow and mobile GPUs.
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: true,
    logarithmicDepthBuffer: true,
  });
  setUpRenderer(renderer, window.devicePixelRatio, import.meta.env.DEV || navigator.webdriver);
  const stage = new Stage(container, {
    renderer,
    // With a logarithmic depth buffer one camera spans metres above the ground to the cosmic web.
    camera: new PerspectiveCamera(35, 1, 1e-4, CAMERA_DISTANCE_RANGE.max * 4),
    styleSize: false,
  });
  const { scene, camera } = stage;
  const invalidate = stage.invalidate.bind(stage);

  // The maps are the largest downloads; the globe draws at once in plain colours and takes
  // each map as it arrives, so nothing else waits on them. Both load side by side.
  const loader = new TextureLoader();
  const earthMap = loader.loadAsync(options.textureUrl);
  const moonMap = loader.loadAsync(options.moonTextureUrl);
  const moonTexture = plainTexture(MOON_RGB);

  const sunDirection = new Vector3(1, 0, 0);
  // 1 in deep time: the globe lit evenly, with no day and night.
  const evenLight = { value: 0 };
  // Shared by the Earth and Moon shaders; set with the bodies each moment.
  const moonPosition = new Vector3();
  const sunPosition = new Vector3(1e5, 0, 0);
  // The maps painted over Earth's surface: history's and deep time's (#379).
  const overlays = new EarthOverlays({
    uniforms: (): Record<string, IUniform> => earth.material.uniforms,
    invalidate,
    dataset: container.dataset,
  });
  const { earth, atmosphere, plainMap, partUniforms, buildDeepTime } = createEarthMeshes(
    { sunDirection, evenLight, moonPosition, sunPosition },
    overlays.texture,
    options.earthParts ?? { now: [] },
  );
  scene.add(earth, atmosphere);
  // Deep time's surfaces and the rest beyond today's imagery (#379).
  const surfaces = new EarthSurfaces({
    uniforms: earth.material.uniforms,
    evenLight,
    dataset: container.dataset,
    // Maps that hold data, not colour: no colour space, and linear filtering so the coast falls
    // between the sea's last byte and the land's first.
    load: (url) =>
      new TextureLoader().loadAsync(url).then((loaded) => {
        loaded.minFilter = LinearFilter;
        loaded.magFilter = LinearFilter;
        loaded.generateMipmaps = false;
        return loaded;
      }),
    invalidate,
    buildDeepTime,
  });
  // Close up, Earth's full-size map in tiles over its own (#568), or today's heights (#1016), as
  // many as the device takes on (#578); how many are drawn, were fetched and are kept, for tests.
  const { maxTextureSize } = renderer.capabilities;
  const limits = tileLimits(maxTextureSize, matchMedia('(pointer: coarse)').matches);
  const tileOptions = (name: string) => ({
    limits,
    pixels: () => renderer.domElement.height,
    requestRender: invalidate,
    report: (...counts: number[]) => (container.dataset[name] = counts.join('/')),
  });
  const earthTiles = createEarthTileLayer(earth, {
    ...tileOptions('earthTiles'),
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
  });
  const reliefTiles = createReliefTileLayer(earth, tileOptions('reliefTiles'));

  // Deep time: Earth's spin axis, its poles' labels clear of the panels (#1743).
  const spinAxis = createSpinAxis(() => rig.insets);
  scene.add(spinAxis);

  // The chosen place: a small pin standing on the ground.
  const pin = new PlacePin(container.dataset);
  earth.add(pin.mesh);

  // Where cosmic rays make carbon-14, when asked.
  const c14Glow = createC14Glow();
  earth.add(c14Glow.mesh);

  // The Moon, its near side to Earth but for its libration (#379, #1465).
  const moon = createMoonMesh(moonTexture, sunPosition);
  scene.add(moon);

  const sunMeshes = createSunMeshes(scene);
  const { sun, corona } = sunMeshes;
  const planets = createPlanetMeshes(scene);
  const moonSystems = createMoonMeshes(scene);
  const dwarfs = createDwarfMeshes(scene);
  const bodyMeshes: Record<Body, Mesh> = {
    earth,
    moon,
    sun,
    ...planets.meshes,
    ...moonSystems.meshes,
    ...dwarfs.meshes,
  };
  // What the bodies wear: their first maps, the sharper ones, and the views (#239, #258).
  const maps = new BodyMaps(
    {
      dataset: container.dataset,
      earth: earth.material.uniforms,
      moon: moon.material.uniforms,
      planets,
      moons: moonSystems,
      dwarfs,
      anisotropy: renderer.capabilities.getMaxAnisotropy(),
      invalidate,
    },
    { earth: earthMap, moon: moonMap, plainEarth: plainMap, plainMoon: moonTexture },
  );
  const orbitLoops = createOrbitLoops(scene);
  // Where the Sun, the Moon, the planets and their moons are, placed for each moment.
  const space = new BodiesInSpace({
    sunMeshes,
    moon,
    planets,
    dwarfs,
    moonSystems,
    orbits: orbitLoops.group,
    meshes: bodyMeshes,
    sunPosition,
    moonPosition,
    earthUniforms: earth.material.uniforms,
    dataset: container.dataset,
  });

  function hiddenInDeepTime(): Object3D[] {
    return [sun, corona, moon, orbitLoops.group, ...Object.values(planets.meshes)];
  }

  // What is written over the picture (#379): the bodies' markers, and the layers' names.
  const labels = new ScreenLabels({
    container,
    camera,
    meshes: bodyMeshes,
    focus: () => rig.focus,
    insets: () => rig.insets,
    requestBody,
    place: () => pin.place(),
    invalidate,
  });
  // The layers added (#379), and what they lay out after each frame: declared before the first.
  const afterRenders: (() => void)[] = [];
  const layers: GlobeLayer<never>[] = [];

  // Picking with the pointer: before the orbit controls, which listen to the same events.
  const picking = new Picking({
    canvas: renderer.domElement,
    get camera() {
      return horizon.pickCamera;
    },
    meshes: bodyMeshes,
    deepTime: () => surfaces.deepTime,
    focus: () => rig.focus,
    viewpoint: () => rig.viewpoint,
    release: () => rig.release(),
  });
  function requestBody(body: Body): void {
    picking.requestBody(body);
  }

  // The bodies, and the craft the spacecraft layer holds (#796): a camera on it rides along.
  const frames = focusFrames(
    {
      frame: (body) => space.frame(body),
      ready: (body) => systemOf(body)?.ready() ?? (body === 'earth' || bodyMeshes[body].visible),
    },
    (move) => {
      rig.beforeBodiesMove(null);
      move();
      rig.afterBodiesMove();
      stage.invalidate();
    },
  );

  const rig = new CameraRig({
    camera,
    container,
    controls: new OrbitControls(camera, renderer.domElement),
    world: {
      ...frames,
      place: () => pin.place(),
      moonVisible: () => moon.visible,
      invalidate,
    },
    focus: options.focus,
    start: options.camera,
    tiled: limits !== null,
    lessMotion: () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  });

  // The impacts and the shower playing on Earth (#314).
  const playback = new Playback({
    earth,
    pin: pin.mesh.material,
    dataset: container.dataset,
    resolution: () => renderer.getSize(new Vector2()),
    invalidate,
    cover: stage.cover.bind(stage),
  });

  // Each frame: what plays, the camera; around each drawing: tiles, shade, what is placed over it.
  stage.add(playback, 'playback');
  stage.add(rig, 'camera');
  // Earthrise from lunar orbit (#1464): the Moon's ground in relief round its east limb.
  stage.add(moonReliefPart(moon, camera, container, stage, options.moonTextureUrl), 'moonRelief');
  let hidden: Object3D[] = [];
  stage.add({
    name: 'globe',
    resize: labels.resize,
    beforeRender(now) {
      surfaces.setDetailView(
        camera.position.length(),
        camera.fov,
        renderer.domElement.height,
        maxTextureSize,
      );
      const relief = reliefTiles.update(camera, surfaces.todaysGround && earth.visible, now);
      const more = earthTiles.update(camera, !surfaces.deepTime && earth.visible, now) || relief;
      // 1 when the camera looks at the Sun from Earth's side, as SDO did; −1 from behind.
      container.dataset['sunFacing'] = sunMeshes.shade(camera).toFixed(3);
      // In deep time the Sun, Moon and planets are where they are today, which says nothing
      // about then: they are left out, markers too.
      hidden = surfaces.deepTime ? hiddenInDeepTime().filter((object) => object.visible) : [];
      if (horizon.active && spinAxis.visible) hidden.push(spinAxis);
      for (const object of hidden) object.visible = false;
      return more;
    },
    afterRender() {
      labels.placeMarkers();
      for (const object of hidden) object.visible = true;
      labels.placeSurfaceLabels();
      showMoonPaths();
      for (const place of afterRenders) place();
      if (maps.earthMapped) container.dataset['rendered'] = 'true';
    },
  });
  const horizon = stage.add(horizonPart(stage));
  const surface = { container, earth, atmosphere, pin: pin.mesh };
  const projection = installEarthFold(stage, { ...surface, rig, picking, tiled: limits !== null });

  /** What places a body that is placed with others (#1329): the moons', the dwarf planets'. */
  function systemOf(body: Body): { ready(): boolean } | null {
    return isMoonBody(body) ? moonSystems : isDwarfPlanet(body) ? dwarfs : null;
  }

  /** The moons' paths about the planet in view (or the moon's); Pluto's with the Sun in view. */
  function showMoonPaths(): void {
    moonSystems.showPaths(moonsInView(rig.focus));
    dwarfs.showPaths(rig.focus === 'sun' || container.dataset['orbits'] !== 'off');
    container.dataset['moonPaths'] = String(moonSystems.pathsShown());
    container.dataset['dwarfPaths'] = String(dwarfs.pathsShown());
  }

  stage.observeResize();
  stage.resize();
  rig.place(options.camera);
  stage.start(true);

  const host: LayerCore & LayerCapabilities = {
    scene,
    camera,
    container,
    focus: () => rig.focus,
    bodyFrame: (body) => space.named(body),
    sunPosition: () => sun.position,
    spinAxis,
    onEarth: earth,
    moonPosition: (moon, target) => moonSystems.meshes[moon].getWorldPosition(target),
    requestBody,
    holdCraft: frames.hold,
    holdPoint: frames.holdPoint,
    captureAround: capturing(renderer, scene),
    holdToSun: space.holdToSun,
    spaceToScene: () => space.spaceToScene(),
    requestRender: invalidate,
    afterRender(place) {
      afterRenders.push(place);
    },
    layOutNames: labels.layOutNames,
    pickable: picking.pickable.bind(picking),
    deepPaint: (order) => overlays.deep.add(order),
    historyPaint: (order) => overlays.history.add(order),
    surfaceLabels: labels.surfaceLabels,
    surfaceSlot: labels.surfaceSlot,
    measure: settleSizes,
    maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
    showSunImage(image) {
      sunMeshes.showImage(image);
      stage.invalidate();
    },
    setHorizon: horizon.setHorizon,
    coverEarth: stage.coverFor('tree'),
    earthSize: earthSizer([earth, atmosphere], stage),
    drawOver(drawn, seenBy) {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(drawn, seenBy);
      renderer.autoClear = true;
    },
    renderToTexture(target, drawn, seenBy) {
      renderer.setRenderTarget(target);
      renderer.render(drawn, seenBy);
      renderer.setRenderTarget(null);
    },
    earthPart: partUniforms,
  };

  return {
    projection,
    ...delegate(rig, ['setInsets', 'setFocus', 'setViewpoint', 'flyTo', 'zoomTo']),
    ...delegate(picking, ['onBodyClick', 'onEmptyTap', 'onMarkerPick', 'onPlacePick']),
    ...delegate(maps, [
      'showPlanetView',
      'showMoonView',
      'setSaturnRings',
      'sharpenPlanet',
      'setBodyMap',
      'wearMap',
    ]),
    ...delegate(surfaces, [
      'prefetch',
      'setEvenLight',
      'setTemperature',
      'setShelf',
      'setIce',
      'setSeaIce',
      'setPlates',
      'setUncharted',
      'setSketch',
    ]),
    ...delegate(playback, ['playImpact', 'playShower', 'controlShower']),
    ...delegate(overlays, ['setSettled']),
    canvas: renderer.domElement,
    maxTextureSize,
    tileLimits: limits,
    setEarthTiles: (tiles, folder) => {
      if ('offset' in tiles) reliefTiles.enable(tiles, folder);
      else earthTiles.enable(tiles, folder);
    },
    setSunDirection([x, y, z]) {
      sunDirection.set(x, y, z).normalize();
      stage.invalidate();
    },
    setOrbits(paths) {
      orbitLoops.set(paths);
      // The moons' orbits go with the planets' (#335).
      moonSystems.showAllPaths(paths !== null);
      container.dataset['orbits'] = paths === null ? 'off' : String(ORBITING.length);
      stage.invalidate();
    },
    setSpace(bodies) {
      // Keep a far camera still among the stars (or with the Sun, #998): carry it as Earth turned.
      rig.beforeBodiesMove(space.turnSince(bodies));
      space.place(bodies);
      rig.afterBodiesMove();
      stage.invalidate();
    },
    setC14Glow(profile) {
      c14Glow.set(profile);
      container.dataset['c14Glow'] =
        profile === null ? 'off' : profile.map((value) => value.toFixed(2)).join(' ');
      stage.invalidate();
    },
    setDeepTime(surface) {
      surfaces.setDeepTime(surface);
      rig.setDeepTime(surfaces.deepTime);
      spinAxis.visible = surfaces.deepTime;
      stage.invalidate();
    },
    addLayer(factory) {
      const layer = factory(lend(host, needsOf(factory)));
      layers.push(layer);
      return layer;
    },
    setBodyOrbits(kind, orbits) {
      if (kind === 'moons') moonSystems.setOrbits(orbits as MoonOrbits | null);
      else dwarfs.setOrbits(orbits as DwarfOrbits | null);
      // A link to a moon waits for its orbit; the bodies may not be placed again, time at rest.
      rig.settleFocus();
      stage.invalidate();
    },
    setLocation(place) {
      pin.set(place);
      stage.invalidate();
    },
    setCamera(state, transition) {
      if (transition === 'instant') rig.place(state);
      else rig.glideTo(state);
    },
    onCameraChange: rig.onChange.bind(rig),
    dispose() {
      // The frames, the parts (what plays, the camera) and the renderer.
      stage.dispose();
      plainMap.dispose();
      moonTexture.dispose();
      c14Glow.dispose();
      for (const layer of layers) layer.dispose?.();
      labels.dispose();
      renderer.domElement.remove();
    },
  };
}
