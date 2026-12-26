/**
 * The Milky Way's weighed black holes in the Galaxy in 3D: a small ring at each one's place, its
 * colour its kind. Two are named from afar, the nearest and the heaviest, beside those the Galaxy
 * always names (`galaxyPlacement.ts`); closer in, those round the camera are named, a few at a
 * time. A tap on a ring picks it, named or not.
 *
 * They stand where they are from the Sun today, so in deep time they are not shown. Their file is
 * asked for as the camera heads out past the nearby stars, before the Galaxy shows.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  Group,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';

import type { BlackHole } from '../../data/blackHoles';
import { valueOf } from '../../data/blackHoles';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer, LayerFactory, LayerHost } from '../../globe/layerHost';
import { BLACK_HOLE_KINDS } from './blackHoleFacts';
import { blackHoleAt, STELLAR_BLACK_HOLES } from './galaxyBlackHoles';
import { galaxyShown, placementMatrix, sunInModel } from './galaxyPlacement';
import { spaceLabels } from './spaceLabels';
import { taps } from './taps';

type Triple = readonly [number, number, number];

export interface BlackHoleDotsInput {
  readonly ma: number;
  readonly sunKm: Triple;
  readonly holes: readonly BlackHole[] | null;
  readonly selected: string | null;
  /** The camera is at Sagittarius A*, where nothing else is named. */
  readonly atCentre: boolean;
  /** How much of the Galaxy had formed on the universe's clock, 0 to 1. */
  readonly formed: number;
}

/** The three.js layer the camera draws alone out here (`galaxyLayer.ts`). */
const GALAXY_ONLY = 1;
/** Scene radii from Earth where their file is asked for, a tenth of where the Galaxy shows. */
const WANTED_FROM = 1e9;
/** And past which the Galaxy gives way to its neighbours (`galaxyLayer.ts`). */
const BEYOND = 5e14;
/** A ring's width on screen, CSS px, and how near a tap must fall. */
const RING = 11;
const TAP = 22;
/** Named from any distance: the nearest, and the heaviest weighed closely. */
const NAMED_AFAR = ['gaia-bh27', 'gaia-bh15'];
/** Within this of the camera, scene radii (some 6,700 light-years), a ring is named... */
const NAMED_WITHIN = 1e13;
/** ...the nearest first, this many at most. */
const NAMED_MOST = 10;
/** The Galaxy names these itself. */
const NAMED_ALREADY = new Set(STELLAR_BLACK_HOLES.map(({ key }) => key));

/** A ring round a dark middle, white for each point's colour to tint. */
function ringTexture(): DataTexture {
  const side = 32;
  const data = new Uint8Array(side * side * 4);
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const out = Math.hypot(col + 0.5 - side / 2, row + 0.5 - side / 2) / (side / 2);
      const ring = Math.max(0, 1 - Math.abs(out - 0.72) / 0.24);
      const light = Math.round(255 * Math.min(1, ring * 1.6));
      const alpha = out < 0.72 ? Math.max(ring * 1.6, 0.8) : ring * 1.6;
      data.set([light, light, light, Math.round(255 * Math.min(1, alpha))], (row * side + col) * 4);
    }
  }
  const texture = new DataTexture(data, side, side);
  texture.needsUpdate = true;
  return texture;
}

interface Placed {
  readonly key: string;
  readonly name: string;
  readonly at: Triple;
}

function rings(group: Group) {
  const material = new PointsMaterial({
    map: ringTexture(),
    size: RING,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(new BufferGeometry(), material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  points.layers.enable(GALAXY_ONLY);
  group.add(points);
  return {
    material,
    place(holes: readonly BlackHole[]): Placed[] {
      const sun = sunInModel(0);
      const placed = holes.map((hole) => ({
        key: hole.key,
        name: hole.name,
        at: blackHoleAt({ ra: hole.ra, dec: hole.dec, kpc: valueOf(hole.kpc) }, sun),
      }));
      const colours = holes.flatMap(({ kind }) =>
        new Color(BLACK_HOLE_KINDS[kind].colour).toArray(),
      );
      points.geometry.setAttribute(
        'position',
        new BufferAttribute(new Float32Array(placed.flatMap(({ at }) => at)), 3),
      );
      points.geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
      return placed;
    },
  };
}

/** Which to name with the camera at `eye`: the one picked, those round about, the two from afar. */
export function namedFrom(
  placed: readonly (Placed & { readonly scene: Vector3 })[],
  eye: Vector3,
  selected: string | null,
): Placed[] {
  const near = placed
    .map((hole) => ({ hole, away: hole.scene.distanceTo(eye) }))
    .filter(({ hole, away }) => away < NAMED_WITHIN && !NAMED_ALREADY.has(hole.key))
    .sort((a, b) => a.away - b.away)
    .slice(0, NAMED_MOST)
    .map(({ hole }) => hole.key);
  const keys = [
    ...(selected === null || NAMED_ALREADY.has(selected) ? [] : [selected]),
    ...near,
    ...NAMED_AFAR,
  ];
  return [...new Set(keys)].flatMap((key) => placed.find((hole) => hole.key === key) ?? []);
}

/** The ring nearest a tap, within reach of a finger; none if the tap fell on none. */
function tapped(
  host: LayerHost,
  placed: readonly { readonly key: string; readonly scene: Vector3 }[],
  x: number,
  y: number,
): string | null {
  const { clientWidth, clientHeight } = host.container;
  let best: { key: string; away: number } | null = null;
  for (const { key, scene } of placed) {
    // Behind the camera, a point would project to its mirror image.
    if (scene.clone().applyMatrix4(host.camera.matrixWorldInverse).z >= 0) continue;
    const on = scene.clone().project(host.camera);
    const away = Math.hypot(
      ((on.x + 1) / 2) * clientWidth - x,
      ((1 - on.y) / 2) * clientHeight - y,
    );
    if (away <= TAP && away < (best?.away ?? Infinity)) best = { key, away };
  }
  return best?.key ?? null;
}

export function blackHoleDots(
  want: () => void,
  pick: (key: string) => void,
): LayerFactory<BlackHoleDotsInput | null, 'holdPoint'> {
  return needing(['holdPoint'], (host): GlobeLayer<BlackHoleDotsInput | null> => {
    const group = new Group();
    group.name = 'black-holes';
    group.matrixAutoUpdate = false;
    group.visible = false;
    group.layers.enable(GALAXY_ONLY);
    const drawn = rings(group);
    host.scene.add(group);
    const labels = spaceLabels(host, {
      className: 'galaxy-labels',
      labelClass: 'black-hole-name',
      testId: 'black-hole-names',
      pickPrefix: 'galaxy',
    });
    let input: BlackHoleDotsInput | null = null;
    let from: readonly BlackHole[] | null = null;
    let placed: (Placed & { scene: Vector3 })[] = [];
    let shown = -1;
    let named = '';

    /** Named again only when which ones change, not at every frame of a flight. */
    function name(on: boolean, moved: boolean): void {
      const names = on ? namedFrom(placed, host.camera.position, input?.selected ?? null) : [];
      const now = names.map(({ key }) => key).join();
      if (now === named && !moved) return;
      named = now;
      labels.show(names.length === 0 ? null : names, group.matrix);
    }

    function fade(moved: boolean): void {
      const distance = host.camera.position.length();
      if (input?.ma !== 0) {
        group.visible = false;
        shown = -1;
        name(false, false);
        return;
      }
      if (distance > WANTED_FROM) want();
      const opacity = distance > BEYOND ? 0 : galaxyShown(distance) * input.formed;
      if (opacity !== shown) {
        shown = opacity;
        group.visible = opacity > 0 && placed.length > 0;
        drawn.material.opacity = opacity;
        host.requestRender();
      }
      name(group.visible && opacity >= 0.9 && !input.atCentre, moved);
    }
    host.afterRender(() => {
      fade(false);
    });
    const detach = taps(host.container, (x, y) => {
      if (!group.visible || input?.atCentre === true) return;
      const key = tapped(host, placed, x, y);
      if (key !== null) pick(key);
    });

    return {
      update(next) {
        const toScene = host.spaceToScene();
        input = toScene === null ? null : next;
        if (toScene !== null && next !== null) {
          group.matrix.fromArray(placementMatrix(toScene, sunInModel(next.ma), next.sunKm));
          group.matrixWorldNeedsUpdate = true;
          if (next.holes !== null && next.holes !== from) {
            from = next.holes;
            placed = drawn.place(from).map((hole) => ({ ...hole, scene: new Vector3() }));
          }
          for (const { at, scene } of placed) scene.set(...at).applyMatrix4(group.matrix);
          // The Galaxy's guide lets go of it (`armView.ts`), as of its arms and its own names.
          const held = placed.find(({ key }) => key === next.selected);
          if (held !== undefined) host.holdPoint(`galactic:${held.key}`, held.scene.clone());
        }
        shown = -1;
        fade(true);
      },
      dispose: detach,
    };
  });
}
