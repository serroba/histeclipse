/**
 * A constellation's figure in 3D, in the globe's own space (`figureInSpace.ts`): its lines
 * between its stars where they really are, a faint line of sight from the Sun to each, so it is
 * plain the figure lines up only from here, and each star a dot, white where its distance is
 * sure, amber where it is not, with a bar along the line of sight over the distances its
 * parallax allows. Its name is a button that opens its card.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  Vector3,
} from 'three';
import type { DepthStar } from '../../data/figureDepths';
import { needing } from '../../globe/layerCapabilities';
import type { GlobeLayer } from '../../globe/layerHost';
import { middleOf, type FigureInSpace } from './figureInSpace';
import { ruledLabels } from './nameBoard';
import { starsMatrix } from './starsLayer';

type Triple = readonly [number, number, number];

/** The figure shown, and the Sun's J2000 km from Earth at the moment; null for none. */
export interface FigureInput {
  readonly figure: FigureInSpace;
  readonly sunKm: Triple;
}

/** The three.js layer the Galaxy's view draws alone (`galaxyLayer.ts`): the figure is on it. */
const GALAXY_ONLY = 1;

/** How far an open-ended bar reaches past its star's least distance, as a share of it. */
const OPEN_BAR = 2;

const SURE: Triple = [0.85, 0.9, 1];
const UNSURE: Triple = [1, 0.72, 0.3];

/** A star's colour: white where its distance is sure, amber where it is not. */
const colourOf = (star: DepthStar): Triple => (star.certainty === 'sure' ? SURE : UNSURE);

/** Where a star is along its line of sight at `lightYears`. */
function along(star: DepthStar, lightYears: number): Triple {
  const scale = lightYears / star.lightYears;
  return [star.position[0] * scale, star.position[1] * scale, star.position[2] * scale];
}

/** The figure's parts as flat arrays of x, y, z, light-years about the Sun (J2000). */
export interface FigureParts {
  /** Its lines, two ends each. */
  readonly lines: number[];
  /** From the Sun to each star. */
  readonly sights: number[];
  /** Each unsure star's distances, near end to far, and their colours, r, g, b per end. */
  readonly bars: number[];
  readonly barColours: number[];
  /** Each star, and its colour. */
  readonly points: number[];
  readonly colours: number[];
}

export function figureParts(figure: FigureInSpace): FigureParts {
  const lines = figure.segments.flatMap(([a, b]) => [...a.position, ...b.position]);
  const sights = figure.stars.flatMap((star) => [0, 0, 0, ...star.position]);
  const unsure = figure.stars.filter(({ certainty }) => certainty !== 'sure');
  const bars = unsure.flatMap((star) => {
    const [near, far] = star.range;
    return [...along(star, near), ...along(star, far ?? near * OPEN_BAR)];
  });
  const barColours = unsure.flatMap((star) => {
    // An open-ended bar fades out at its far end: no more is known.
    const end = star.range[1] === null ? [0, 0, 0] : UNSURE;
    return [...UNSURE, ...end];
  });
  return {
    lines,
    sights,
    bars,
    barColours,
    points: figure.stars.flatMap((star) => [...star.position]),
    colours: figure.stars.flatMap((star) => [...colourOf(star)]),
  };
}

function segments(positions: number[], material: LineBasicMaterial, colours?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  if (colours !== undefined) {
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  }
  return new LineSegments(geometry, material);
}

export const figureLayer = needing(['holdPoint'], (host): GlobeLayer<FigureInput | null> => {
  const group = new Group();
  group.name = 'constellation-in-space';
  group.matrixAutoUpdate = false;
  group.visible = false;
  group.layers.enable(GALAXY_ONLY);
  host.scene.add(group);
  const labels = ruledLabels(host, {
    className: 'figure-labels',
    labelClass: 'figure-space-name',
    testId: 'figure-labels',
    pickPrefix: 'galaxy',
  });
  let shown: FigureInSpace | null = null;

  function build(figure: FigureInSpace): void {
    for (const child of [...group.children] as (LineSegments | Points)[]) {
      group.remove(child);
      child.geometry.dispose();
      (child.material as LineBasicMaterial).dispose();
    }
    const parts = figureParts(figure);
    const blend = { transparent: true, depthWrite: false, blending: AdditiveBlending };
    const lines = segments(
      parts.lines,
      new LineBasicMaterial({ color: 0x8fb4ff, opacity: 0.9, ...blend }),
    );
    const sights = segments(
      parts.sights,
      new LineBasicMaterial({ color: 0xffffff, opacity: 0.12, ...blend }),
    );
    const bars = segments(
      parts.bars,
      new LineBasicMaterial({ vertexColors: true, opacity: 0.7, ...blend }),
      parts.barColours,
    );
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(parts.points), 3));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(parts.colours), 3));
    const points = new Points(
      geometry,
      new PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, ...blend }),
    );
    for (const object of [lines, sights, bars, points]) {
      object.frustumCulled = false;
      object.layers.enable(GALAXY_ONLY);
      group.add(object);
    }
  }

  return {
    update(next) {
      const toScene = host.spaceToScene();
      if (next === null || toScene === null) {
        group.visible = false;
        labels.show(null, group.matrix);
        host.holdPoint('figure', null);
        host.requestRender();
        return;
      }
      if (shown !== next.figure) {
        shown = next.figure;
        build(next.figure);
      }
      group.matrix.fromArray(starsMatrix(toScene, next.sunKm));
      group.matrixWorldNeedsUpdate = true;
      group.visible = true;
      // Named by its stars' middle.
      const middle = middleOf(next.figure);
      // The constellation asked for: named as the thing picked is (`nameRule.ts`).
      labels.show(
        [{ key: 'figure', kind: 'figure', name: next.figure.name, at: middle, selected: true }],
        group.matrix,
      );
      // The camera orbits its middle.
      host.holdPoint('figure', new Vector3(...middle).applyMatrix4(group.matrix));
      host.requestRender();
    },
  };
});
