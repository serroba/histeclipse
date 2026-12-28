/**
 * What the app and the features may ask of the globe (#603): the contract, apart from the WebGL
 * code that keeps it (`scene.ts`), so a feature depends on this and not on how it is drawn.
 */

import type { DwarfOrbits, DwarfPlanet } from '../astro/dwarfPlanets';
import type { Focus } from './focus';
import type { MoonStand } from '../state/slices/display';
import type { MoonName, MoonOrbits } from '../astro/moonOrbits';
import type { Orbiting, AnyPlanet } from '../astro/planets';
import type { ArrivalGrid } from '../data/dispersal';
import type { EarthTiles } from '../data/earthTiles';
import type { ReliefTiles } from '../data/reliefTiles';
import type { Body, GeoPoint, GlobeCamera, Viewpoint } from '../state/viewState';
import type { Vector3Tuple } from './geo';
import type { ImpactSpec } from './impactAnimation';
import type { PlayedImpact } from './heldStrikes';
import type { GlobeLayer, LayerFactory } from './layerHost';
import type { LayerCapability } from './layerCapabilities';
import type { ShowerControl } from './playback';
import type { ShowerSpec } from './showerAnimation';
import type {
  DeepTimeSurface,
  IceSurface,
  PlateSurface,
  SeaIceSurface,
  ShelfSurface,
  SpaceBodies,
  SurfaceSketch,
  TemperatureSurface,
} from './surfaces';
import type { TileLimits } from './tileLimits';
import type { ProjectionControl } from './earthFold';

/** How the planets' orbits show (#2245). */
export interface OrbitLook {
  /** How strongly, 0 to 1: they fade in and out with the zoom. */
  readonly strength: number;
  /** Whether every moon's path is drawn with them. */
  readonly moons: boolean;
}

/** The orbits of the bodies placed in groups, by kind: the moons', the dwarf planets'. */
interface BodyOrbits {
  readonly moons: MoonOrbits;
  readonly dwarfs: DwarfOrbits;
}

export interface Globe {
  readonly projection: ProjectionControl;
  /** Direction from Earth's center to the Sun, in the globe frame. */
  setSunDirection(direction: Vector3Tuple): void;
  /**
   * Place the Moon and Sun at their true sizes and distances. When the camera is far out, it
   * keeps its place among the stars as time moves, so Earth spins and the Moon orbits in view.
   */
  setSpace(bodies: SpaceBodies): void;
  /**
   * Draw the orbits of Earth and the planets around the Sun: each a loop of heliocentric J2000
   * positions in km. Null hides them. `look` alone may change without building them again.
   */
  setOrbits(
    paths: Readonly<Record<Orbiting, readonly (readonly number[])[]>> | null,
    look?: OrbitLook,
  ): void;
  /**
   * Centre the camera on a body and fly there; it then orbits and zooms around that body. A
   * body that has not loaded yet (the Moon, briefly) is flown to once it has.
   */
  /** Centre on a body, or on a craft the spacecraft layer holds (#796). */
  setFocus(focus: Focus): void;
  /**
   * Called when someone clicks a body other than the one in focus, or grabs an attached
   * viewpoint (which hands over to orbiting the body it looks at).
   */
  onBodyClick(listener: (body: Body) => void): () => void;
  /** Called when someone taps empty space, away from every body. */
  onEmptyTap(listener: () => void): () => void;
  /** Called when someone taps a place on Earth while looking at it: where to stand. */
  onPlacePick(listener: (place: GeoPoint) => void): () => void;
  /** Glow where cosmic rays make carbon-14, a rate per 5° of latitude (1 for today's over the
   * poles); null hides it. */
  setC14Glow(profile: readonly number[] | null): void;
  /** Play a cosmic-ray shower making carbon-14, reporting its state through `onState`; it
   * holds on its last picture until stopped. */
  playShower(spec: ShowerSpec): void;
  /**
   * Play, pause, step through or replay the shower, or stop it and take it away; cover the
   * globe while the 3D story draws it, the globe only keeping its time (#339), or uncover it.
   */
  controlShower(command: ShowerControl): void;
  /**
   * Show a planet as one of its views (#239): a mission's map, fetched the first time it is
   * asked for, or null for its painted colours. Maps are kept, so switching back is instant.
   */
  showPlanetView(
    planet: AnyPlanet,
    view: { readonly map: string; readonly sharp: string | null } | null,
  ): void;
  /** Close up: the planet's sharper map for its view, from now on (#258). */
  sharpenPlanet(planet: AnyPlanet): void;
  /** Draw Saturn's rings as measured (#336): a strip of their colour and opacity, fetched once. */
  setSaturnRings(url: string): void;
  /** Show the Moon as another view than its usual map (#239), or null for its usual map. */
  showMoonView(view: { readonly map: string; readonly sharp: string | null } | null): void;
  /** Dress Earth or the Moon in a sharper map, fetched once, for close up (#258). */
  setBodyMap(body: 'earth' | 'moon', url: string): void;
  /** The widest texture the graphics can hold, pixels. */
  readonly maxTextureSize: number;
  /** What the device takes on of Earth's tiles (#578); null for none, and no nearer than 1.05. */
  readonly tileLimits: TileLimits | null;
  /**
   * Close up, Earth's full-size map in tiles from now on, from their manifest (#568); or, given
   * the relief tiles' manifest, today's heights on the ice-age globe (#1016).
   */
  setEarthTiles(tiles: EarthTiles | ReliefTiles, folder: string): void;
  /**
   * Shade where a dispersal model has people settled `ka` thousand years ago, under any ice
   * outlines; null hides it.
   */
  setSettled(
    settled: { readonly scenario: string; readonly grid: ArrivalGrid; readonly ka: number } | null,
  ): void;
  /**
   * Set the planets' moons going round them (#335), or the dwarf planets round the Sun (#1329);
   * null takes them away.
   */
  setBodyOrbits<K extends keyof BodyOrbits>(kind: K, orbits: BodyOrbits[K] | null): void;
  /** Wrap a moon or a dwarf planet in a mission's map, fetched once: the latest asked wins. */
  wearMap(body: MoonName | DwarfPlanet, url: string | null): void;
  /**
   * Draw something more on the globe (#379): the layer gets the scene and the globe's services,
   * and is updated through what this returns. New things drawn are layers, not methods here.
   */
  addLayer<Input, Needs extends LayerCapability = never>(
    factory: LayerFactory<Input, Needs>,
  ): GlobeLayer<Input>;
  /** Called when someone taps a marker that has a card, with its key (such as `impact:47`). */
  onMarkerPick(listener: (key: string) => void): () => void;
  /**
   * Deep time: draw Earth's surface from two elevation maps blended by `mix` instead of
   * today's imagery; null returns to today's Earth.
   */
  setDeepTime(surface: DeepTimeSurface | null): void;
  /** Light the whole globe evenly, without night, as deep time does; for the Holocene's track. */
  setEvenLight(on: boolean, by?: string): void;
  /** Start loading maps that will be wanted soon (as time plays), so they are there in time. */
  prefetch(urls: readonly string[]): void;
  /** Colour the deep-time surface by temperature; null shows relief alone. */
  setTemperature(surface: TemperatureSurface | null): void;
  /** Draw coastlines at a past sea level from today's shelves; null uses the elevation maps'. */
  setShelf(surface: ShelfSurface | null): void;
  /** Draw ice sheets over the surface; null draws none. */
  setIce(surface: IceSurface | null): void;
  /** Draw sea ice over the oceans; null draws none. */
  setSeaIce(surface: SeaIceSurface | null): void;
  /** Outline a second reconstruction's continents; null draws none. */
  setPlates(surface: PlateSurface | null): void;
  /** Before the elevation maps reach: a plain globe with a faint grid, not a made-up map. */
  setUncharted(uncharted: boolean): void;
  /** On the plain globe, sketch a hypothesis of the surface; null leaves it plain. */
  setSketch(sketch: SurfaceSketch | null): void;
  /** Pin the chosen place on the globe; null removes the pin. */
  setLocation(place: GeoPoint | null): void;
  /**
   * Fly to a viewpoint. Attached viewpoints follow the bodies as time moves and wait for the
   * Moon's position if it has not loaded yet; 'free' returns to the last orbiting camera.
   * Earthrise is seen from `stand`: lunar orbit, or a place on the Moon's ground (#1465).
   */
  setViewpoint(viewpoint: Viewpoint, stand?: MoonStand): void;
  /** Pixels panels cover at the top, the bottom and the right; the globe centres in the rest. */
  setInsets(
    insets: Partial<Readonly<{ top: number; bottom: number; right: number; left: number }>>,
  ): void;
  /** Turn the globe smoothly so `target` faces the camera, keeping the distance. */
  flyTo(target: GeoPoint): void;
  /** Glide to `camera`, relative to the body in focus, as Back and Forward ask (#581). */
  setCamera(camera: GlobeCamera, transition?: 'glide' | 'instant'): void;
  /**
   * Zoom in the same direction, gliding by default or following the slider on the next frame.
   * Returns whether that zoom is still under way: not once it lands, is replaced, or the reader
   * grabs the globe (#2239).
   */
  zoomTo(distance: number, transition?: 'glide' | 'instant'): () => boolean;
  /** Play an impact at its place: the approach, the flash, the ring, the crater. */
  playImpact(spec: ImpactSpec): PlayedImpact;
  /** Called while the user moves the camera, relative to the body in focus. Returns an unsubscribe function. */
  onCameraChange(listener: (camera: GlobeCamera, focus: Focus) => void): () => void;
  readonly canvas: HTMLCanvasElement;
  dispose(): void;
}
