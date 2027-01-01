/**
 * The heliosphere's edges in the space view (#1329): the termination shock and the heliopause as
 * faint round shells about the Sun on the upwind side, where the Voyagers met them, fading out
 * downwind, where their shape is not known; and the four crossings marked and named, a tap on a
 * name picked as `heliosphere:<index>`. A layer on the globe's host (#379).
 */

import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  BufferGeometry,
  Float32BufferAttribute,
  Quaternion,
  type Scene,
  SphereGeometry,
  Vector3,
} from 'three';

import { createNameLabels, type LayerFactory, type Triple } from '../../globe/layerHost';

/** What the layer is given: from Earth, J2000 km. */
export interface SceneEdges {
  readonly sunKm: Triple;
  /** Where the interstellar wind comes from, a unit vector, ICRF. */
  readonly upwind: Triple;
  /** Each edge's drawn radius, km, and colour. */
  readonly shells: readonly { readonly km: number; readonly colour: number }[];
  readonly crossings: readonly { readonly name: string; readonly km: Triple }[];
  /** The crossing told of, by its place in the list: where names would meet, its is kept. */
  readonly told: string | null;
  /** How strongly they show, 1 if left out: they fade in and out with the zoom (#2245). */
  readonly opacity?: number;
}

/** How faint a shell is, in full. */
const FAINT = 0.08;

/** How far round from upwind a shell is drawn, radians: past the Voyagers, short of downwind. */
const SPREAD = (110 * Math.PI) / 180;

function createShells(scene: Scene): {
  set(edges: SceneEdges | null, toScene: ((km: Triple) => Triple) | null): void;
} {
  const group = new Group();
  group.visible = false;
  scene.add(group);
  const meshes = [0xf2b36b, 0xb79cf0].map((colour) => {
    const mesh = new Mesh(
      new SphereGeometry(1, 36, 10, 0, Math.PI * 2, 0, SPREAD),
      new MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: FAINT,
        side: DoubleSide,
        depthWrite: false,
        wireframe: true,
      }),
    );
    group.add(mesh);
    return mesh;
  });
  const dots = new Float32BufferAttribute(new Float32Array(4 * 3), 3);
  const dotGeometry = new BufferGeometry();
  dotGeometry.setAttribute('position', dots);
  const points = new Points(
    dotGeometry,
    new PointsMaterial({
      size: 5,
      sizeAttenuation: false,
      color: 0xf6f0ff,
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(points);
  const up = new Vector3(0, 1, 0);
  return {
    set(edges, toScene) {
      const shown = edges !== null && toScene !== null;
      group.visible = shown;
      points.visible = shown;
      if (!shown) return;
      const { opacity = 1 } = edges;
      points.material.opacity = opacity;
      const centre = new Vector3(...toScene(edges.sunKm));
      group.position.copy(centre);
      edges.shells.forEach(({ km, colour }, k) => {
        const mesh = meshes[k];
        if (mesh === undefined) return;
        const tip = new Vector3(
          ...toScene([
            edges.sunKm[0] + edges.upwind[0] * km,
            edges.sunKm[1] + edges.upwind[1] * km,
            edges.sunKm[2] + edges.upwind[2] * km,
          ]),
        ).sub(centre);
        mesh.scale.setScalar(tip.length());
        mesh.quaternion.copy(new Quaternion().setFromUnitVectors(up, tip.normalize()));
        mesh.material.color.setHex(colour);
        mesh.material.opacity = FAINT * opacity;
      });
      edges.crossings.slice(0, 4).forEach(({ km }, k) => {
        dots.setXYZ(k, ...toScene(km));
      });
      dotGeometry.setDrawRange(0, Math.min(4, edges.crossings.length));
      dots.needsUpdate = true;
      dotGeometry.computeBoundingSphere();
    },
  };
}

/** The edges on the globe: null takes them away, as does a globe with no moment yet. */
export const edgesLayer: LayerFactory<SceneEdges | null> = (host) => {
  const shells = createShells(host.scene);
  const names = createNameLabels(host, {
    className: 'heliosphere-names',
    labelClass: 'heliosphere-name',
    testId: 'heliosphere-names',
  });
  return {
    update(edges) {
      const toScene = host.spaceToScene();
      shells.set(edges, toScene);
      if (edges === null || toScene === null) {
        names.show(null);
        delete host.container.dataset['heliosphere'];
        host.requestRender();
        return;
      }
      const named = edges.crossings.map(({ name, km }, k) => ({
        opacity: edges.opacity ?? 1,
        key: String(k),
        name,
        pick: `heliosphere:${String(k)}`,
        scene: new Vector3(...toScene(km)),
      }));
      names.show(named.sort((a, b) => Number(b.key === edges.told) - Number(a.key === edges.told)));
      host.container.dataset['heliosphere'] = String(edges.crossings.length);
      host.requestRender();
    },
  };
};
