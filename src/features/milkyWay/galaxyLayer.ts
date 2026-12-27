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
  type Material,
  NormalBlending,
  Points,
  PointsMaterial,
} from 'three';
import {
  galaxyModel,
  patternsShown,
  positionsAt,
  type GalaxyModel,
  type Population,
} from '../../astro/galaxyModel';
import { ARMS } from '../../astro/milkyWay';
import { needing } from '../../globe/layerCapabilities';
import { galacticGuide } from './armView';
import type { GlobeLayer, LayerHost } from '../../globe/layerHost';
import { nebulaMarkers } from './nebulaMarkers';
import { centreGlow } from './galaxyGlow';
import { greyed } from './knownGrey';
import { ruledLabels, type RuledName } from './nameBoard';
import { namedUnder, starlight, topicAt, type TopicShown } from './topicLight';
import { galaxyNames, galaxyShown, placementMatrix, sunInModel } from './galaxyPlacement';

type Triple = readonly [number, number, number];

/** What the Galaxy shows: the moment, Ma (0 today), and the Sun's J2000 km from Earth then. */
export interface GalaxyInput {
  readonly ma: number;
  readonly sunKm: Triple;
  /** The camera is at the black hole (`centreLayer.ts`): its glow, blown up there, and the
   * Galaxy's names are left out, the stars kept round about. */
  readonly atCentre?: boolean;
  readonly selected?: string | null;
  readonly nebulae?: boolean;
  /** How much of the Galaxy had formed on the universe's clock, 0 to 1 (#1950): its drawing
   * fades with it, while the view out here stays the Galaxy's, the planets left behind. */
  readonly formed?: number;
  /** The kind of thing named, on a phone (#2322); null or absent names them all. */
  readonly topic?: TopicShown | null;
  /** Colour says how we know it (#2339): the model, which this is, in grey. */
  readonly known?: boolean;
}

/** How much of the Galaxy had formed: all of it unless the universe's clock says otherwise. */
function formedOf(input: GalaxyInput | null): number {
  return input?.formed ?? 1;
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
  bar: 0.1,
  young: 0.65,
};

/**
 * The three.js layer the Galaxy is also on: out at its scale the camera draws that layer alone,
 * for the Solar System's objects there are far below a pixel and beyond the graphics' precision,
 * which smears them across the view.
 */
const GALAXY_ONLY = 1;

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
    size: 1.2,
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

/**
 * The model's look while colour says how we know it (#2339): grey, the patterns one grey drawn
 * over itself, for their light adds up to white; and the mark of the measured stars standing out
 * on it (`measuredMark.css`).
 */
function knownLook(host: LayerHost, old: Material, patterns: Material, glow: Material) {
  const grey = greyed([
    { material: old, kept: 0.6 },
    { material: patterns, flat: 0.55 },
    { material: glow, kept: 0.35 },
  ]);
  return (known: boolean): void => {
    grey(known);
    host.container.toggleAttribute('data-known', known);
  };
}

/** What kind of thing one of the Galaxy's own names is, for the rule (`nameRule.ts`). */
function kindOf(key: string): RuledName['kind'] {
  if (key === 'sun' || key === 'centre') return key;
  return ARMS.some((arm) => arm.id === key) ? 'arm' : 'black-hole';
}

/** The names offered while `shown` of the Galaxy is: none until it is all but whole in view. */
function namesInView(
  input: GalaxyInput | null,
  shown: number,
  topic: TopicShown | null,
): RuledName[] | null {
  if (input === null || shown < 0.9 || input.atCentre === true) return null;
  const { ma, selected } = input;
  const open = topic !== null && topic !== 'rest';
  // The one picked keeps its name whatever topic is open (#2332).
  return (
    galaxyNames(ma, patternsShown(ma) > 0.5)
      .filter(({ key }) => namedUnder(topic, key) || key === selected)
      // The gold arc marks a selected arm.
      .filter(({ key }) => key !== selected || kindOf(key) !== 'arm')
      .map((name) => ({
        ...name,
        kind: kindOf(name.key),
        selected: name.key === selected,
        topic: open,
        // Of the arms, the outer first: their names lie apart, clear of the crowd at the centre.
        weight: kindOf(name.key) === 'arm' ? Math.hypot(name.at[0], name.at[1]) : 0,
      }))
  );
}

function galaxyLabels(host: LayerHost) {
  return ruledLabels(host, {
    className: 'galaxy-labels',
    labelClass: 'galaxy-space-name',
    testId: 'galaxy-labels',
    pickPrefix: 'galaxy',
  });
}

export const galaxyLayer = needing(
  ['holdPoint', 'frameGalaxy'],
  (host): GlobeLayer<GalaxyInput | null> => {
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
    const known = knownLook(host, old.material, patterns.material, glow.material);
    for (const object of [group, old.points, patterns.points, glow])
      object.layers.enable(GALAXY_ONLY);
    host.scene.add(group);
    const guide = galacticGuide(host, group);
    const labels = galaxyLabels(host);
    const galactic = galacticView(host);
    let input: GalaxyInput | null = null;
    nebulaMarkers(
      host,
      group,
      () => input?.nebulae === true && host.camera.position.length() <= 5e14,
      () => input?.topic ?? null,
    );
    let placedMa: number | null = null;
    let shown = -1;
    let beyond = false;
    let topic: TopicShown | null = null;

    /** How much shows at this camera, the patterns as far as their time allows; the names. */
    function fade(): void {
      const distance = host.camera.position.length();
      const base = input === null ? 0 : galaxyShown(distance);
      const far = base > 0 && distance > 5e14;
      const now = base * Math.min(1, Math.max(0, (2e15 - distance) / 1.5e15)) * formedOf(input);
      const open = topicAt(input?.topic, distance);
      if (now === shown && far === beyond && open === topic) return;
      beyond = far;
      topic = open;
      const light = starlight(open);
      shown = now;
      // A deep-time scrub changes the age even at Earth scale. Only position
      // the stars when they enter view, using the latest age on that frame.
      if (now > 0 && input && placedMa !== input.ma) {
        placedMa = input.ma;
        positionsAt(model, input.ma, all);
        old.place(all);
        patterns.place(all);
      }
      group.visible = now > 0;
      galactic(base >= 0.9);
      old.material.opacity = now * light.old;
      glow.material.opacity = now * 0.8 * light.old;
      glow.visible = input?.atCentre !== true;
      patterns.material.opacity = now * light.arms * (input === null ? 0 : patternsShown(input.ma));
      labels.show(far ? null : namesInView(input, now, open), group.matrix);
      host.requestRender();
    }

    host.afterRender(fade);

    return {
      update(next) {
        const toScene = host.spaceToScene();
        if (next === null || toScene === null) {
          guide(null, 0);
          input = null;
          host.frameGalaxy(null);
          group.visible = false;
          shown = -1;
          labels.show(null, group.matrix);
          return;
        }
        input = next;
        known(next.known === true);
        group.matrix.fromArray(placementMatrix(toScene, sunInModel(next.ma), next.sunKm));
        group.matrixWorldNeedsUpdate = true;
        host.frameGalaxy(group.matrix);
        guide(next.selected ?? null, next.ma);
        if (shown !== 0) shown = -1;
        fade();
      },
    };
  },
);
