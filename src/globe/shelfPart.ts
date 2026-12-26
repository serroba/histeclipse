/**
 * Today's coasts and shelves on the Earth shader: cut at a past sea level, or, in their place,
 * today's coast with the land a higher sea could reach at the two ends of a range (#2328). Both
 * are the one map the shader has room for.
 */

import {
  DataTexture,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
  Vector2,
  type Texture,
} from 'three';

import type { SurfaceHost } from './earthSurfaces';
import type { PaleoDetail } from './paleoDetail';
import type { SeaRangeSurface, ShelfSurface } from './surfaces';

/** The sea's reach as a map, its first row the south as the loaded maps' are. */
function reachTexture({ values, columns, rows }: SeaRangeSurface['reach']): DataTexture {
  const flipped = new Uint8Array(values.length);
  for (let row = 0; row < rows; row += 1) {
    flipped.set(values.subarray(row * columns, (row + 1) * columns), (rows - 1 - row) * columns);
  }
  const map = new DataTexture(flipped, columns, rows, RedFormat, UnsignedByteType);
  map.minFilter = LinearFilter;
  map.magFilter = LinearFilter;
  // Rows of an odd number of bytes, one after the other.
  map.unpackAlignment = 1;
  map.needsUpdate = true;
  return map;
}

/** What it asks of Earth's surfaces. */
interface ShelfContext {
  readonly host: Pick<SurfaceHost, 'uniforms' | 'dataset' | 'invalidate'>;
  /** Whose relief shares the shelf's texture unit: told whether the shelf has it. */
  readonly detail: Pick<PaleoDetail, 'cover'>;
  /** Take the shelf's map away, and drop what is still loading for it. */
  readonly off: () => void;
  /** Show the map at `url` once it has loaded, if nothing newer has been asked for. */
  readonly load: (url: string, show: (maps: Texture[]) => void) => void;
}

export class ShelfPart {
  readonly #context: ShelfContext;
  // The shelf asked for, kept while a range stands in for it.
  #wanted: ShelfSurface | null = null;
  #range: SeaRangeSurface | null = null;
  #reach: { readonly of: SeaRangeSurface['reach']; readonly map: DataTexture } | null = null;

  constructor(context: ShelfContext) {
    this.#context = context;
  }

  /** Whether a range is shown in the shelf's place. */
  get ranged(): boolean {
    return this.#range !== null;
  }

  setShelf(surface: ShelfSurface | null): void {
    this.#wanted = surface;
    if (this.#range === null) this.#draw(surface);
  }

  setSeaRange(surface: SeaRangeSurface | null): void {
    if (surface === null) this.#endRange();
    else this.#showRange(surface);
  }

  #showRange(surface: SeaRangeSurface): void {
    const { host, detail, off } = this.#context;
    const { reach, low, high } = surface;
    // A shelf still loading would arrive over the range.
    if (this.#range === null) off();
    detail.cover('shelf', true);
    this.#range = surface;
    if (this.#reach?.of !== reach) {
      this.#reach?.map.dispose();
      this.#reach = { of: reach, map: reachTexture(reach) };
    }
    this.#set({
      shelfMap: this.#reach.map,
      shelfGrid: new Vector2(reach.columns, reach.rows),
      shelfRange: new Vector2(reach.lowest, reach.lowest + 255),
      shelfActive: 1,
      seaLevel: 0,
      seaRange: new Vector2(low, high),
    });
    host.dataset['seaRange'] = `${String(low)} ${String(high)}`;
    host.invalidate();
  }

  #endRange(): void {
    if (this.#range === null) return;
    const { host, off } = this.#context;
    this.#range = null;
    this.#set({ seaRange: new Vector2(0, 0) });
    host.dataset['seaRange'] = 'off';
    // Its map is not the shelf's, whose own may still have to load.
    off();
    this.#reach?.map.dispose();
    this.#reach = null;
    this.#draw(this.#wanted);
  }

  #draw(surface: ShelfSurface | null): void {
    const { host, detail, off, load } = this.#context;
    // Drop any pending shelf when it leaves, so a late response cannot replace the new terrain.
    detail.cover('shelf', surface !== null);
    if (surface === null) {
      off();
      return;
    }
    this.#set({ seaLevel: surface.seaLevel });
    host.dataset['seaLevel'] = surface.seaLevel.toFixed(1);
    load(surface.url, ([map]) => {
      this.#set({
        shelfMap: map,
        shelfGrid: new Vector2(surface.columns, surface.rows),
        shelfRange: new Vector2(surface.lowest, surface.highest),
        shelfActive: 1,
      });
      host.dataset['shelf'] = surface.url;
    });
    host.invalidate();
  }

  #set(values: Readonly<Record<string, unknown>>): void {
    for (const [name, value] of Object.entries(values))
      this.#context.host.uniforms[name] = { value };
  }
}
