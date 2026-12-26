/**
 * The plan's areas on the ground, close over the Thames (#2060): each filled by what the plan
 * means for its risk of flooding, with a line round it and its name.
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
import { RISKS } from './thamesRisk';

/**
 * On the ground itself, as the mines' outlines are (#2078), so what is over the horizon is told by
 * the angle and not by the depth of things. As the globe opens into a map they go with it.
 */
const vertexShader = /* glsl */ `
#include <common>
${UNROLL}
attribute vec3 tint;
uniform vec3 eye;
varying vec3 colour;
varying float above;
void main() {
  colour = tint;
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
varying float above;
void main() {
  if (above <= 0.0) discard;
  gl_FragColor = vec4(colour, strength);
  #include <colorspace_fragment>
}
`;

/** Each corner's colour, from what the plan means for the tide's risk to its area. */
function tints({ areas }: ThamesAreas, of: Uint16Array): Float32Array<ArrayBuffer> {
  const colours = areas.map(({ tide }) => new Color(RISKS[tide].colour).toArray());
  return Float32Array.from([...of].flatMap((area) => colours[area] ?? [0, 0, 0]));
}

/**
 * Pixels from a name's left edge to the middle of its dot (`thamesWhere.css`): the dot stays in its
 * area, and a name there is no room for waits until the camera is nearer, not over a neighbour.
 */
const DOT = 4;

export interface ThamesShown {
  readonly plan: ThamesAreas;
  /** The area whose name has room before the others'. */
  readonly first: ThamesArea | null;
}

export const thamesLayer: LayerFactory<ThamesShown | null> = (host) => {
  const eye = new Vector3();
  const earthFold = { value: new Vector4() };
  const made = (strength: number): ShaderMaterial =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { eye: { value: eye }, earthFold, strength: { value: strength } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
  const filled = made(0.5);
  const lined = made(1);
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
  let parts: readonly (Mesh | LineSegments)[] = [];

  /** Laid out once: there is one such file. */
  function lay(plan: ThamesAreas): void {
    const { corners, of, lines, faces } = groundShape(
      plan.areas.flatMap(({ pieces }, area) => pieces.map((rings) => ({ of: area, rings }))),
      plan.perDegree,
    );
    const places = new BufferAttribute(corners, 3);
    const tint = new BufferAttribute(tints(plan, of), 3);
    const part = (index: Uint32Array<ArrayBuffer>): BufferGeometry =>
      new BufferGeometry()
        .setAttribute('position', places)
        .setAttribute('tint', tint)
        .setIndex(new BufferAttribute(index, 1));
    parts = [new Mesh(part(faces), filled), new LineSegments(part(lines), lined)];
    for (const each of parts) {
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
  }

  return {
    update(next) {
      const shown = next !== null;
      host.container.dataset['thamesAreas'] = shown ? 'on' : 'off';
      if (shown === group.visible && first === (next?.first ?? null)) return;
      group.visible = shown;
      first = next?.first ?? null;
      if (shown && parts.length === 0) lay(next.plan);
      const areas = next?.plan.areas.toSorted((a, b) => Number(b === first) - Number(a === first));
      pins.show(
        areas?.map(({ name, middle: [latitude, longitude] }) => ({
          element: element('span', { class: 'empire-label thames-name' }, name),
          point: { latitude, longitude },
          anchor: DOT,
        })) ?? null,
      );
      host.requestRender();
    },
    dispose() {
      group.removeFromParent();
      names.remove();
      for (const { geometry } of parts) geometry.dispose();
      filled.dispose();
      lined.dispose();
    },
  };
};
