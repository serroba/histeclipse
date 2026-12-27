/**
 * The plan's areas on the ground, close over the Thames (#2060): each filled by what the plan
 * means for its risk of flooding, with a line round it and its name. While a step of the plan is
 * followed (#2396), the areas it is not about are fainter: a colour still means an area's aim.
 *
 * Three.js glue; the shapes are worked out in `globe/groundShapes.ts`.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineSegments,
  Mesh,
  ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';

import type { ThamesArea, ThamesAreas } from '../../data/thamesAreas';
import { UNROLL } from '../../globe/bendShader';
import { bendOf } from '../../globe/earthBend';
import { groundShape } from '../../globe/groundShapes';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';
import { element } from '../../ui/dom';
import type { Asked } from './planArea';
import { thamesMarks } from './thamesMarks';
import type { Step } from './thamesModel';
import { reachOf } from './thamesReach';
import { RISKS } from './thamesRisk';

/**
 * On the ground itself, as the mines' outlines are (#2078), so what is over the horizon is told by
 * the angle and not by the depth of things. As the globe opens into a map they go with it.
 */
const vertexShader = /* glsl */ `
#include <common>
${UNROLL}
attribute vec3 tint;
attribute float glow;
uniform vec3 eye;
varying vec3 colour;
varying float lit;
varying float above;
void main() {
  colour = tint;
  lit = glow;
  above = dot(position, eye) - 1.0;
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  if (earthFold.x > 0.0) {
    above = 1.0;
    float east = atan(-position.z, position.x) - earthFold.y;
    east -= 2.0 * PI * floor(east / (2.0 * PI) + 0.5);
    seen.xyz = unroll(vec2(east, asin(position.y)), 0.0);
  }
  gl_Position = projectionMatrix * seen;
}
`;

const fragmentShader = /* glsl */ `
uniform float strength;
varying vec3 colour;
varying float lit;
varying float above;
void main() {
  if (above <= 0.0) discard;
  gl_FragColor = vec4(colour, strength * lit);
  #include <colorspace_fragment>
}
`;

/** Each corner's colour, from what the plan means for the tide's risk to its area. */
function tints({ areas }: ThamesAreas, of: Uint16Array): Float32Array<ArrayBuffer> {
  const colours = areas.map(({ tide }) => new Color(RISKS[tide].colour).toArray());
  return Float32Array.from([...of].flatMap((area) => colours[area] ?? [0, 0, 0]));
}

/** How much of its strength an area keeps while the step followed is about others. */
const FAINT = 0.3;

export interface ThamesShown {
  readonly plan: ThamesAreas;
  /** The area whose name has room before the others'. */
  readonly first: ThamesArea | null;
  /** The step of the plan followed on the estuary, if one is. */
  readonly step: Step | null;
  /** An area a tap asked about while it is (#2398): named at the pin. */
  readonly asked?: Asked | null;
}

interface Laid {
  readonly parts: readonly (Mesh | LineSegments)[];
  /** Make fainter the areas not lit; with null, none. */
  readonly light: (lit: readonly boolean[] | null) => void;
}

/** The areas' faces and edges, laid out once: there is one such file. */
function laid(plan: ThamesAreas, filled: ShaderMaterial, lined: ShaderMaterial): Laid {
  const { corners, of, lines, faces } = groundShape(
    plan.areas.flatMap(({ pieces }, area) => pieces.map((rings) => ({ of: area, rings }))),
    plan.perDegree,
  );
  const places = new BufferAttribute(corners, 3);
  const tint = new BufferAttribute(tints(plan, of), 3);
  const glow = new BufferAttribute(new Float32Array(of.length).fill(1), 1);
  const part = (index: Uint32Array<ArrayBuffer>): BufferGeometry =>
    new BufferGeometry()
      .setAttribute('position', places)
      .setAttribute('tint', tint)
      .setAttribute('glow', glow)
      .setIndex(new BufferAttribute(index, 1));
  return {
    parts: [new Mesh(part(faces), filled), new LineSegments(part(lines), lined)],
    light(lit) {
      of.forEach((area, corner) => {
        glow.setX(corner, lit === null || lit[area] === true ? 1 : FAINT);
      });
      glow.needsUpdate = true;
    },
  };
}

export const thamesLayer: LayerFactory<ThamesShown | null> = (host) => {
  const eye = new Vector3();
  const earthFold = { value: new Vector4() };
  const material = (strength: number): ShaderMaterial =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { eye: { value: eye }, earthFold, strength: { value: strength } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
  const filled = material(0.5);
  const lined = material(1);
  const group = new Group();
  group.name = 'thames-areas';
  group.userData['unrolls'] = true;
  group.visible = false;
  host.onEarth.add(group);
  const names = element('div', { class: 'empire-labels thames-names' });
  names.dataset['testid'] = 'thames-names';
  host.container.append(names);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.thamesAreas, names);
  let first: ThamesArea | null = null;
  let step: Step | null = null;
  let asked: Asked | null = null;
  let made: Laid | null = null;

  /** Laid out once, and from then on turned with the ground under the camera. */
  function lay(plan: ThamesAreas): Laid {
    const fresh = laid(plan, filled, lined);
    for (const each of fresh.parts) {
      each.frustumCulled = false;
      // Over the detailed ground, and under the lights and the names.
      each.renderOrder = 0.5;
      each.onBeforeRender = (_renderer, _scene, camera) => {
        each.worldToLocal(eye.copy(camera.position));
        const fold = bendOf(camera);
        if (fold === undefined) earthFold.value.setX(0);
        else earthFold.value.copy(fold);
      };
      group.add(each);
    }
    return fresh;
  }

  return {
    update(next) {
      const shown = next !== null;
      host.container.dataset['thamesAreas'] = shown ? 'on' : 'off';
      const now = [next?.first ?? null, next?.step ?? null, next?.asked ?? null] as const;
      if (shown === group.visible && [first, step, asked].every((was, i) => was === now[i])) return;
      group.visible = shown;
      [first, step, asked] = now;
      if (next === null) pins.show(null);
      else {
        made ??= lay(next.plan);
        const reach = reachOf(next.plan, step);
        made.light(reach.lit);
        pins.show(thamesMarks(next.plan, first, reach, asked));
      }
      host.requestRender();
    },
    dispose() {
      group.removeFromParent();
      names.remove();
      for (const { geometry } of made?.parts ?? []) geometry.dispose();
      filled.dispose();
      lined.dispose();
    },
  };
};
