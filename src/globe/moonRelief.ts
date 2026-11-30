/**
 * The Moon's ground in relief round its east limb (#1464), for Earthrise seen from lunar orbit:
 * a patch over each tile of LOLA's heights in view, raised by them and shaded by their slopes
 * (`moonReliefShader.ts`), fetched only while the view is on and only for the ground it sees.
 *
 * The patches ride with the Moon, in a group turned as its map is. While they are drawn the
 * Moon's own sphere is sunk below the lowest ground they hold, so its flat facets (a few km
 * inside the true sphere between corners, and above the floor of a deep crater) never show
 * through; the patches are scaled back up to the true size. Leaving the view lets every tile go:
 * the Earthrise camera sees much the same few tiles each time (as the Moon nods, they move by a
 * tile or two), and the browser keeps their files.
 *
 * Standing on the ground (#1465), the camera's own tile is drawn at LOLA's full 118 m, a vertex
 * a cell, so the ground under the eyes is the height the camera stands on; the ring round it more
 * finely than the rest.
 *
 * WebGL glue, covered by the Playwright suite; which tiles are seen is `tileGrid`'s, unit-tested.
 */

import {
  Group,
  Matrix4,
  Mesh,
  NearestFilter,
  NoColorSpace,
  ShaderMaterial,
  SphereGeometry,
  TextureLoader,
  Vector3,
  Vector4,
  type PerspectiveCamera,
  type Texture,
} from 'three';

import { tilePath } from '../data/earthTiles';
import { hasMoonTile, loadMoonReliefTiles, type MoonReliefTiles } from '../data/moonReliefTiles';
import type { StagePart } from '../stage/stage';
import type { Fetch } from '../util/fetchJson';
import { MOON_RELIEF_FRAGMENT, MOON_RELIEF_VERTEX } from './moonReliefShader';
import { MOON_RADIUS_EARTH_RADII } from './spaceFrame';
import {
  tileId,
  tileRect,
  tilesAround,
  tilesInView,
  type TileCamera,
  type TileKey,
  type TileNear,
} from './tileGrid';

/** Each patch's segments each way: some 15 of LOLA's cells (1.8 km) a segment. */
const SEGMENTS = 48;
/** Standing, the ring round the camera's own tile: six cells (700 m) a segment. */
const RING_SEGMENTS = 120;
/** Under this distance from the Moon's centre (in its radii, 35 km up) the camera stands. */
const STANDING = 1 + 35 / 1737.4;
/** Standing, the tiles out to this many from the camera's own. */
const STANDING_RINGS = 2;
/** Metres the Moon's sphere sinks while the patches are drawn: below the lowest ground (-5.7 km). */
const SUNK_METRES = 6000;
/** Tiles drawn at once, and fetched at once. */
const MOST_SHOWN = 64;
const AT_ONCE = 6;

type Patch = Mesh<SphereGeometry, ShaderMaterial>;
type MoonMesh = Patch;

interface Tile {
  readonly key: TileKey;
  mesh: Patch | null;
  /** The segments its patch is to have each way. */
  segments: number;
}

/** Half a cell: how far a patch reaches past its tile's edges, as a share of a tile. */
const overlapOf = (tiles: MoonReliefTiles): number => 0.5 / tiles.tileSize;

/**
 * A patch of the unit sphere over one tile and `overlap` (a share of a tile) beyond each edge,
 * so neighbours overlap rather than leave hairline cracks; its texture coordinates run 0 to 1
 * across the patch (three lays them so away from the poles). Its vertices are laid from
 * `origin`, its middle (`moonReliefShader.ts`).
 */
function patchGeometry(
  tiles: MoonReliefTiles,
  key: TileKey,
  segments: number,
  origin: Vector3,
): SphereGeometry {
  const geometry = sphereOver(tiles, key, segments);
  geometry.translate(-origin.x, -origin.y, -origin.z);
  return geometry;
}

/** The middle of a tile's patch, on the unit sphere's scale (inside it, between its corners). */
function middleOf(tiles: MoonReliefTiles, key: TileKey): Vector3 {
  const corners = sphereOver(tiles, key, 2);
  corners.computeBoundingBox();
  const middle = corners.boundingBox?.getCenter(new Vector3()) ?? new Vector3();
  corners.dispose();
  return middle;
}

function sphereOver(tiles: MoonReliefTiles, key: TileKey, segments: number): SphereGeometry {
  const [u, v, width, height] = tileRect(tiles.level, key);
  const overlap = overlapOf(tiles);
  const grow = 1 + 2 * overlap;
  return new SphereGeometry(
    1,
    segments,
    segments,
    (u - overlap * width) * 2 * Math.PI,
    width * grow * 2 * Math.PI,
    (1 - v - height - overlap * height) * Math.PI,
    height * grow * Math.PI,
  );
}

/** A tile's patch, raised by `heights`, wearing the Moon's map, Sun and shadow. */
function patchMesh(
  moon: MoonMesh,
  tiles: MoonReliefTiles,
  { key, segments }: Tile,
  heights: Texture,
): Patch {
  const { tileSize, border, offset, heightStep, radiusKm, level } = tiles;
  const radius = radiusKm * 1000;
  const origin = middleOf(tiles, key);
  const own = {
    origin: { value: origin },
    heights: { value: heights },
    cells: { value: new Vector3(tileSize, border, tileSize + 2 * border) },
    reading: { value: new Vector3(offset, heightStep, radius) },
    overlap: { value: overlapOf(tiles) },
    cellMetres: { value: (Math.PI * radius) / (level.rows * tileSize) },
    mapRect: { value: new Vector4(...tileRect(level, key)) },
  };
  const material = new ShaderMaterial({
    uniforms: {},
    vertexShader: MOON_RELIEF_VERTEX,
    fragmentShader: MOON_RELIEF_FRAGMENT,
  });
  // Shared with the Moon, taken afresh before each draw: it swaps its map for a sharper one.
  const share = (): void => {
    Object.assign(material.uniforms, moon.material.uniforms, own);
  };
  share();
  const mesh = new Mesh(patchGeometry(tiles, key, segments, origin), material);
  mesh.position.copy(origin);
  mesh.onBeforeRender = share;
  mesh.frustumCulled = false;
  mesh.visible = false;
  return mesh;
}

function dispose(mesh: Patch): void {
  mesh.removeFromParent();
  mesh.geometry.dispose();
  mesh.material.dispose();
  (mesh.material.uniforms['heights']?.value as Texture | undefined)?.dispose();
}

/** Heights are data: read as they are, a cell at a time, the first row the north's. */
function asData(texture: Texture): void {
  texture.colorSpace = NoColorSpace;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.flipY = false;
}

const toLocal = new Matrix4();
const eye = new Vector3();
const forward = new Vector3();
const up = new Vector3();

/** The camera in the patches' frame: the Moon's map's, its radius 1. */
function cameraOnMoon(group: Group, camera: PerspectiveCamera): TileCamera {
  group.updateWorldMatrix(true, false);
  toLocal.copy(group.matrixWorld).invert();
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

/**
 * The tiles to draw, nearest first, with how many out from the camera's they lie when it stands
 * on the ground (NaN from orbit, where rays across the view find them).
 */
function wantedTiles(tiles: MoonReliefTiles, camera: TileCamera): TileNear[] {
  const standing = Math.hypot(...camera.eye) < STANDING;
  const near = standing
    ? tilesAround(tiles.level, camera.eye, camera.forward, STANDING_RINGS)
    : tilesInView(tiles.level, camera, MOST_SHOWN).map((key) => ({ key, ring: Number.NaN }));
  return near.filter(({ key }) => hasMoonTile(tiles, key.x, key.y));
}

/** A patch's segments: a vertex a cell under a standing camera, finer round it. */
function segmentsFor(tiles: MoonReliefTiles, ring: number): number {
  if (ring === 0) return tiles.tileSize;
  return ring === 1 ? RING_SEGMENTS : SEGMENTS;
}

interface Manifest {
  readonly tiles: MoonReliefTiles;
  readonly folder: string;
}

/** The tiles in view, fetched, drawn and let go. */
class MoonRelief {
  readonly #moon: MoonMesh;
  readonly #group = new Group();
  readonly #kept = new Map<string, Tile>();
  readonly #load: (url: string) => Promise<Texture>;
  readonly #arrived: () => void;
  #loading = 0;
  #fetched = 0;

  constructor(moon: MoonMesh, arrived: () => void, load: (url: string) => Promise<Texture>) {
    this.#moon = moon;
    this.#arrived = arrived;
    this.#load = load;
    // The Moon's mesh turns its map's longitude 0 to +Z (`moonMesh.ts`): turned back, as the
    // patches are laid in the map's own frame.
    this.#group.rotation.y = -Math.PI / 2;
    this.#group.visible = false;
    moon.add(this.#group);
  }

  /** How many tiles are drawn, were fetched and are kept. */
  counts(shown: number): string {
    return [shown, this.#fetched, this.#kept.size].join('/');
  }

  /** Draw nothing, and the Moon's sphere at its true size. */
  rest(): void {
    for (const tile of this.#kept.values()) if (tile.mesh !== null) tile.mesh.visible = false;
    this.#group.visible = false;
    this.#moon.scale.setScalar(1);
  }

  /** Let every tile go, their textures freed; those still on their way are freed on arrival. */
  letGo(): void {
    for (const tile of this.#kept.values()) if (tile.mesh !== null) dispose(tile.mesh);
    this.#kept.clear();
  }

  /** Draw the tiles `camera` sees, fetching those missing; how many are drawn. */
  show(manifest: Manifest, camera: PerspectiveCamera): number {
    this.rest();
    const sunk = 1 - SUNK_METRES / (manifest.tiles.radiusKm * 1000);
    this.#moon.scale.setScalar(sunk);
    this.#group.scale.setScalar(MOON_RADIUS_EARTH_RADII / sunk);
    this.#group.visible = true;
    const { tiles } = manifest;
    let shown = 0;
    for (const { key, ring } of wantedTiles(tiles, cameraOnMoon(this.#group, camera))) {
      const tile = this.#tile(manifest, key);
      if (tile === undefined) continue;
      tile.segments = segmentsFor(tiles, ring);
      const mesh = tile.mesh;
      if (mesh === null) continue;
      if (mesh.geometry.parameters.widthSegments !== tile.segments) {
        mesh.geometry.dispose();
        mesh.geometry = patchGeometry(tiles, key, tile.segments, mesh.position);
      }
      mesh.visible = true;
      shown += 1;
    }
    return shown;
  }

  /** The tile kept for `key`, asked for now if it is not and there is room. */
  #tile(manifest: Manifest, key: TileKey): Tile | undefined {
    const id = tileId(key);
    let tile = this.#kept.get(id);
    if (tile === undefined && this.#loading < AT_ONCE) {
      tile = { key, mesh: null, segments: SEGMENTS };
      this.#kept.set(id, tile);
      this.#fetch(manifest, tile);
    }
    return tile;
  }

  #fetch({ tiles, folder }: Manifest, tile: Tile): void {
    const { z, x, y } = tile.key;
    this.#loading += 1;
    this.#fetched += 1;
    const settled = (): void => {
      this.#loading -= 1;
      this.#arrived();
    };
    this.#load(`${folder}${tilePath(tiles, z, x, y)}`).then(
      (heights) => {
        asData(heights);
        if (this.#kept.get(tileId(tile.key)) === tile) {
          tile.mesh = patchMesh(this.#moon, tiles, tile, heights);
          this.#group.add(tile.mesh);
        } else heights.dispose();
        settled();
      },
      // Its mesh stays null: not asked again until it is let go and seen anew.
      settled,
    );
  }
}

/** How the relief fetches its manifest and its tiles: the network's, unless a test's. */
export interface MoonReliefFetch {
  readonly json: Fetch;
  readonly texture: (url: string) => Promise<Texture>;
}

const NETWORK: MoonReliefFetch = {
  json: (url) => fetch(url),
  texture: (url) => new TextureLoader().loadAsync(url),
};

/**
 * The relief as a part of the stage: drawn each frame the Earthrise view is on (the globe's
 * `data-view`) and the Moon is placed. Its tiles are kept beside the Moon's map, in
 * `moon-relief-tiles/`; their manifest is fetched the first time. How many tiles are drawn, were
 * fetched and are kept is on the globe's `data-moon-relief`, for tests.
 */
export function moonReliefPart(
  moon: MoonMesh,
  camera: PerspectiveCamera,
  container: HTMLElement,
  stage: { invalidate(): void },
  moonMapUrl: string,
  { json, texture }: MoonReliefFetch = NETWORK,
): StagePart {
  const folder = moonMapUrl.replace(/[^/]*$/, 'moon-relief-tiles/');
  const relief = new MoonRelief(
    moon,
    () => {
      stage.invalidate();
    },
    texture,
  );
  let manifest: Manifest | null = null;
  let asked = false;
  const ask = (): void => {
    asked = true;
    loadMoonReliefTiles(`${folder}manifest.json`, json).then(
      (tiles) => {
        manifest = { tiles, folder };
        stage.invalidate();
      },
      // Without the tiles the view keeps the Moon's own map.
      () => undefined,
    );
  };
  return {
    beforeRender() {
      const on = container.dataset['view'] === 'earthrise' && moon.visible;
      if (on && !asked) ask();
      if (!on) relief.letGo();
      if (!on || manifest === null) relief.rest();
      container.dataset['moonRelief'] = relief.counts(
        on && manifest !== null ? relief.show(manifest, camera) : 0,
      );
      return false;
    },
  };
}
