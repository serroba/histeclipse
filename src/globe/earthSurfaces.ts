/**
 * Earth's surfaces beyond today's imagery (#379): deep time's elevation maps, temperature, the
 * shelves at a past sea level, ice sheets, sea ice, a second reconstruction's plates, and the
 * plain globe with its sketch. Each is a few of the Earth shader's uniforms, set from maps
 * loaded once each.
 */

import { Vector2, type IUniform, type Texture } from 'three';

import { createFade, type Fade } from './fade';
import { inOrder } from './loadOrder';
import { createMapCache, type MapCache } from './mapCache';
import { PaleoDetail } from './paleoDetail';
import { sketchTexture } from './sketchShader';
import { levelForShare } from '../deepTime/landScheme';
import type {
  DeepTimeSurface,
  IceSurface,
  PlateSurface,
  SeaIceSurface,
  ShelfSurface,
  SurfaceSketch,
  TemperatureSurface,
} from './surfaces';

/** The Earth shader's uniforms for these surfaces, each off until set. */
export function surfaceUniforms(): Record<string, IUniform> {
  return {
    paleoYounger: { value: null as Texture | null },
    paleoOlder: { value: null as Texture | null },
    paleoMix: { value: 0 },
    paleoDetailMix: { value: 0 },
    paleoActive: { value: 0 },
    shelfMap: { value: null as Texture | null },
    shelfActive: { value: 0 },
    shelfGrid: { value: new Vector2(3601, 1801) },
    shelfRange: { value: new Vector2(-200, 55) },
    seaLevel: { value: 0 },
    seaIceTodayMost: { value: null as Texture | null },
    seaIceTodayYearRound: { value: null as Texture | null },
    seaIcePastMost: { value: null as Texture | null },
    seaIcePastYearRound: { value: null as Texture | null },
    seaIceMix: { value: 0 },
    seaIceActive: { value: 0 },
    seaIceSeason: { value: -1 },
    seaIceGrid: { value: new Vector2(361, 181) },
    iceYounger: { value: null as Texture | null },
    iceOlder: { value: null as Texture | null },
    iceMix: { value: 0 },
    iceActive: { value: 0 },
    iceGrid: { value: new Vector2(1441, 721) },
    iceStep: { value: 16 },
    plateYounger: { value: null as Texture | null },
    plateOlder: { value: null as Texture | null },
    plateMix: { value: 0 },
    plateActive: { value: 0 },
    // Whether the masks are outlined (the Plates layer) or only the sketch's land (#1149).
    plateOutline: { value: 0 },
    plateGrid: { value: new Vector2(1441, 721) },
    plateTurn: { value: new Vector2(0, 0) },
    uncharted: { value: 0 },
    sketchKind: { value: 0 },
    // How molten the sketch is drawn, 1 to 0, eased so the Hadean's change cross-fades (#1140).
    sketchMolten: { value: 0 },
    // The sketch's land from the plates' masks rather than invented (#1149).
    sketchPlates: { value: 0 },
    sketchLevel: { value: 2 },
    sketchIceEdge: { value: 90 },
    // The snowball ice's dust, 0–1 (#1567).
    iceDust: { value: 0 },
    paleoGrid: { value: new Vector2(361, 181) },
    seaDepth: { value: 11_000 },
    landHeight: { value: 6_500 },
    // A relief tile's patch sets these for itself (#1016); the globe has none.
    reliefTile: { value: 0 },
    reliefCells: { value: new Vector2(675, 2) },
    reliefOffset: { value: 11_000 },
  };
}

export interface SurfaceHost {
  /** The Earth material's uniforms, set in place. */
  readonly uniforms: Record<string, IUniform>;
  /** Shared with the atmosphere: 1 lights the globe evenly, without night. */
  readonly evenLight: { value: number };
  /** Where what is shown is said, for whoever needs to know (the tests). */
  readonly dataset: DOMStringMap;
  /** Load a map that holds data, not colour. */
  load(url: string): Promise<Texture>;
  invalidate(): void;
  /** Build deep time's ground into the shader as deep time is first entered (#1426). */
  buildDeepTime?(): void;
}

type Order = 'deepTime' | 'temperature' | 'shelf' | 'ice' | 'seaIce' | 'plates';

export class EarthSurfaces {
  readonly #host: SurfaceHost;
  // Deep time's maps, loaded once each. They hold data, not colour.
  readonly #maps: MapCache;
  readonly #detail: PaleoDetail;
  readonly #orders: Readonly<Record<Order, ReturnType<typeof inOrder>>> = {
    deepTime: inOrder(),
    temperature: inOrder(),
    shelf: inOrder(),
    ice: inOrder(),
    seaIce: inOrder(),
    plates: inOrder(),
  };
  #deepTime = false;
  // Lit evenly outside deep time too, while something asks: the Holocene's track, the ozone layer.
  readonly #evenLit = new Set<string>();
  #sketchField: ReturnType<typeof sketchTexture> | null = null;
  #molten: Fade | null = null;
  // The sketch giving way to the elevation maps, 1 to 0, eased so it cross-fades (#1149).
  #unchartedFade: Fade | null = null;
  #uncharted = false;
  #sketchShown = false;

  constructor(host: SurfaceHost) {
    this.#host = host;
    this.#maps = createMapCache((url) => host.load(url));
    this.#detail = new PaleoDetail(host);
  }

  /** True while deep time's elevation maps are shown instead of today's Earth. */
  get deepTime(): boolean {
    return this.#deepTime;
  }

  /** The elevation pair covers the overview and devices too small for native relief. */
  setDetailView(
    distance: number,
    verticalFov: number,
    pixels: number,
    maxTextureSize: number,
  ): void {
    this.#detail.view(distance, verticalFov, maxTextureSize >= 3601 ? pixels : 0);
  }

  /**
   * True while deep time draws today's ground under the sea of the moment (the ice ages), where
   * the relief tiles serve close up (#1016): not over another age's elevation maps, nor a sketch.
   */
  get todaysGround(): boolean {
    const { uniforms } = this.#host;
    const on = (name: string): boolean => Number(uniforms[name]?.value) > 0.5;
    return this.#deepTime && on('paleoActive') && on('shelfActive') && !this.#uncharted;
  }

  /**
   * Light the whole globe evenly, without night, as deep time does, for as long as anything asks
   * (`by` names who, so two who ask do not undo each other): the Holocene's track, the ozone layer.
   */
  setEvenLight(on: boolean, by = 'travel'): void {
    if (on) this.#evenLit.add(by);
    else this.#evenLit.delete(by);
    this.#showLight();
  }

  /** Start loading maps that will be wanted soon (as time plays), so they are there in time. */
  prefetch(urls: readonly string[]): void {
    for (const url of urls) {
      this.#maps.get(url).catch(() => {
        // Tried again when it is wanted.
        this.#maps.forget(url);
      });
    }
  }

  /** Draw Earth's surface from two elevation maps blended by `mix`; null returns to today's. */
  setDeepTime(surface: DeepTimeSurface | null): void {
    const painted = this.#detail.request(surface);
    this.#deepTime = surface !== null;
    this.#showLight();
    if (surface === null) {
      this.#off('deepTime', 'paleoActive', 'deepTime');
      return;
    }
    // Into the shader as deep time is entered, before its maps arrive: a link that opens in deep
    // time compiles the shader once, not once without it and again with it (#1426).
    this.#host.buildDeepTime?.();
    this.#showMaps('deepTime', [surface.younger, surface.older], ([younger, older]) => {
      this.#set({
        paleoYounger: younger,
        paleoOlder: older,
        paleoMix: surface.mix,
        paleoGrid: new Vector2(surface.columns, surface.rows),
        seaDepth: surface.seaDepth,
        landHeight: surface.landHeight,
        paleoActive: 1,
      });
      painted();
      this.#host.dataset['deepTime'] = `${surface.younger} ${surface.older}`;
    });
  }

  /** Colour the deep-time surface by temperature; null shows relief alone. */
  setTemperature(surface: TemperatureSurface | null): void {
    this.#detail.cover('temperature', surface !== null);
    if (surface === null) {
      this.#off('temperature', 'tempActive', 'temperature');
      return;
    }
    this.#showMaps('temperature', [surface.younger, surface.older], ([younger, older]) => {
      this.#set({
        tempYounger: younger,
        tempOlder: older,
        tempMix: surface.mix,
        tempGrid: new Vector2(surface.columns, surface.rows),
        tempRange: new Vector2(surface.coldest, surface.warmest),
        tempChange: surface.change === 'given' ? 2 : surface.change ? 1 : 0,
        tempActive: 1,
      });
      this.#host.dataset['temperature'] = `${surface.younger} ${surface.older}`;
      this.#host.dataset['temperatureChange'] = String(surface.change);
    });
  }

  /** Draw coastlines at a past sea level from today's shelves; null uses the elevation maps'. */
  setShelf(surface: ShelfSurface | null): void {
    const { uniforms, dataset } = this.#host;
    // The shelf and native relief share a texture unit. Drop any pending shelf
    // when it leaves, so a late response cannot replace the new terrain.
    this.#detail.cover('shelf', surface !== null);
    if (surface === null) {
      this.#off('shelf', 'shelfActive', 'shelf');
      return;
    }
    uniforms['seaLevel'] = { value: surface.seaLevel };
    dataset['seaLevel'] = surface.seaLevel.toFixed(1);
    this.#showMaps('shelf', [surface.url], ([map]) => {
      this.#set({
        shelfMap: map,
        shelfGrid: new Vector2(surface.columns, surface.rows),
        shelfRange: new Vector2(surface.lowest, surface.highest),
        shelfActive: 1,
      });
      dataset['shelf'] = surface.url;
    });
    this.#host.invalidate();
  }

  /** Draw ice sheets over the surface; null draws none. */
  setIce(surface: IceSurface | null): void {
    if (surface === null) {
      this.#off('ice', 'iceActive', 'ice');
      return;
    }
    this.#showMaps('ice', [surface.younger, surface.older], ([younger, older]) => {
      this.#set({
        iceYounger: younger,
        iceOlder: older,
        iceMix: surface.mix,
        iceGrid: new Vector2(surface.columns, surface.rows),
        iceStep: surface.metresPerStep,
        iceActive: 1,
      });
      this.#host.dataset['ice'] = `${surface.younger} ${surface.older}`;
    });
  }

  /** Draw sea ice over the oceans; null draws none. */
  setSeaIce(surface: SeaIceSurface | null): void {
    if (surface === null) {
      this.#off('seaIce', 'seaIceActive', 'seaIce');
      return;
    }
    const { todayMost, todayYearRound, pastMost, pastYearRound } = surface;
    const urls = [todayMost, todayYearRound, pastMost, pastYearRound];
    this.#showMaps('seaIce', urls, ([todayMostMap, todayYearMap, pastMostMap, pastYearMap]) => {
      this.#set({
        seaIceTodayMost: todayMostMap,
        seaIceTodayYearRound: todayYearMap,
        seaIcePastMost: pastMostMap,
        seaIcePastYearRound: pastYearMap,
        seaIceMix: surface.mix,
        seaIceSeason: surface.season ?? -1,
        seaIceGrid: new Vector2(surface.columns, surface.rows),
        seaIceActive: 1,
      });
      const season = surface.season === null ? 'ice-age' : surface.season.toFixed(2);
      this.#host.dataset['seaIce'] = `${season} ${pastMost} ${surface.mix.toFixed(2)}`;
    });
  }

  /**
   * A second reconstruction's continents: outlined (the Plates layer), or only as the sketch's
   * land (#1149); null outlines none. The last masks stay bound, unseen, so a sketch fading into
   * the elevation maps keeps its land as it goes.
   */
  setPlates(surface: PlateSurface | null): void {
    if (surface === null) {
      this.#orders.plates.drop();
      this.#host.uniforms['plateOutline'] = { value: 0 };
      this.#host.dataset['plates'] = 'off';
      this.#host.invalidate();
      return;
    }
    const outlined = surface.outlined ?? true;
    this.#host.uniforms['plateOutline'] = { value: outlined ? 1 : 0 };
    this.#showMaps('plates', [surface.younger, surface.older], ([younger, older]) => {
      this.#set({
        plateYounger: younger,
        plateOlder: older,
        plateMix: surface.mix,
        plateGrid: new Vector2(surface.columns, surface.rows),
        plateTurn: new Vector2(surface.turnYounger, surface.turnOlder),
        plateActive: 1,
      });
      this.#host.dataset['plates'] = outlined ? `${surface.younger} ${surface.older}` : 'off';
      this.#host.dataset['plateLand'] = `${surface.younger} ${surface.older}`;
    });
  }

  /**
   * Before the elevation maps reach: a plain globe with a faint grid, not a made-up map. Within
   * deep time the change cross-fades (#1149); coming into it, it is drawn as it is.
   */
  setUncharted(blank: boolean): void {
    this.#detail.cover('uncharted', blank);
    this.#uncharted = blank;
    this.#host.dataset['uncharted'] = String(blank);
    this.#unchartedFade ??= createFade((value) => {
      this.#host.uniforms['uncharted'] = { value };
      this.#host.invalidate();
    });
    this.#unchartedFade.set(blank ? 1 : 0, !this.#deepTime);
    this.#host.invalidate();
  }

  /** On the plain globe, sketch a hypothesis of the surface; null leaves it plain. */
  setSketch(sketch: SurfaceSketch | null): void {
    this.#host.dataset['sketch'] =
      sketch === null
        ? 'off'
        : `${sketch.kind} ${sketch.land.toFixed(3)} ${String(sketch.iceEdge)}`;
    this.#host.invalidate();
    const shown = this.#sketchShown;
    this.#sketchShown = sketch !== null;
    // Gone, the last sketch is kept, unseen once the maps have faded in over it (#1149).
    if (sketch === null) return;
    this.#sketchField ??= sketchTexture();
    this.#set({
      overlayMap: this.#sketchField.texture,
      sketchKind: sketch.kind === 'magma' ? 1 : 2,
      sketchLevel: levelForShare(this.#sketchField.shares, sketch.land),
      sketchIceEdge: sketch.iceEdge,
      sketchPlates: sketch.reconstructed === true ? 1 : 0,
      iceDust: sketch.iceDust ?? 0,
    });
    this.#molten ??= createFade((value) => {
      this.#host.uniforms['sketchMolten'] = { value };
      this.#host.invalidate();
    });
    // Eased only from one sketch to the next: arriving at one, it is drawn as it is.
    this.#molten.set(sketch.kind === 'magma' ? 1 : 0, !shown);
  }

  #showLight(): void {
    const even = this.#deepTime || this.#evenLit.size > 0;
    this.#host.evenLight.value = even ? 1 : 0;
    this.#host.dataset['light'] = even ? 'even' : 'sun';
    this.#host.invalidate();
  }

  #set(values: Readonly<Record<string, unknown>>): void {
    for (const [name, value] of Object.entries(values)) this.#host.uniforms[name] = { value };
  }

  /** Take a surface away: what is still loading for it is dropped. */
  #off(order: Order, active: string, key: string): void {
    this.#orders[order].drop();
    this.#maps.shows(order, null);
    this.#host.uniforms[active] = { value: 0 };
    this.#host.dataset[key] = 'off';
    this.#host.invalidate();
  }

  /**
   * Show the maps at `urls` once all have loaded, if nothing newer has been shown meanwhile;
   * if one fails, the last shown stays and the next ask tries again.
   */
  #showMaps(order: Order, urls: readonly string[], show: (maps: Texture[]) => void): void {
    const ticket = this.#orders[order].ask();
    Promise.all(urls.map((url) => this.#maps.get(url))).then(
      (maps) => {
        if (!this.#orders[order].show(ticket)) return;
        this.#maps.shows(order, urls);
        show(maps);
        this.#host.invalidate();
      },
      () => {
        for (const url of urls) this.#maps.forget(url);
      },
    );
  }
}
