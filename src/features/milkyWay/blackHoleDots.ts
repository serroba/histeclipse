/**
 * The Milky Way's weighed black holes in the Galaxy in 3D: a small ring at each one's place, its
 * colour its kind, a dot where they crowd (`blackHoleRings.ts`). Two are named from afar, the
 * nearest and the heaviest, beside those the Galaxy always names (`galaxyPlacement.ts`); closer
 * in, those round the camera are named, a few at a time. A tap on a ring picks it, named or not.
 * On a phone, seen from outside the Galaxy, each is a glint until the black holes are the open
 * topic (`topicMarks.ts`): a glint is not named, and not there to tap.
 *
 * They stand where they are from the Sun today, so in deep time they are not shown. Their file is
 * asked for as the camera heads out past the nearby stars, before the Galaxy shows.
 */

import { Group, Vector3 } from 'three';

import type { BlackHole } from '../../data/blackHoles';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer, LayerFactory, LayerHost } from '../../globe/layerHost';
import {
  DOT,
  GALAXY_ONLY,
  keepRoom,
  type Placed,
  type Rings,
  rings,
  sizesByRank,
} from './blackHoleRings';
import { STELLAR_BLACK_HOLES } from './galaxyBlackHoles';
import { galaxyShown, placementMatrix, sunInModel } from './galaxyPlacement';
import { ruledLabels, type RuledName } from './nameBoard';
import { taps } from './taps';
import { topicAt, type TopicShown } from './topicLight';
import { GLINT, glintSizes, type Marks, marksUnder } from './topicMarks';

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
  /** The kind of thing named, on a phone (#2322); null or absent names them all. */
  readonly topic?: TopicShown | null;
}

/** Scene radii from Earth where their file is asked for, a tenth of where the Galaxy shows. */
const WANTED_FROM = 1e9;
/** And past which the Galaxy gives way to its neighbours (`galaxyLayer.ts`). */
const BEYOND = 5e14;
/** How near a ring a tap must fall, CSS px. */
const TAP = 22;
/** Named from any distance: the nearest, and the heaviest weighed closely. */
const NAMED_AFAR = ['gaia-bh27', 'gaia-bh15'];
/** Within this of the camera, scene radii (some 6,700 light-years), a ring is named... */
const NAMED_WITHIN = 1e13;
/** ...the nearest first, this many at most. */
const NAMED_MOST = 10;
/** The Galaxy names these itself. */
const NAMED_ALREADY = new Set(STELLAR_BLACK_HOLES.map(({ key }) => key));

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

/** Where a point falls on screen, CSS px; null behind the camera, where it would project to its
 * mirror image. */
function onScreen(host: LayerHost, scene: Vector3): readonly [number, number] | null {
  if (scene.clone().applyMatrix4(host.camera.matrixWorldInverse).z >= 0) return null;
  const { clientWidth, clientHeight } = host.container;
  const on = scene.clone().project(host.camera);
  return [((on.x + 1) / 2) * clientWidth, ((1 - on.y) / 2) * clientHeight];
}

/** The ring nearest a tap, within reach of a finger; none if the tap fell on none. */
function tapped(
  host: LayerHost,
  placed: readonly { readonly key: string; readonly scene: Vector3 }[],
  x: number,
  y: number,
): string | null {
  let best: { key: string; away: number } | null = null;
  for (const { key, scene } of placed) {
    const on = onScreen(host, scene);
    if (on === null) continue;
    const away = Math.hypot(on[0] - x, on[1] - y);
    if (away <= TAP && away < (best?.away ?? Infinity)) best = { key, away };
  }
  return best?.key ?? null;
}

/** Rings where there is room, dots where they crowd: whole for the one picked, then those always
 * named. What else is marked keeps off the rings. */
function crowding(
  host: LayerHost,
  placed: readonly (Placed & { readonly scene: Vector3 })[],
  selected: string | null,
): number[] {
  const rank = (key: string) =>
    key === selected ? 0 : NAMED_ALREADY.has(key) ? 1 : NAMED_AFAR.includes(key) ? 2 : 3;
  const spots = placed.map(({ scene }) => onScreen(host, scene));
  const sizes = sizesByRank(placed, rank, (index) => spots[index] ?? null);
  keepRoom(
    host.container,
    spots.flatMap((spot, index) => (spot !== null && (sizes[index] ?? 0) > 0.5 ? [spot] : [])),
  );
  return sizes;
}

/** Each one's size: rings where there is room, or glints with the one picked a whole ring. */
function sizesOf(
  host: LayerHost,
  placed: readonly (Placed & { readonly scene: Vector3 })[],
  selected: string | null,
  marks: Marks,
): number[] {
  if (marks === 'rings') return crowding(host, placed, selected);
  return glintSizes(
    placed.map(({ key }) => key),
    selected,
  );
}

/** How they are marked from `distance`, how much of them shows, and whether they are named. */
function ringsShown({ topic, formed, atCentre }: BlackHoleDotsInput, distance: number) {
  const marks = marksUnder(topicAt(topic, distance), 'black-holes');
  const whole = distance > BEYOND ? 0 : galaxyShown(distance) * formed;
  return { marks, whole, naming: whole >= 0.9 && !atCentre };
}

/** Draw them as their marks say; whether anything changed. */
function mark(drawn: Rings, marks: Marks, sizes: readonly number[]): boolean {
  const dot = marks === 'rings' ? DOT : GLINT;
  const others = marks === 'hidden' ? 0 : 1;
  const same = drawn.dot.value === dot && drawn.others.value === others;
  drawn.dot.value = dot;
  drawn.others.value = others;
  return drawn.grow(sizes) || !same;
}

/** For a reader of the page, and its tests: how they are marked, while the Galaxy shows them. */
function said(host: LayerHost, marks: Marks | null): void {
  if (marks === null) delete host.container.dataset['blackHoles'];
  else host.container.dataset['blackHoles'] = marks;
}

/** The names offered to the rule (`nameRule.ts`): nearest the camera first, as `namedFrom` lists
 * them, which is the order the rule gives them room in. */
function offered(names: readonly Placed[], selected: string | null, open: boolean): RuledName[] {
  return names.map(({ key, name, at }, index) => ({
    key,
    name,
    at,
    kind: 'black-hole',
    selected: key === selected,
    topic: open,
    weight: -index,
  }));
}

/** Their group in the scene, their rings in it, and their names over it. */
function mount(host: LayerHost) {
  const group = new Group();
  group.name = 'black-holes';
  group.matrixAutoUpdate = false;
  group.visible = false;
  group.layers.enable(GALAXY_ONLY);
  const drawn = rings(group);
  host.scene.add(group);
  const labels = ruledLabels(host, {
    className: 'galaxy-labels',
    labelClass: 'black-hole-name',
    testId: 'black-hole-names',
    pickPrefix: 'galaxy',
  });
  return { group, drawn, labels };
}

export function blackHoleDots(
  want: () => void,
  pick: (key: string) => void,
): LayerFactory<BlackHoleDotsInput | null, 'holdPoint'> {
  return needing(['holdPoint'], (host): GlobeLayer<BlackHoleDotsInput | null> => {
    const { group, drawn, labels } = mount(host);
    let input: BlackHoleDotsInput | null = null;
    let from: readonly BlackHole[] | null = null;
    let placed: (Placed & { scene: Vector3 })[] = [];
    let shown = -1;
    let named = '';
    let marks: Marks = 'rings';

    /** Named again only when which ones change, not at every frame of a flight. As glints, or
     * with another kind's topic open, only the one picked is named. */
    function name(on: boolean, moved: boolean): void {
      const selected = input?.selected ?? null;
      const all = on ? namedFrom(placed, host.camera.position, selected) : [];
      const names = marks === 'rings' ? all : all.filter(({ key }) => key === selected);
      const now = names.map(({ key }) => key).join();
      if (now === named && !moved) return;
      named = now;
      labels.show(offered(names, selected, input?.topic === 'black-holes'), group.matrix);
    }

    function fade(moved: boolean): void {
      const distance = host.camera.position.length();
      if (input?.ma !== 0) {
        group.visible = false;
        shown = -1;
        name(false, false);
        said(host, null);
        keepRoom(host.container, []);
        return;
      }
      if (distance > WANTED_FROM) want();
      const { selected } = input;
      const { whole, naming, ...now } = ringsShown(input, distance);
      marks = now.marks;
      said(host, whole > 0 && placed.length > 0 ? marks : null);
      // With another kind's topic open, only the one picked is left to draw.
      const picked = placed.some(({ key }) => key === selected);
      const opacity = marks === 'hidden' && !picked ? 0 : whole;
      if (opacity !== shown) {
        shown = opacity;
        group.visible = opacity > 0 && placed.length > 0;
        drawn.opacity.value = opacity;
        host.requestRender();
      }
      if (!group.visible || marks !== 'rings') keepRoom(host.container, []);
      if (group.visible && mark(drawn, marks, sizesOf(host, placed, selected, marks)))
        host.requestRender();
      name(group.visible && naming, moved);
    }
    host.afterRender(() => {
      fade(false);
    });
    const detach = taps(host.container, (x, y) => {
      if (!group.visible || input?.atCentre === true || marks !== 'rings') return;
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
