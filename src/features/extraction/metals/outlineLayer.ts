/**
 * The largest mines' outlines, laid on the ground close up (#2078): a line round each mine, filled
 * the more of its land had been cleared. Each square is laid out once, when it is first shown; a
 * step of years sends one number a corner. They come in as the camera nears.
 *
 * Three.js glue; the shapes are worked out in `outlineShape.ts`.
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
} from 'three';

import type { MineSquare } from '../../../data/mineOutlines';
import type { LayerFactory } from '../../../globe/layerHost';
import { DATED, REGROWN, UNDATED } from '../places/dated';
import { closeness } from './closeUp';
import { fullness, GREEN, squareShape } from './outlineShape';

/** The squares to show, and how many of their steps of years are over. */
export interface Outlines {
  readonly squares: readonly MineSquare[];
  readonly over: number;
}

/**
 * On the ground itself, not above it, or a mine seen aslant from close by would slide off its
 * place. So it is not left to the depth of things: what is over the horizon is told by the angle.
 */
const vertexShader = /* glsl */ `
attribute float full;
uniform vec3 eye;
varying float fullest;
varying float above;
void main() {
  fullest = full;
  above = dot(position, eye) - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform vec3 dated;
uniform vec3 undated;
uniform vec3 regrown;
uniform float near;
uniform float least;
uniform float more;
varying float fullest;
varying float above;
void main() {
  if (fullest == 0.0 || above <= 0.0) discard;
  bool green = fullest > ${GREEN.toFixed(1)};
  float share = green ? fullest - ${GREEN.toFixed(1)} : abs(fullest);
  vec3 colour = green ? regrown : fullest > 0.0 ? dated : undated;
  gl_FragColor = vec4(colour, near * (least + more * share));
  #include <colorspace_fragment>
}
`;

interface Laid {
  readonly square: MineSquare;
  readonly mines: Uint16Array;
  readonly full: BufferAttribute;
  readonly parts: readonly (LineSegments | Mesh)[];
  over: number;
}

/** Give each corner its mine's fullness. */
function fill(laid: Laid, over: number): void {
  if (laid.over === over) return;
  laid.over = over;
  const each = laid.square.mines.map((mine) => fullness(mine, over));
  laid.mines.forEach((mine, corner) => laid.full.setX(corner, each[mine] ?? 0));
  laid.full.needsUpdate = true;
}

export const outlineLayer: LayerFactory<Outlines | null> = (host) => {
  const eye = new Vector3();
  const near = { value: 0 };
  const shared = {
    eye: { value: eye },
    near,
    dated: { value: new Color().setRGB(...DATED) },
    undated: { value: new Color().setRGB(...UNDATED) },
    regrown: { value: new Color().setRGB(...REGROWN) },
  };
  const made = (least: number, more: number): ShaderMaterial =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...shared, least: { value: least }, more: { value: more } },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
  const filled = made(0.1, 0.45);
  const lined = made(0.6, 0.4);
  const group = new Group();
  group.name = 'mine-outlines';
  group.visible = false;
  host.onEarth.add(group);
  const kept = new Map<string, Laid>();

  function lay(square: MineSquare): Laid {
    const { corners, of: mines, lines, faces } = squareShape(square);
    const places = new BufferAttribute(corners, 3);
    const full = new BufferAttribute(new Float32Array(mines.length), 1);
    const part = (index: Uint32Array<ArrayBuffer>): BufferGeometry =>
      new BufferGeometry()
        .setAttribute('position', places)
        .setAttribute('full', full)
        .setIndex(new BufferAttribute(index, 1));
    const parts = [new Mesh(part(faces), filled), new LineSegments(part(lines), lined)];
    for (const each of parts) {
      each.frustumCulled = false;
      // Over the detailed ground, and under the lights and the names.
      each.renderOrder = 0.5;
      each.onBeforeRender = (_renderer, _scene, camera) => {
        each.worldToLocal(eye.copy(camera.position));
        near.value = closeness(eye.length());
      };
      group.add(each);
    }
    return { square, mines, full, parts, over: -1 };
  }

  return {
    update(outlines) {
      group.visible = outlines !== null;
      host.requestRender();
      if (outlines === null) return;
      const shown = new Set(outlines.squares.map(({ square }) => square));
      for (const square of outlines.squares) {
        const laid = kept.get(square.square) ?? lay(square);
        kept.set(square.square, laid);
        fill(laid, outlines.over);
      }
      for (const [name, { parts }] of kept)
        for (const each of parts) each.visible = shown.has(name);
    },
    dispose() {
      group.removeFromParent();
      for (const { parts } of kept.values()) for (const each of parts) each.geometry.dispose();
      filled.dispose();
      lined.dispose();
    },
  };
};
