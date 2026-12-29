/**
 * Earth close up in tiles of the full-size Blue Marble (#568), drawn over the globe's own map.
 *
 * Each tile is a patch of the sphere a hair above the globe, wearing the Earth's own shader with
 * the tile as its day map: day and night, the shelf, the ice, the states and the temperature
 * all come out as on the globe beneath, only the ground sharper. Only the tiles the camera sees
 * are fetched (`tileGrid.ts`), a few at a time; each fades in once it arrives, and those not
 * seen for longest are let go past the number the device keeps (`tileLimits.ts`), textures freed.
 *
 * Of the levels in the manifest, the coarsest is drawn until its pixels would each span more than
 * `STRETCH` of the screen's: then the next (#569), so the finer tiles are fetched only close in.
 * Until a finer tile arrives, the coarser one over the same ground stays drawn if it is kept, and
 * the finer one then shows at once over it, where with nothing beneath it fades in.
 *
 * Unit tests exercise the queue and patches. Playwright checks the WebGL view.
 */

import {
  Matrix4,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  NearestFilter,
  NoColorSpace,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  Vector4,
  type BufferGeometry,
  type IUniform,
  type PerspectiveCamera,
  type Texture,
} from 'three';

import { tilePath } from '../data/earthTiles';
import { tileId, tileRect, type TileCamera, type TileKey, type TileLevel } from './tileGrid';
import type { TileLimits } from './tileLimits';
import { drawPlan, wantedTiles, type TilePyramid } from './tilePlan';

const FADE_MS = 400;
/**
 * The patches' height above the globe's sphere: 64 m for level 4 and 64 m more for each finer
 * level, so a finer tile always lies over a coarser one (whose flat facets sag up to 120 m
 * between corners), and all under everything drawn over the ground (12 km and up).
 */
const LIFT = 1e-5;
/** Each patch's segments each way: four to each of the globe's own, so their corners meet. */
const SEGMENTS = 16;

type EarthMesh = Mesh<BufferGeometry, ShaderMaterial>;

/** An optional painted overlay can replace the world map on just this patch. */
export interface TilePatch {
  readonly key: TileKey;
  readonly image: HTMLImageElement;
  readonly uniforms: Record<string, IUniform>;
}

interface Tile {
  readonly key: TileKey;
  patch?: TilePatch;
  mesh: EarthMesh | null;
  failed?: boolean;
  /** How opaque the tile is drawn, for its fade. */
  readonly alpha: { value: number };
  /** When the tile was first drawn; null until then. */
  shownAt: number | null;
  lastSeen: number;
}

export interface EarthTileLayer {
  /** Ready patches being drawn this frame, including any parents covering gaps. */
  visible(): TilePatch[];
  /** Draw tiles from now on, from the manifest, with the tiles' files under `folder`. */
  enable(tiles: TilePyramid, folder: string): void;
  /**
   * Before each frame: show the tiles in view and fetch those missing, if `on` and close enough.
   * True while one is still fading in, so another frame is wanted.
   */
  update(camera: PerspectiveCamera, on: boolean, now: number): boolean;
}

export interface EarthTileOptions {
  readonly anisotropy: number;
  /** Optional fine imagery with a complete local level beneath it. */
  readonly detail?: { level: number; load: (key: TileKey) => Promise<Texture> };
  readonly reportLevel?: (level: number) => void;
  /**
   * How far out tiles are drawn, and how many are drawn, kept and fetched at once (#578); null
   * where the graphics take on none.
   */
  readonly limits: TileLimits | null;
  /** The drawing's height in device pixels. */
  readonly pixels: () => number;
  /** A tile arrived: draw a frame. */
  readonly requestRender: () => void;
  /** How many tiles are drawn, were fetched and are kept, for whoever needs to know. */
  readonly report: (shown: number, fetched: number, kept: number) => void;
  /**
   * Tiles of data rather than colour (#1016): read as they are, not as sRGB, and each texel on
   * its own (nearest, no mipmaps), since a texel's bytes are parts of one number. Their patches
   * also take these uniforms, which tell the shader how to read them.
   */
  readonly data?: Readonly<Record<string, { readonly value: unknown }>>;
}

/** A patch of the unit sphere over one tile, its texture coordinates the globe's own. */
function patchGeometry(level: TileLevel, key: TileKey): SphereGeometry {
  const [u, v, width, height] = tileRect(level, key);
  const geometry = new SphereGeometry(
    1 + LIFT * Math.max(1, level.z - 3),
    SEGMENTS,
    SEGMENTS,
    u * 2 * Math.PI,
    width * 2 * Math.PI,
    (1 - v - height) * Math.PI,
    height * Math.PI,
  );
  // three lays a part of a sphere's texture from 0 to 1 (and nudges it at a pole): lay it as
  // the whole sphere's instead, so the shader samples the other maps where the globe does.
  const uv = geometry.getAttribute('uv');
  for (let row = 0; row <= SEGMENTS; row += 1) {
    for (let column = 0; column <= SEGMENTS; column += 1) {
      uv.setXY(
        row * (SEGMENTS + 1) + column,
        u + (column / SEGMENTS) * width,
        v + height - (row / SEGMENTS) * height,
      );
    }
  }
  return geometry;
}

/** A tile's patch, in the Earth's shader with the tile for its day map. */
function patchMesh(
  earth: EarthMesh,
  level: TileLevel,
  tile: Tile,
  map: Texture,
  data: EarthTileOptions['data'],
): EarthMesh {
  const material = new ShaderMaterial({
    uniforms: {},
    transparent: true,
  });
  const own = {
    ...data,
    dayMap: { value: map },
    dayRect: { value: new Vector4(...tileRect(level, tile.key)) },
    dayAlpha: tile.alpha,
  };
  tile.patch = { key: tile.key, image: map.image as HTMLImageElement, uniforms: own };
  // The globe's shader and uniforms, shared: it builds in parts as they are first shown, deep
  // time's ground among them (`defines`), and swaps some uniforms for new ones, so take them
  // afresh before each draw.
  const share = (): void => {
    Object.assign(material.uniforms, earth.material.uniforms, own);
    const { defines, vertexShader, fragmentShader } = earth.material;
    if (material.defines === defines && material.fragmentShader === fragmentShader) return;
    Object.assign(material, { defines, vertexShader, fragmentShader, needsUpdate: true });
  };
  share();
  const mesh = new Mesh(patchGeometry(level, tile.key), material);
  mesh.userData['earthTile'] = true;
  mesh.onBeforeRender = share;
  mesh.visible = false;
  return mesh;
}

function disposePatch(mesh: EarthMesh): void {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
  (mesh.material.uniforms['dayMap']?.value as Texture | undefined)?.dispose();
}

const toLocal = new Matrix4();
const eye = new Vector3();
const forward = new Vector3();
const up = new Vector3();

/** The camera in the globe's own frame, which turns with the moment. */
function cameraOnEarth(earth: EarthMesh, camera: PerspectiveCamera): TileCamera {
  earth.updateWorldMatrix(true, false);
  toLocal.copy(earth.matrixWorld).invert();
  eye.copy(camera.position).applyMatrix4(toLocal);
  camera.getWorldDirection(forward).transformDirection(toLocal);
  up.set(0, 1, 0).applyQuaternion(camera.quaternion).transformDirection(toLocal);
  return {
    eye: [eye.x, eye.y, eye.z],
    forward: [forward.x, forward.y, forward.z],
    up: [up.x, up.y, up.z],
    verticalFovDegrees: camera.fov,
    aspect: camera.aspect,
  };
}

/** Past `most` kept, let go those not seen for longest, other than those wanted now. */
export function trim(kept: Map<string, Tile>, wanted: ReadonlySet<string>, most: number): void {
  if (kept.size <= most) return;
  const oldest = [...kept.entries()]
    .filter(([id]) => !wanted.has(id))
    .sort(([, a], [, b]) => a.lastSeen - b.lastSeen);
  for (const [id, tile] of oldest.slice(0, kept.size - most)) {
    kept.delete(id);
    if (tile.mesh !== null) disposePatch(tile.mesh);
  }
}

/** Hide every tile kept; return those that were drawn. */
function hideAll(kept: ReadonlyMap<string, Tile>): Set<string> {
  const drawn = new Set<string>();
  for (const [id, tile] of kept) {
    if (tile.mesh === null) continue;
    if (tile.mesh.visible) drawn.add(id);
    tile.mesh.visible = false;
  }
  return drawn;
}

/** Draw a tile in view if it has arrived, fading it in unless `over` a coarser one. */
function reveal(tile: Tile, now: number, over: boolean): { shown: boolean; fading: boolean } {
  tile.lastSeen = now;
  if (tile.mesh === null) return { shown: false, fading: false };
  tile.shownAt ??= over ? now - FADE_MS : now;
  tile.alpha.value = Math.min(1, (now - tile.shownAt) / FADE_MS);
  tile.mesh.visible = true;
  return { shown: true, fading: tile.alpha.value < 1 };
}

/** Ready a tile's texture: colour as sRGB, or data as it is, each texel on its own (#1016). */
function prepare(map: Texture, { data, anisotropy }: EarthTileOptions): void {
  if (data === undefined) {
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = anisotropy;
    return;
  }
  map.colorSpace = NoColorSpace;
  map.minFilter = NearestFilter;
  map.magFilter = NearestFilter;
  map.generateMipmaps = false;
}

function attach(
  earth: EarthMesh,
  level: TileLevel,
  tile: Tile,
  map: Texture,
  kept: ReadonlyMap<string, Tile>,
  options: EarthTileOptions,
): void {
  if (kept.get(tileId(tile.key)) !== tile) {
    map.dispose();
    return;
  }
  prepare(map, options);
  tile.mesh = patchMesh(earth, level, tile, map, options.data);
  earth.add(tile.mesh);
}

function tileQueue(earth: EarthMesh, options: EarthTileOptions, kept: ReadonlyMap<string, Tile>) {
  const atOnce = options.limits?.loading ?? 0;
  let loading = 0;
  let fetched = 0;
  let loadingDetail = 0;
  const loader = new TextureLoader();

  function load(folder: string, tiles: TilePyramid, tile: Tile): void {
    const { x, y, z } = tile.key;
    const level = tiles.levels.find((each) => each.z === z);
    if (level === undefined) return;
    const detail = options.detail?.level === z ? options.detail : undefined;
    loading += 1;
    if (detail) loadingDetail += 1;
    fetched += 1;
    const settled = (): void => {
      loading -= 1;
      if (detail) loadingDetail -= 1;
      options.requestRender();
    };
    const image = detail
      ? detail.load(tile.key)
      : loader.loadAsync(`${folder}${tilePath(tiles, z, x, y)}`);
    image.then(
      (map) => {
        attach(earth, level, tile, map, kept, options);
        settled();
      },
      () => {
        tile.failed = true;
        settled();
      },
    );
  }

  // Leave a slot for the local map even if the user pans while Earth is stalled.
  function room(key: TileKey): boolean {
    return (
      loading < atOnce &&
      (key.z !== options.detail?.level || loadingDetail < Math.max(1, atOnce - 1))
    );
  }
  return {
    load,
    room,
    get fetched() {
      return fetched;
    },
  };
}

export function createEarthTileLayer(earth: EarthMesh, options: EarthTileOptions): EarthTileLayer {
  const { limits } = options;
  let manifest: { readonly tiles: TilePyramid; readonly folder: string } | null = null;
  const kept = new Map<string, Tile>();
  const queue = tileQueue(earth, options, kept);
  /**
   * Show a tile in view, fetching it if it is not kept (and `fetch`); whether it is drawn, and
   * still fading in. Over a coarser tile already drawn (`over`), it shows at once.
   */
  function show(
    key: TileKey,
    now: number,
    fetch: boolean,
    over = false,
  ): { shown: boolean; fading: boolean } {
    const id = tileId(key);
    let tile = kept.get(id);
    if (tile === undefined && fetch && manifest !== null && queue.room(key)) {
      tile = { key, mesh: null, alpha: { value: 0 }, shownAt: null, lastSeen: now };
      kept.set(id, tile);
      queue.load(manifest.folder, manifest.tiles, tile);
    }
    return tile === undefined ? { shown: false, fading: false } : reveal(tile, now, over);
  }

  function render(
    wanted: ReturnType<typeof wantedTiles>,
    drawnBefore: ReadonlySet<string>,
    now: number,
  ): boolean {
    const fallback = wanted !== null && wanted.level.z === options.detail?.level;
    const plan = drawPlan(
      wanted,
      (key) => (kept.get(tileId(key))?.mesh ?? null) !== null,
      drawnBefore,
      fallback,
    );
    let shown = 0;
    let fading = false;
    let finest = 0;
    function draw(key: TileKey, fetch: boolean, over = false): void {
      const seen = show(key, now, fetch, over);
      if (seen.shown) {
        shown += 1;
        finest = Math.max(finest, key.z);
      }
      fading ||= seen.fading;
    }
    for (const parent of plan.beneath) draw(parent, fallback);
    for (const { key, over } of plan.tiles) draw(key, true, over);
    options.reportLevel?.(finest);
    const ids = new Set([...plan.beneath, ...plan.tiles.map(({ key }) => key)].map(tileId));
    // Retry failed detail only after leaving the view, never on each animation frame.
    for (const [id, tile] of kept)
      if (tile.failed === true && tile.key.z === options.detail?.level && !ids.has(id))
        kept.delete(id);
    if (wanted !== null) trim(kept, ids, limits?.kept ?? 0);
    options.report(shown, queue.fetched, kept.size);
    return fading;
  }

  return {
    visible() {
      const patches: TilePatch[] = [];
      for (const { mesh, patch } of kept.values())
        if (mesh?.visible === true && patch) patches.push(patch);
      return patches;
    },
    enable(tiles, folder) {
      manifest ??= { tiles, folder };
      options.requestRender();
    },
    update(camera, on, now) {
      const drawnBefore = hideAll(kept);
      const wanted =
        on && manifest !== null
          ? wantedTiles(manifest.tiles, cameraOnEarth(earth, camera), options.pixels(), limits)
          : null;
      return render(wanted, drawnBefore, now);
    },
  };
}
