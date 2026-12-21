import {
  Group,
  Mesh,
  Raycaster,
  RingGeometry,
  type ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Camera,
  type Texture,
  type Vector2,
} from 'three';
import type { InteriorView } from '../../state/slices/sheets';
import { magnification, material, setMagnification, type Magnification } from './materials';
import { ORDER, RADIUS, SHELLS, type Shell } from './model';

const HALF_GAP = (55 * Math.PI) / 180;
const HALF_PI = Math.PI / 2;
const SLICES = 160;

/** Orbit a point on the exposed face, halfway between its two arcs. The inner core stays whole. */
export function sectionCentre(id: Shell): Vector3 {
  const { top, base } = SHELLS[id];
  if (base === 0) return new Vector3();
  return new Vector3(-Math.sin(HALF_GAP), -0.8, Math.cos(HALF_GAP)).setLength(
    (top + base) / (2 * RADIUS),
  );
}

// A section between two meridians. Match the arc subdivisions of the two flat faces to
// the latitude subdivisions of the curved surface, including at the poles.
function surface(r: number) {
  const start = HALF_PI + HALF_GAP;
  const arc = 2 * (Math.PI - HALF_GAP);
  const geometry = new SphereGeometry(r, 256, SLICES, start, arc);
  // SphereGeometry stretches the entire map across a partial sphere. Keep its original
  // degrees per texel instead, with the western lip of the cut at 52° E.
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 232 / 360 + ((uv.getX(i) - 1) * arc) / (2 * Math.PI));
  }
  return geometry;
}

function shell(id: Shell, magnify: Magnification, map?: Texture) {
  const { top, base, colour } =
    map === undefined ? SHELLS[id] : { top: RADIUS, base: SHELLS.crust.top, colour: '#4791cb' };
  const r = top / RADIUS;
  const inner = base / RADIUS;
  const skin = new Mesh(
    base === 0 ? new SphereGeometry(r, 128, 96) : surface(r),
    material(id, r, inner, colour, true, magnify, map),
  );
  const group = new Group();
  group.add(skin);
  if (base !== 0) {
    const face = material(id, r, inner, colour, false, magnify);
    for (const side of [-1, 1]) {
      const geometry = new RingGeometry(inner, r, SLICES, 1, -side * HALF_PI, Math.PI);
      geometry.rotateY(side * (HALF_GAP - HALF_PI));
      group.add(new Mesh(geometry, face));
    }
  }
  return { id, group, skin };
}

export interface Sample {
  readonly id: Shell;
  readonly name: string;
  readonly depth: number;
}

/** Only the outside shell needs a curved skin. The inner core is left intact in the cut. */
export function cutaway(map: Texture): {
  readonly root: Group;
  sharpen(next: Texture): void;
  zoom(level: number): number;
  readonly heat: (enabled: boolean) => void;
  show(view: InteriorView): void;
  pick(point: Vector2, camera: Camera): Sample | undefined;
  dispose(): void;
} {
  const root = new Group();
  const magnify = magnification();
  const surface = shell('crust', magnify, map);
  const parts = [surface, ...ORDER.map((id) => shell(id, magnify))];
  const rays = new Raycaster();
  for (const part of parts) root.add(part.group);
  function show(view: InteriorView) {
    const first = view === 'whole' ? 0 : ORDER.indexOf(view) + 1;
    parts.forEach(({ group, skin, id }, i) => {
      group.visible = i >= first;
      skin.visible = i === first || id === 'inner-core';
    });
  }
  show('whole');
  return {
    root,
    heat(enabled) {
      magnify.heat.value = enabled;
    },
    zoom(level) {
      setMagnification(magnify, level);
      return magnify.detail.value;
    },
    sharpen(next) {
      surface.skin.material.uniforms['marble'] = { value: next };
      map.dispose();
      map = next;
    },
    show,
    pick(point: Vector2, camera: Camera): Sample | undefined {
      rays.setFromCamera(point, camera);
      const faces = parts.flatMap(({ group }) =>
        group.visible ? group.children.filter((f) => f.visible) : [],
      );
      const hit = rays.intersectObjects(faces, false)[0];
      if (!hit) return;
      const part = parts.find(({ group }) => group === hit.object.parent);
      if (!part) return;
      const { id, skin } = part;
      const { name, top, base } = SHELLS[id];
      const mapped = part === surface;
      const outer = mapped ? RADIUS : top;
      const inner = mapped ? top : base;
      // Use the model radius on a skin, avoiding apparent depth changes across triangles.
      const r =
        hit.object === skin ? outer : Math.max(inner, Math.min(outer, hit.point.length() * RADIUS));
      const label = hit.object === skin ? 'Surface' : 'Model ocean';
      return { id, name: mapped ? label : name, depth: RADIUS - r };
    },
    dispose() {
      const materials = new Set<ShaderMaterial>();
      root.traverse((node) => {
        if (node instanceof Mesh) {
          (node as Mesh).geometry.dispose();
          materials.add(node.material as ShaderMaterial);
        }
      });
      for (const mat of materials) mat.dispose();
      map.dispose();
    },
  };
}
