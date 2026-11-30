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
import { tileId, tileRect, tilesInView, type TileCamera, type TileKey } from './tileGrid';

/** Each patch's segments each way: some 15 of LOLA's cells (1.8 km) a segment. */
const SEGMENTS = 48;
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
}

/** Half a cell: how far a patch reaches past its tile's edges, as a share of a tile. */
const overlapOf = (tiles: MoonReliefTiles): number => 0.5 / tiles.tileSize;

/**
 * A patch of the unit sphere over one tile and `overlap` (a share of a tile) beyond each edge,
 * so neighbours overlap rather than leave hairline cracks; its texture coordinates run 0 to 1
 * across the patch (three lays them so away from the poles).
 */
function patchGeometry(tiles: MoonReliefTiles, key: TileKey): SphereGeometry {
  const [u, v, width, height] = tileRect(tiles.level, key);
  const overlap = overlapOf(tiles);
  const grow = 1 + 2 * overlap;
  return new SphereGeometry(
    1,
    SEGMENTS,
    SEGMENTS,
    (u - overlap * width) * 2 * Math.PI,
    width * grow * 2 * Math.PI,
    (1 - v - height - overlap * height) * Math.PI,
    height * grow * Math.PI,
  );
}

/** A tile's patch, raised by `heights`, wearing the Moon's map, Sun and shadow. */
function patchMesh(moon: MoonMesh, tiles: MoonReliefTiles, key: TileKey, heights: Texture): Patch {
  const { tileSize, border, offset, heightStep, radiusKm, level } = tiles;
  const radius = radiusKm * 1000;
  const own = {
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
  const mesh = new Mesh(patchGeometry(tiles, key), material);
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
    const wanted = tilesInView(tiles.level, cameraOnMoon(this.#group, camera), MOST_SHOWN).filter(
      ({ x, y }) => hasMoonTile(tiles, x, y),
    );
    let shown = 0;
    for (const key of wanted) {
      const mesh = this.#tile(manifest, key)?.mesh ?? null;
      if (mesh === null) continue;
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
      tile = { key, mesh: null };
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
          tile.mesh = patchMesh(this.#moon, tiles, tile.key, heights);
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
