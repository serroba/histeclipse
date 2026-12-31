import {
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import type { GeoPoint } from '../../core/geo';
import { geoToVector } from '../../globe/geo';
import { SURFACE_PRIORITY, type LayerFactory } from '../../globe/layerHost';

export interface Mark {
  point: GeoPoint;
  colour: string;
  // Radius units above the surface. Evidence pins have no quantitative height.
  height: number | null;
  label?: string;
  focus?: () => void;
}
interface Sector {
  colour: string;
  fraction: number;
}
export interface Metabolism {
  marks: Mark[];
  sectors: Sector[];
}

const up = new Vector3(0, 1, 0);
function columns(root: Group) {
  const material = new MeshBasicMaterial();
  const bars = new InstancedMesh(new CylinderGeometry(0.78, 1, 1, 12), material, 256);
  const caps = new InstancedMesh(new SphereGeometry(1, 12, 8), material, 256);
  bars.frustumCulled = caps.frustumCulled = false;
  const stamp = new Object3D();
  root.add(bars, caps);
  return {
    draw(marks: Mark[]) {
      let n = 0;
      for (const { point, height, colour, label } of marks) {
        const normal = new Vector3(...geoToVector(point));
        const radius = label === undefined ? 0.007 : 0.011;
        const h = height ?? 0;
        stamp.quaternion.setFromUnitVectors(up, normal);
        stamp.position.copy(normal).multiplyScalar(1.002 + h / 2);
        stamp.scale.set(radius, h, radius);
        stamp.updateMatrix();
        bars.setMatrixAt(n, stamp.matrix);
        bars.setColorAt(n, new Color(colour).multiplyScalar(0.75));
        stamp.position.copy(normal).multiplyScalar(1.003 + h);
        stamp.scale.setScalar(radius * 1.25);
        stamp.updateMatrix();
        caps.setMatrixAt(n, stamp.matrix);
        caps.setColorAt(n++, new Color(colour));
      }
      for (const mesh of [bars, caps]) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of [bars, caps]) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
    },
  };
}

// Global shares orbit the Earth. Their arcs do not assign supply to a location.
function orbit(root: Group) {
  const arcs: Mesh<RingGeometry, MeshBasicMaterial>[] = [];
  function clear() {
    for (const arc of arcs) {
      arc.removeFromParent();
      arc.geometry.dispose();
      arc.material.dispose();
    }
    arcs.length = 0;
  }
  return {
    clear,
    draw(sectors: Sector[]) {
      clear();
      let start = 0;
      for (const { colour, fraction } of sectors) {
        const angle = 2 * Math.PI * fraction;
        if (angle <= 0) continue;
        const arc = new Mesh(
          new RingGeometry(1.09, 1.18, Math.ceil(128 * fraction), 1, start, angle),
          new MeshBasicMaterial({ color: colour, side: DoubleSide }),
        );
        arc.rotation.x = -Math.PI / 2;
        root.add(arc);
        arcs.push(arc);
        start += angle;
      }
    },
  };
}

export const societyLayer: LayerFactory<Metabolism | null> = (host) => {
  const group = new Group();
  group.visible = false;
  host.onEarth.add(group);
  const bars = columns(group),
    ring = orbit(group);
  const layer = document.createElement('div');
  layer.className = 'empire-labels metabolism-pins';
  host.container.append(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.majorStates - 1, layer);
  return {
    update(frame) {
      group.visible = frame !== null;
      bars.draw(frame?.marks ?? []);
      ring.draw(frame?.sectors ?? []);
      pins.show(
        frame?.marks.flatMap(({ point, colour, label, focus }) => {
          if (label === undefined) return [];
          const element = document.createElement('button');
          element.type = 'button';
          element.className = 'empire-label metabolism-pin';
          element.style.color = colour;
          const reading = document.createElement('span');
          reading.textContent = label;
          element.onclick = focus ?? null;
          const leader = document.createElement('span');
          leader.className = 'metabolism-leader';
          element.append(leader, reading);
          return [{ element, point, leader }];
        }) ?? null,
      );
      host.requestRender();
    },
    dispose() {
      bars.dispose();
      ring.clear();
      group.removeFromParent();
      layer.remove();
    },
  };
};
