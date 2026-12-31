/**
 * What the globe offers the things drawn on it (#379). A layer gets the scene, the page element
 * around it and a few services, and draws itself; the globe does not need a method for it.
 * New things drawn on the globe are layers; the globe's own `set…` methods only shrink.
 */

import type {
  Camera,
  Group,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderTarget,
} from 'three';

import './nameLabels.css';
import type { SurfaceLabel } from './labelWrites';
export type { SurfaceLabel } from './labelWrites';

import type { MoonName, MoonPlanet } from '../astro/moonOrbits';
import type { GeoPoint } from '../core/geo';
import type { ReliefPainter } from './reliefPaint';
import type { PaintSlot } from './paintSlots';
import type { EarthPart, PartUniforms } from './earthParts';
import type { LayerCapabilities, LayerCapability } from './layerCapabilities';
import type { NamedBody } from '../data/planetNames';
import type { Body } from '../state/viewState';

export type Triple = readonly [number, number, number];

/** A name on screen that a tap picks, measured once. */
interface NameLabel {
  readonly element: HTMLButtonElement;
  readonly width: number;
  readonly height: number;
}

/** What the globe lends every layer; one or two layers' needs are `LayerCapabilities`. */
export interface LayerCore {
  readonly scene: Scene;
  /** The camera the globe draws with; read it, the globe moves it. */
  readonly camera: PerspectiveCamera;
  /** The element the globe draws in; labels go inside it. */
  readonly container: HTMLElement;
  /** The body the view is on. */
  focus(): Body;
  /**
   * Where a named body or a planet with moons is, how it is turned, its radius (scene units), and
   * whether it is drawn.
   */
  bodyFrame(body: NamedBody | MoonPlanet): {
    readonly position: Vector3;
    readonly rotation: Quaternion;
    readonly radius: number;
    readonly shown: boolean;
  };
  /** Where the Sun is in the scene. */
  sunPosition(): Vector3;
  /** Earth's spin axis in deep time, its poles marked; what is added to it shows with it. */
  readonly spinAxis: Group;
  /** Earth itself: what is added turns with it (Earth radii, as `geoToVector` gives a place). */
  readonly onEarth: { add: (...objects: Parameters<Scene['add']>) => unknown };
  /** Where a planet's moon is in the scene, written into `target`. */
  moonPosition(moon: MoonName, target: Vector3): Vector3;
  /** Ask to fly to a body, as a tap on it does. */
  requestBody(body: Body): void;
  /** A far camera turning with the Sun–Earth line as time moves (#998), not still among the stars. */
  holdToSun(on: boolean): void;
  /** J2000 km from Earth's centre to scene units, for the moment shown; null until there is one. */
  spaceToScene(): ((km: Triple) => Triple) | null;
  /** Draw a new frame soon. */
  requestRender(): void;
  /** Run after each frame is drawn, to lay out what follows the camera. */
  afterRender(place: () => void): void;
  /** Show each name, in order, where it is on screen, clear of the panels and of those shown. */
  layOutNames(
    names: readonly { readonly scene: Vector3; readonly label: NameLabel | undefined }[],
    layer: HTMLElement,
  ): void;
  /** Taps on `[data-pick]` elements inside `element` reach the globe's marker-pick listeners. */
  pickable(element: HTMLElement): void;
  /**
   * Pin labels inside `layer` to Earth's surface, laid out with all the others after each frame
   * and given room in `priority` order (see SURFACE_PRIORITY).
   */
  surfaceLabels(priority: number, layer: HTMLElement): SurfaceLabels;
  /**
   * A place for labels on Earth's surface that the layer makes and keeps itself, laid out with
   * the others in `priority` order: set them now (placed at once) and again when they change.
   */
  surfaceSlot(priority: number): { set(labels: readonly SurfaceLabel[]): void };
  /**
   * Read each label's size, then hide them all: one layout for the lot. Show each unseen
   * (`visibility: hidden`) and in the page first.
   */
  measure(labels: readonly SurfaceLabel[]): void;
  /**
   * The uniforms of a part of the Earth shader (#379), which the globe was given when made: set
   * their `value`s, then ask for a frame.
   */
  earthPart<Uniforms extends PartUniforms>(part: EarthPart<Uniforms>): Uniforms;
  /**
   * Draw `scene` as `camera` sees it over the frame just drawn, its depth its own: for a craft
   * close up (#796), in metres, which the scene's Earth radii cannot hold apart. Call it from
   * `afterRender`, so it lands on the same frame.
   */
  drawOver(scene: Scene, camera: Camera): void;
  /** Draw `scene`, as `camera` sees it, into `target` now, not on screen: a texture to draw with. */
  renderToTexture(target: WebGLRenderTarget, scene: Scene, camera: Camera): void;
  /** The most anisotropic filtering the GPU offers, for textures a layer loads. */
  readonly maxAnisotropy: number;
  /**
   * A place on the history map painted over Earth's surface, under the states, painted in
   * `order` (see HISTORY_PAINT_ORDER) whenever any part of the map changes.
   */
  historyPaint(order: number): PaintSlot<HistoryPainter>;
  /**
   * A place on the deep-time map painted over Earth's surface, painted in `order` (see
   * DEEP_PAINT_ORDER) whenever any part of it changes.
   */
  deepPaint(order: number): PaintSlot<DeepPainter>;
}

/** Paints a layer's part of the deep-time map. */
export type DeepPainter = (canvas: HTMLCanvasElement) => void;

/** The order the deep-time map's parts are painted in, lower first. */
export const DEEP_PAINT_ORDER = {
  settled: 0,
  plateBoundaries: 5,
  iceOutlines: 10,
  // Where an animal's living kinds are recorded today (#1350): over the land, under the routes.
  living: 15,
  routes: 20,
} as const;

/** Paints a layer's part of the history map; `statesOver` when the states are drawn on top. */
export type HistoryPainter = ((canvas: HTMLCanvasElement, statesOver: boolean) => void) & {
  /** A finer version of an opaque map, when it is the top layer. */
  readonly relief?: ReliefPainter;
};

/** The order the history map's parts are painted in, lower first; the states go over them all. */
export const HISTORY_PAINT_ORDER = {
  energyBackdrop: -1, // Dim the globe below any other overlays while comparing energy rates.
  rocks: 0,
  ways: 10,
  dates: 20,
  frozenGround: 30,
  // Where rain, drought and extreme days have changed (#530): over the ground, under the sea's.
  rain: 35,
  // How much water the land holds (#506): over the ground, under the sea's.
  landWater: 35.5,
  // The fertiliser on fields (#2081): over the ground, which it dims; under the sea's.
  fertiliser: 36,
  // The water under the ground (#2081): over the ground, a little darker; under the sea's.
  groundwater: 36.5,
  builtUp: 36.7, // The ground built or paved over (#2349): over the whole globe, which it darkens.
  farmland: 36.75, // The land cropped and grazed (#503): over the ground, under the sea's.
  forestLoss: 36.8, // The forest lost since 2000 (#503): over the ground, under the sea's.
  // How fast the sea has risen since 1993 (#528): the same map all along, under the sea's monthly ones.
  seaTrend: 37,
  // Where the sea has lost oxygen since 2004 (#531): one map all along, too.
  oceanOxygen: 38,
  // How acid its surface is, a map each year (#504).
  oceanAcidity: 38.5,
  // The fish landed from each part of it (#2081).
  fishing: 39,
  // Over the sea: heat gained (#589), temperature at a depth (#590), the month's anomaly (#886).
  oceanHeat: 40,
  oceanTemp: 43,
  enso: 45,
  amoc: 47,
  haze: 48, // The haze in the air (#507): over land and sea alike, under the ozone hole.
  // The ozone hole as a cap round the South Pole (#722): over the land's colours, under states.
  ozone: 50,
  // On present-day geography: each country's carbon (#535), projected annual changes.
  nations: 55,
  energy: 56,
  // The lights at night (#2081): over the ground and the sea, which they darken; under the climate's.
  nightLights: 58,
  climateProjection: 60,
  // The working hours heat takes (#2060), in the projected changes' place.
  heatWork: 61,
  states: 100,
} as const;

/** A marker or name pinned to Earth's surface. */
export type SurfacePin = Pick<SurfaceLabel, 'element' | 'anchor' | 'leader'> & {
  readonly point: GeoPoint;
};

interface SurfaceLabels {
  /** Replace this layer's pins (measured once, laid out from the next frame); null clears them. */
  show(pins: readonly SurfacePin[] | null): void;
  /**
   * Move the pins shown, in order, without making them again: laid out again they would hide
   * until the next frame, and as time plays, every frame.
   */
  move(points: readonly GeoPoint[]): void;
}

/**
 * Who claims room first where labels on Earth's surface would overlap: lower first. The larger
 * states' names before the markers, so a crowd of small counts can't take their places; the
 * smaller states' names last, where room is left (#163).
 */
export const SURFACE_PRIORITY = {
  majorStates: 0,
  humans: 10,
  humanRoutes: 15,
  genomes: 20,
  volcanoes: 30,
  telescopes: 35,
  thamesAreas: 36,
  glaciers: 37,
  mines: 38,
  dams: 39,
  impacts: 40,
  extinctions: 45,
  boreholes: 46,
  // What was asked for, an animal's story or one genus's sites (#309), before the counts.
  life: 47,
  fossilFinds: 48,
  fossils: 50,
  minorStates: 60,
} as const;

export interface GlobeLayer<Input> {
  /** Draw this; each layer says what null means, usually "nothing". */
  update(input: Input): void;
  dispose?(): void;
}

/** What a layer asking for `Needs` is made with: the core, and those capabilities (#938). */
export type LayerHost<Needs extends LayerCapability = never> = LayerCore &
  Pick<LayerCapabilities, Needs>;

/** Makes a layer; one that asks for capabilities names them in `needs` (see `needing`). */
export type LayerFactory<Input, Needs extends LayerCapability = never> = ((
  host: LayerHost<Needs>,
) => GlobeLayer<Input>) &
  ([Needs] extends [never] ? unknown : { readonly needs: readonly Needs[] });

/** A name to show for a thing drawn: its key, its text, what a tap picks, and where it is. */
interface Named {
  readonly opacity?: number;
  readonly key: string;
  readonly name: string;
  readonly pick: string;
  readonly scene: Vector3;
}

export interface NameLabels {
  /** Name these, in the order they get room; null hides them all. */
  show(names: readonly Named[] | null): void;
}

/**
 * Names for the things a layer draws, each a button a tap picks, laid out after every frame.
 * Labels are made the first time a thing is named and measured once, all together.
 */
export function createNameLabels(
  host: LayerHost,
  options: { readonly className: string; readonly labelClass: string; readonly testId: string },
): NameLabels {
  const layer = document.createElement('div');
  layer.className = `empire-labels ${options.className}`;
  layer.dataset['testid'] = options.testId;
  host.container.append(layer);
  host.pickable(layer);
  const labels = new Map<string, NameLabel>();
  let shown: readonly Named[] = [];
  host.afterRender(() => {
    if (shown.length === 0) return;
    host.layOutNames(
      shown.map(({ key, scene }) => ({ scene, label: labels.get(key) })),
      layer,
    );
  });
  return {
    show(names) {
      shown = names ?? [];
      const fresh: { key: string; element: HTMLButtonElement }[] = [];
      for (const { key, name, pick, opacity } of shown) {
        const had = labels.get(key)?.element;
        if (had !== undefined) {
          if (opacity !== undefined || had.style.opacity !== '') {
            had.style.opacity = opacity === undefined ? '' : String(opacity);
          }
          // Renamed (another figure, say): measured again.
          if (had.textContent !== name) {
            had.textContent = name;
            fresh.push({ key, element: had });
          }
          continue;
        }
        const element = document.createElement('button');
        element.type = 'button';
        element.className = `space-name ${options.labelClass}`;
        element.textContent = name;
        if (opacity !== undefined) element.style.opacity = String(opacity);
        element.dataset['pick'] = pick;
        element.style.visibility = 'hidden';
        layer.append(element);
        fresh.push({ key, element });
      }
      for (const { key, element } of fresh) {
        labels.set(key, { element, width: element.offsetWidth, height: element.offsetHeight });
      }
      for (const { element } of fresh) element.style.visibility = '';
      const keys = new Set(shown.map(({ key }) => key));
      for (const [key, { element }] of labels) if (!keys.has(key)) element.hidden = true;
    },
  };
}
