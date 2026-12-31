import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { Nebula } from './catalogue';
import type { Particles } from './projection';
import { closeUp, glow, movingGas } from './evolutionShader';
import { lifetime } from './lifetime';
import type { Life } from './lives';

export interface Animation {
  scene: Scene;
  seek: (chapter: number, path?: Life) => void;
  dispose: () => void;
}

/** Sample once, then scrubbing only changes a uniform. */
function samples(count: number) {
  let seed = 1987;
  const data = Float32Array.from({ length: 3 * count }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
  return new BufferGeometry().setAttribute('position', new BufferAttribute(data, 3));
}

export function animation(id: Nebula['id'], model: Particles, source: number[]): Animation {
  const scene = new Scene();
  // Borrow the field's sky and point buffers. Leave its photograph, markers,
  // catalogue stars and volume untouched for the return to the observation.
  scene.add(model.atmosphere.clone(false));
  const field = new Group();
  scene.add(field);
  let star: ReturnType<typeof lifetime> | undefined;
  const t = { value: 0 };
  const uniforms = { t, pixels: model.pixels, source: { value: new Vector3(...source) } };
  const materials: ShaderMaterial[] = [];
  function layer(geometry: BufferGeometry, vertexShader: string) {
    const material = new ShaderMaterial({
      defines: { [id.toUpperCase()]: 1 },
      uniforms,
      vertexShader,
      fragmentShader: glow,
      transparent: true,
      premultipliedAlpha: true,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    materials.push(material);
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    field.add(points);
  }
  let extra: BufferGeometry | undefined;
  if (id !== 'pillars') layer(model.gas.geometry, movingGas(id));
  if (id !== 'hh47') {
    extra = samples({ pillars: 48000, sn1987a: 28000, carina: 12000, lagoon: 1 }[id]);
    layer(extra, closeUp(id));
  }
  return {
    scene,
    seek(chapter, path) {
      field.visible = path === undefined;
      if (path) {
        if (!star) {
          star = lifetime(samples(48000), model.pixels);
          scene.add(star.group);
        }
        star.group.visible = true;
        star.seek(path, chapter);
      } else {
        if (star) star.group.visible = false;
        t.value = chapter;
      }
    },
    dispose() {
      star?.dispose();
      extra?.dispose();
      for (const material of materials) material.dispose();
    },
  };
}
