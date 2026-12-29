/**
 * The maps painted over Earth's surface (#603): history's (the layers' parts in order, the
 * states over them) and deep time's (the land people had reached, the ice-sheet outlines). Both
 * paint one map-shaped canvas the Earth's shader samples, the whole map again whenever a part
 * changes, and say whether anything is on so the shader can skip it.
 *
 * History's map can have another side (#2405): where a part paints something else beyond a
 * curtain, the whole map is painted a second time with it, coarser, and the scene draws each side
 * of the curtain with its own.
 */

import { CanvasTexture, type IUniform, SRGBColorSpace } from 'three';
import type { ArrivalGrid } from '../data/dispersal';
import { clearOverlay, createEmpireCanvas, paintSettled } from './empireCanvas';
import {
  DEEP_PAINT_ORDER,
  type DeepPainter,
  HISTORY_PAINT_ORDER,
  type HistoryPainter,
} from './layerHost';
import { HistoryLayers, type PaintedLayer } from './historyLayers';
import { createPaintSlots, type PaintSlot, type PaintSlots } from './paintSlots';

/** The parts that keep their own light by day and by night, over the ground's. */
const OWN_LIGHT = [
  HISTORY_PAINT_ORDER.climateProjection,
  HISTORY_PAINT_ORDER.nightLights,
  HISTORY_PAINT_ORDER.fishing,
];

/**
 * The other side's map against the first's, in width and in height: a quarter of the memory,
 * which on a phone is what a second map costs most (#2405). What differs there is a field a
 * degree or so to the cell.
 */
const OTHER_SHARE = 0.5;

/** What the shader is told of a side's map: whether anything is on it, and whether it keeps its own light. */
interface Told {
  readonly active: boolean;
  readonly ownLight: boolean;
}

/** The other side of a curtain: its map, kept while it is drawn. */
interface OtherSide {
  readonly canvas: HTMLCanvasElement;
  readonly texture: CanvasTexture;
  readonly layers: HistoryLayers;
  told: Told;
}

function told(shown: readonly { readonly order: number }[]): Told {
  return {
    active: shown.length > 0,
    ownLight: OWN_LIGHT.some((order) => shown.some((part) => part.order === order)),
  };
}

export class EarthOverlays {
  /** The painted map, which the Earth's shader samples as `overlayMap`. */
  readonly texture: CanvasTexture;
  /** History's map: each part painted with whether the states are drawn over it. */
  readonly history: PaintSlots<HistoryPainter>;
  /** Deep time's map, on the same canvas: history is never shown then. */
  readonly deep: PaintSlots<DeepPainter>;
  readonly #canvas = createEmpireCanvas();
  /** History's layers, the sea's maps kept from repainting the land's (#1045). */
  readonly #historyLayers = new HistoryLayers({ make: createEmpireCanvas, clear: clearOverlay });
  /** What the shader is told of history's map on this side. */
  #told: Told = { active: false, ownLight: false };
  #relief: HistoryPainter['relief'];
  #other: OtherSide | null = null;
  /** A dispersal model's settled land, the first of deep time's parts. */
  readonly #settled: PaintSlot<DeepPainter>;
  readonly #dataset: DOMStringMap;
  readonly #uniforms: () => Record<string, IUniform>;
  readonly #invalidate: () => void;

  /** `uniforms` are the Earth's shader's, asked for when a map is painted. */
  constructor(world: {
    readonly uniforms: () => Record<string, IUniform>;
    readonly invalidate: () => void;
    /** Where the settled land shown is written, for the tests. */
    readonly dataset: DOMStringMap;
  }) {
    this.#uniforms = world.uniforms;
    this.#dataset = world.dataset;
    this.#invalidate = world.invalidate;
    this.texture = new CanvasTexture(this.#canvas);
    this.texture.colorSpace = SRGBColorSpace;
    this.history = createPaintSlots<HistoryPainter>((sides) => {
      const statesOver = this.history.shows(HISTORY_PAINT_ORDER.states);
      const layered = (shown: ReturnType<typeof this.history.shown>): readonly PaintedLayer[] =>
        shown.map(({ order, painter }) => ({
          order,
          paint: (canvas: HTMLCanvasElement) => {
            painter(canvas, statesOver);
          },
          key: painter,
        }));
      // A side whose parts paint as before keeps its map: one path's map changing, with the
      // years, leaves the other's alone.
      if (sides.near) {
        const shown = this.history.shown();
        this.#relief = shown.at(-1)?.painter.relief;
        const layers = layered(shown);
        this.#told = told(layers);
        this.#uniforms()['ownLight'] = { value: this.#told.ownLight ? 1 : 0 };
        this.#paint('empiresActive', layers.length > 0, (canvas) => {
          // Whether the states go over them changes how the layers paint.
          this.#historyLayers.paint(canvas, layers, statesOver);
        });
      }
      const others = this.history.others();
      if (sides.other || others === null || this.#other === null)
        this.#paintOther(others === null ? null : layered(others), statesOver);
    });
    this.deep = createPaintSlots<DeepPainter>(() => {
      const painters = this.deep.painters();
      this.#paint('iceOutlinesActive', painters.length > 0, (canvas) => {
        clearOverlay(canvas);
        for (const paint of painters) paint(canvas);
      });
    });
    this.#settled = this.deep.add(DEEP_PAINT_ORDER.settled);
  }

  /**
   * Shade where a dispersal model has people settled `ka` thousand years ago, under any ice
   * outlines; null hides it. Whole thousands of years only: the model's own step.
   */
  setSettled(
    settled: { readonly scenario: string; readonly grid: ArrivalGrid; readonly ka: number } | null,
  ): void {
    const ka = settled === null ? null : Math.round(settled.ka);
    const key = settled === null ? 'off' : `${settled.scenario} ${String(ka)}`;
    if (key === this.#dataset['settled']) return;
    this.#dataset['settled'] = key;
    this.#settled.show(
      settled === null || ka === null
        ? null
        : (canvas) => {
            paintSettled(canvas, settled.grid, ka);
          },
    );
  }

  /** Keep the composed world map when a curtain or another painter covers the relief. */
  get relief(): HistoryPainter['relief'] {
    return this.twoSided ? undefined : this.#relief;
  }

  /** Whether history's map has another side: the scene draws the frame in two parts then. */
  get twoSided(): boolean {
    return this.#other !== null;
  }

  /**
   * Show the Earth's shader one side's map: the other side's before that part of the frame is
   * drawn, and this side's again after it.
   */
  side(other: boolean): void {
    const there = other ? this.#other : null;
    const { active, ownLight } = there?.told ?? this.#told;
    const uniforms = this.#uniforms();
    uniforms['overlayMap'] = { value: there?.texture ?? this.texture };
    uniforms['empiresActive'] = { value: active ? 1 : 0 };
    uniforms['ownLight'] = { value: ownLight ? 1 : 0 };
  }

  /** Paint the other side's map from `layers`; null lets it go, its memory with it. */
  #paintOther(layers: readonly PaintedLayer[] | null, statesOver: boolean): void {
    const had = this.#other;
    if (layers === null && had === null) return;
    this.#invalidate();
    if (layers === null) {
      had?.texture.dispose();
      had?.layers.letGo();
      if (had !== null) Object.assign(had.canvas, { width: 0, height: 0 });
      this.#other = null;
      return;
    }
    const other = had ?? this.#makeOther();
    this.#other = other;
    other.told = told(layers);
    other.layers.paint(other.canvas, layers, statesOver);
    other.texture.needsUpdate = true;
  }

  #makeOther(): OtherSide {
    const make = (): HTMLCanvasElement => createEmpireCanvas(OTHER_SHARE);
    const canvas = make();
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return {
      canvas,
      texture,
      layers: new HistoryLayers({ make, clear: clearOverlay }),
      told: { active: false, ownLight: false },
    };
  }

  /** Paint the map with `paint` when `on`, and say whether it is on through `flag`. */
  #paint(flag: string, on: boolean, paint: (canvas: HTMLCanvasElement) => void): void {
    const uniforms = this.#uniforms();
    uniforms[flag] = { value: on ? 1 : 0 };
    this.#invalidate();
    if (!on) return;
    paint(this.#canvas);
    this.texture.needsUpdate = true;
    uniforms['overlayMap'] = { value: this.texture };
  }
}
