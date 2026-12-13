/**
 * The Milky Way in 3D, in the globe's own scene (#434): the model's points (`astro/galaxyModel`)
 * placed each moment where the Galaxy is about the Sun (`galaxyPlacement`), so zooming out from
 * Earth past the Solar System and the nearby stars reaches it, the same space throughout. It
 * shows as the camera leaves the Solar System (`galaxyShown`), and names the Sun, the centre and
 * the arms when it is near whole in view.
 *
 * Two clouds: the old stars, the discs and the bulge, always; and the patterns, the young stars
 * along the arms and the long bar, as far back as their pattern speeds hold (`patternsShown`).
 * Each point a fixed size on screen, its colour its population's: old stars warm, the bulge's
 * and the bar's oldest orange, the young stars blue.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  type Matrix4,
  NormalBlending,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';
import {
  galaxyModel,
  patternsShown,
  positionsAt,
  type GalaxyModel,
  type Population,
} from '../../astro/galaxyModel';
import { createNameLabels, type LayerFactory, type LayerHost } from '../../globe/layerHost';
import { centreGlow } from './galaxyGlow';
import {
  galaxyNames,
  galaxyShown,
  placementMatrix,
  sunInModel,
  type GalaxyName,
} from './galaxyPlacement';

type Triple = readonly [number, number, number];

/** What the Galaxy shows: the moment, Ma (0 today), and the Sun's J2000 km from Earth then. */
export interface GalaxyInput {
  readonly ma: number;
  readonly sunKm: Triple;
}

/** Each population's colour, linear RGB, and how bright its points are drawn. */
const COLOURS: Readonly<Record<Population, readonly [number, number, number]>> = {
  thin: [1.0, 0.93, 0.8],
  thick: [1.0, 0.82, 0.62],
  bulge: [1.0, 0.72, 0.45],
  bar: [1.0, 0.75, 0.5],
  young: [0.62, 0.76, 1.0],
};
const BRIGHTNESS: Readonly<Record<Population, number>> = {
  // The old stars, drawn over one another: their colour as it is.
  thin: 0.75,
  thick: 0.55,
  bulge: 0.85,
  // The patterns' light adds up: the bar, many points on a small patch, dim each.
  bar: 0.2,
  young: 0.85,
};

/**
 * The three.js layer the Galaxy is also on: out at its scale the camera draws that layer alone,
 * for the Solar System's objects there are far below a pixel and beyond the graphics' precision,
 * which smears them across the view.
 */
const GALAXY_ONLY = 1;

/** How far from the camera, Earth radii, a name's stand-in lies: near enough to project. */
const NAMED_AT = 1e6;

/** Which points go in which cloud: the patterns are the young stars and the bar. */
const PATTERNS = new Set<Population>(['young', 'bar']);

/** One cloud: the indices of the model's points it holds, its geometry and its points. */
function cloud(model: GalaxyModel, holds: (kind: Population) => boolean, additive: boolean) {
  const indices: number[] = [];
  const colours: number[] = [];
  model.points.forEach(({ population }, index) => {
    if (!holds(population)) return;
    indices.push(index);
    const [r, g, b] = COLOURS[population];
    const brightness = BRIGHTNESS[population];
    colours.push(r * brightness, g * brightness, b * brightness);
  });
  const positions = new Float32Array(indices.length * 3);
  const geometry = new BufferGeometry();
  const position = new BufferAttribute(positions, 3);
  geometry.setAttribute('position', position);
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  const material = new PointsMaterial({
    size: 1.4,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    // The young stars' light adds up; the old stars, so many at the centre, are drawn over one
    // another, or the bulge would be one white blot.
    blending: additive ? AdditiveBlending : NormalBlending,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    material,
    /** Lay its points out from the whole model's positions. */
    place(all: Float32Array): void {
      indices.forEach((index, at) => {
        positions.set(all.subarray(index * 3, index * 3 + 3), at * 3);
      });
      position.needsUpdate = true;
    },
  };
}

/**
 * The Galaxy's names: far out they project to a depth of 1 (the scene's near plane is a
 * ten-thousandth of an Earth radius, the Galaxy 10¹⁴ away), where the label layout drops them,
 * so each is named at a stand-in on the same line of sight a million radii from the camera, the
 * same place on screen, moved there before every layout (made before the labels, so its hook
 * runs first).
 */
function galaxyLabels(host: LayerHost) {
  let named: { readonly at: Vector3; readonly stand: Vector3 }[] = [];
  host.afterRender(() => {
    const eye = host.camera.position;
    for (const { at, stand } of named) stand.copy(at).sub(eye).setLength(NAMED_AT).add(eye);
  });
  const names = createNameLabels(host, {
    className: 'galaxy-labels',
    labelClass: 'galaxy-space-name',
    testId: 'galaxy-labels',
  });
  return {
    /** Name these model points, through the Galaxy's matrix; null names none. */
    show(found: readonly GalaxyName[] | null, matrix: Matrix4): void {
      if (found === null) {
        named = [];
        names.show(null);
        return;
      }
      const eye = host.camera.position;
      named = found.map(({ at }) => {
        const point = new Vector3(...at).applyMatrix4(matrix);
        return { at: point, stand: point.clone().sub(eye).setLength(NAMED_AT).add(eye) };
      });
      names.show(
        found.map(({ key, name }, index) => ({
          key,
          name,
          pick: `galaxy:${key}`,
          scene: named[index]?.stand ?? new Vector3(),
        })),
      );
    },
  };
}

/**
 * Out at the Galaxy's scale: the camera draws the Galaxy alone, and the Solar System's markers,
 * all on one point there, give way to its names (spaceMarkers' rule in milkyWay.css). Coming
 * back in, the camera draws what it did before.
 */
function galacticView(host: LayerHost) {
  let before: number | null = null;
  return (out: boolean): void => {
    if (out) {
      host.container.dataset['galactic'] = 'true';
      before ??= host.camera.layers.mask;
      host.camera.layers.set(GALAXY_ONLY);
      return;
    }
    delete host.container.dataset['galactic'];
    if (before !== null) host.camera.layers.mask = before;
    before = null;
  };
}

export const galaxyLayer: LayerFactory<GalaxyInput | null> = (host) => {
  const model = galaxyModel();
  const all = new Float32Array(model.count * 3);
  const old = cloud(model, (kind) => !PATTERNS.has(kind), false);
  const patterns = cloud(model, (kind) => PATTERNS.has(kind), true);
  const group = new Group();
  group.name = 'galaxy';
  group.matrixAutoUpdate = false;
  group.visible = false;
  const glow = centreGlow();
  group.add(old.points, patterns.points, glow);
  for (const object of [group, old.points, patterns.points, glow])
    object.layers.enable(GALAXY_ONLY);
  host.scene.add(group);
  const labels = galaxyLabels(host);
  const galactic = galacticView(host);
  let input: GalaxyInput | null = null;
  let placedMa: number | null = null;
  let shown = -1;

  /** How much shows at this camera, the patterns as far as their time allows; the names. */
  function fade(): void {
    const now = input === null ? 0 : galaxyShown(host.camera.position.length());
    if (now === shown) return;
    shown = now;
    group.visible = now > 0;
    galactic(now >= 0.9);
    old.material.opacity = now;
    glow.material.opacity = now * 0.8;
    patterns.material.opacity = now * (input === null ? 0 : patternsShown(input.ma));
    // Named once all but whole in view.
    labels.show(
      input === null || now < 0.9 ? null : galaxyNames(input.ma, patternsShown(input.ma) > 0.5),
      group.matrix,
    );
    host.requestRender();
  }

  host.afterRender(fade);

  return {
    update(next) {
      input = next;
      const toScene = host.spaceToScene();
      if (next === null || toScene === null) {
        group.visible = false;
        shown = -1;
        labels.show(null, group.matrix);
        return;
      }
      if (placedMa !== next.ma) {
        placedMa = next.ma;
        positionsAt(model, next.ma, all);
        old.place(all);
        patterns.place(all);
      }
      group.matrix.fromArray(placementMatrix(toScene, sunInModel(next.ma), next.sunKm));
      group.matrixWorldNeedsUpdate = true;
      shown = -1;
      fade();
    },
  };
};
