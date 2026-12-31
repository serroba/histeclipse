import {
  BufferGeometry,
  LineBasicMaterial,
  LineLoop,
  Color,
  type Material,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  InstancedBufferAttribute,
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

import { atlasPaint, spikeMaterial, type Atlas } from './spikeAtlas';
export interface Mark {
  point: GeoPoint;
  colour: string;
  // Radius units above the surface. Evidence pins have no quantitative height.
  height: number | null;
  label?: string;
  proxy?: boolean;
  status?: string;
  focus?: () => void;
}
interface Sector {
  colour: string;
  fraction: number;
}
export interface Metabolism {
  marks: Mark[];
  sectors: Sector[];
  romanMap?: boolean;
  atlas?: Atlas;
}

const up = new Vector3(0, 1, 0);
function capColour(mark: Mark, spikes: boolean) {
  if (mark.status !== undefined) return mark.colour;
  if (mark.proxy === true) return '#39ecff';
  return spikes && mark.label === undefined ? '#fff4c6' : mark.colour;
}
function columns(root: Group) {
  const material = new MeshBasicMaterial();
  const heat = spikeMaterial();
  const bars = new InstancedMesh<CylinderGeometry, Material>(
    new CylinderGeometry(0.78, 1, 1, 12),
    material,
    256,
  );
  const dashed = new InstancedBufferAttribute(new Float32Array(256), 1);
  bars.geometry.setAttribute('dashed', dashed);
  const caps = new InstancedMesh(new SphereGeometry(1, 12, 8), material, 256);
  bars.frustumCulled = caps.frustumCulled = false;
  const stamp = new Object3D();
  root.add(bars, caps);
  return {
    draw(marks: Mark[], spikes: boolean) {
      bars.material = spikes ? heat : material;
      let n = 0;
      for (const mark of marks) {
        const { point, height, colour, label, proxy = false, status } = mark;
        dashed.setX(n, proxy ? 1 : 0);
        const normal = new Vector3(...geoToVector(point));
        const radius = label === undefined ? 0.007 : 0.011;
        const h = height ?? 0;
        stamp.quaternion.setFromUnitVectors(up, normal);
        stamp.position.copy(normal).multiplyScalar(1.002 + h / 2);
        stamp.scale.set(radius, h, radius);
        stamp.updateMatrix();
        bars.setMatrixAt(n, stamp.matrix);
        bars.setColorAt(n, new Color(colour).multiplyScalar(0.75));
        stamp.position.copy(normal).multiplyScalar(1.003 + (spikes ? 0 : h));
        stamp.scale.setScalar(status !== undefined ? 0.015 : proxy ? 0.019 : radius * 1.25);
        stamp.updateMatrix();
        caps.setMatrixAt(n, stamp.matrix);
        caps.setColorAt(n++, new Color(capColour(mark, spikes)));
      }
      dashed.needsUpdate = true;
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
      heat.dispose();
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

// Trace the study map along parallels and meridians, independent of the state polygons.
function studyMap() {
  const vertices: Vector3[] = [];
  function add(latitude: number, longitude: number) {
    vertices.push(new Vector3(...geoToVector({ latitude, longitude }, 1.006)));
  }
  for (let x = -10; x < 50; x++) add(20, x);
  for (let y = 20; y < 60; y++) add(y, 50);
  for (let x = 50; x > -10; x--) add(60, x);
  for (let y = 60; y > 20; y--) add(y, -10);
  return new LineLoop(
    new BufferGeometry().setFromPoints(vertices),
    new LineBasicMaterial({ color: '#efc3ff' }),
  );
}
export const societyLayer: LayerFactory<Metabolism | null> = (host) => {
  const group = new Group();
  group.visible = false;
  host.onEarth.add(group);
  const outline = studyMap();
  const paint = atlasPaint(host);
  const bars = columns(group),
    ring = orbit(group);
  const layer = document.createElement('div');
  layer.className = 'empire-labels metabolism-pins';
  host.container.append(layer);
  const pins = host.surfaceLabels(SURFACE_PRIORITY.majorStates - 1, layer);
  return {
    update(frame) {
      group.visible = frame !== null;
      if (frame?.romanMap === true) group.add(outline);
      else outline.removeFromParent();
      paint(frame?.atlas);
      bars.draw(frame?.marks ?? [], frame?.atlas !== undefined);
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
      paint();
      outline.geometry.dispose();
      outline.material.dispose();
      bars.dispose();
      ring.clear();
      group.removeFromParent();
      layer.remove();
    },
  };
};
