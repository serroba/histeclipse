import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
  Quaternion,
  type PerspectiveCamera,
} from 'three';
import { element } from '../../ui/dom';
import type { NeighbourPose } from '../../ui/starArrival';
import type { StarPoints } from '../../data/nearbyStars';
import type { System } from './catalogue';
import type { Sight } from './sight';
import './neighbourhood.css';

// Same equatorial frame as the close-up, with celestial north along +Y.
function position(points: StarPoints, index: number) {
  const { x, y, z } = new Vector3().fromArray(points.positions, index * 3);
  return new Vector3(x, z, -y);
}

interface Landmark {
  name: string;
  relative: Vector3;
}

/** Project a moving observer in light-years onto the same sky as the enlarged
 * system. Putting the points at a fixed depth avoids clipping faraway stars.
 * The wider chart reveals fainter stars as the camera recedes. */
function sky(points: StarPoints, target: number, names: ReadonlyMap<number, string>) {
  const origin = position(points, target);
  const landmarks: Landmark[] = [];
  const positions = new Float32Array(points.positions.length);
  for (let i = 0; i < points.count; i++) {
    if (i === target) continue;
    const relative = position(points, i).sub(origin);
    relative.toArray(positions, i * 3);
    const name = names.get(i);
    if (name !== undefined) landmarks.push({ name, relative });
  }
  landmarks.sort((a, b) => a.relative.lengthSq() - b.relative.lengthSq());
  landmarks.unshift({ name: 'Our Sun', relative: origin.negate() });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('tint', new Float32BufferAttribute(points.colours, 3));
  geometry.setAttribute('magnitude', new Float32BufferAttribute(points.absolute, 1));
  const offset = new Vector3();
  const material = new ShaderMaterial({
    uniforms: {
      offset: { value: offset },
      density: { value: Math.min(2, window.devicePixelRatio) },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
      uniform vec3 offset;
      uniform float density;
      attribute vec3 tint;
      attribute float magnitude;
      varying vec3 light;
      void main(){
        vec3 delta = position - offset;
        float distanceLy = max(0.00001, length(delta));
        float apparent = magnitude + 5.0 * log(distanceLy / 32.61564) / log(10.0);
        float visible = 9.0 + 1.2 * smoothstep(0., 25., length(offset)) + smoothstep(0., 1600., length(offset));
        float strength = clamp((visible - apparent) * 0.18, 0.0, 1.0);
        light = tint * strength * strength;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * (delta / distanceLy) * 180.0, 1.0);
        gl_PointSize = density * (1.45 + 2.4 * strength);
        if (dot(position,position)==0.0 || strength==0.0) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec3 light;
      void main(){
        vec2 r = gl_PointCoord - 0.5;
        gl_FragColor = vec4(light, 0.82 * exp(-21.0 * dot(r,r)));
        #include <colorspace_fragment>
      }`,
  });
  const field = new Points(geometry, material);
  field.frustumCulled = false;
  return { field, landmarks, offset };
}

type Field = ReturnType<typeof sky>;

function wayHome(dx: number, dy: number, gap: number) {
  const ray = element('i', { class: 'space-ray' });
  ray.style.width = String(Math.hypot(dx, dy) - gap - 12) + 'px';
  ray.style.transform =
    'rotate(' + String(Math.atan2(dy, dx)) + 'rad) translateX(' + String(gap) + 'px)';
  return ray;
}

function landmarkTag(star: Landmark, sun: boolean, x: number, y: number) {
  const ly = Number(star.relative.length().toPrecision(3)).toLocaleString('en');
  const tag = element(
    'span',
    { class: sun ? 'space-sun' : 'space-neighbour' },
    star.name,
    element('small', {}, '≈ ' + ly + ' ly'),
  );
  tag.style.left = String(x) + 'px';
  tag.style.top = String(y) + 'px';
  return tag;
}

function identify(box: HTMLElement, camera: PerspectiveCamera, field: Field, gap: number) {
  const width = box.clientWidth,
    height = box.clientHeight;
  const used: { x: number; y: number }[] = [];
  const right = width - 115;
  const top = height < 260 ? 56 : 46;
  const point = new Vector3();
  const nodes = [];
  const rotation = camera.matrixWorldInverse.clone().setPosition(0, 0, 0);
  for (const [i, star] of field.landmarks.entries()) {
    point.copy(star.relative).sub(field.offset).applyMatrix4(rotation);
    if (point.z >= 0) continue;
    point.applyMatrix4(camera.projectionMatrix);
    const x = ((point.x + 1) * width) / 2,
      y = ((1 - point.y) * height) / 2;
    if (
      x < 33 ||
      x > right ||
      y < top ||
      y > height - 40 ||
      Math.hypot(x - width / 2, y - height / 2) < gap + 30 ||
      (Math.abs(x - width / 2) < (i === 0 ? 60 : 106) && Math.abs(y - height / 2 - gap) < 43) ||
      used.some((p) => Math.abs(x - p.x) < 105 && Math.abs(y - p.y) < 59)
    )
      continue;
    const tag = landmarkTag(star, i === 0, x, y);
    if (i === 0) nodes.push(wayHome(x - width / 2, y - height / 2, gap));
    nodes.push(tag);
    used.push({ x, y });
    if (used.length === 4) break;
  }
  box.replaceChildren(...nodes);
}

export function neighbourhood(
  host: HTMLElement,
  points: StarPoints,
  names: ReadonlyMap<number, string>,
  go: (distance: number) => void,
): {
  departure(eye: PerspectiveCamera): NeighbourPose | undefined;
  build(system: System): Field['field'];
  measure(sight: Sight): void;
  update(eye: PerspectiveCamera, distance: number): boolean;
  label(eye: PerspectiveCamera, radius: number): void;
} {
  const markers = element('div', { class: 'space-markers' });
  const target = element('button', { type: 'button', class: 'space-target' });
  const key = element('div', { class: 'space-key' });
  const layer = element('div', { class: 'exo-space', hidden: '' }, markers, target, key);
  host.append(layer);
  let field: Field | undefined;
  let sight: Sight | undefined;
  target.addEventListener('click', () => {
    if (sight) go(sight.reach);
  });
  return {
    departure(eye) {
      if (!field || layer.hidden !== false) return;
      const box = host.getBoundingClientRect();
      return {
        lightYears: field.offset.length(),
        rotation: eye.quaternion
          .clone()
          .invert()
          .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -Math.PI / 2)),
        scale: box.height / (2 * Math.tan((eye.fov * Math.PI) / 360)),
        x: box.left + box.width / 2,
        y: box.top + box.height / 2,
      };
    },
    measure(next: Sight) {
      sight = next;
    },
    build(system: System) {
      field = sky(points, system.index, names);
      target.textContent = system.name;
      target.title = 'Zoom back in on ' + system.name;
      target.setAttribute('aria-label', 'Zoom back in on ' + system.name);
      key.textContent = 'Distances from ' + system.name + ' · Hipparcos J2000';
      return field.field;
    },
    update(eye: PerspectiveCamera, distance: number) {
      const ly = sight?.lightYears?.(distance) ?? 0;
      if (layer.hidden !== (ly === 0)) layer.hidden = ly === 0;
      if (!field) return false;
      field.offset.copy(eye.position).setLength(ly);
      return ly > 0;
    },
    label(eye: PerspectiveCamera, radius: number) {
      if (layer.hidden !== false || !field) return;
      const gap = Math.max(22, radius + 12);
      layer.style.setProperty('--gap', String(gap) + 'px');
      identify(markers, eye, field, gap);
    },
  };
}
