/**
 * The comets in the space view (#1329): each a pale dot where it is, its tail a line pointing
 * away from the Sun, its name written, a tap on the name picked as `comet:<key>`. A layer on the
 * globe's host (#379): `globe.addLayer(cometLayer)`.
 */

import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Points,
  PointsMaterial,
  type Scene,
  Vector3,
} from 'three';

import { createNameLabels, type LayerFactory, type Triple } from '../../globe/layerHost';

/** A comet as the globe is given it: where it is and where its tail ends, from Earth, J2000 km. */
export interface SceneComet {
  readonly key: string;
  readonly name: string;
  readonly km: Triple;
  readonly tailKm: Triple;
}

const MOST = 64;
const COLOUR = 0xd8ecff;

interface CometMarks {
  /** Draw comets at these scene places, with their tails' ends; null hides them all. */
  set(comets: readonly { at: Triple; tail: Triple }[] | null): void;
}

function createCometMarks(scene: Scene): CometMarks {
  const group = new Group();
  group.visible = false;
  scene.add(group);
  const dots = new Float32BufferAttribute(new Float32Array(MOST * 3), 3);
  const dotGeometry = new BufferGeometry();
  dotGeometry.setAttribute('position', dots);
  const tails = new Float32BufferAttribute(new Float32Array(MOST * 6), 3);
  const tailGeometry = new BufferGeometry();
  tailGeometry.setAttribute('position', tails);
  group.add(
    new Points(
      dotGeometry,
      new PointsMaterial({ size: 4, sizeAttenuation: false, color: COLOUR, depthWrite: false }),
    ),
    new LineSegments(
      tailGeometry,
      new LineBasicMaterial({ color: COLOUR, transparent: true, opacity: 0.5, depthWrite: false }),
    ),
  );
  return {
    set(comets) {
      group.visible = comets !== null;
      if (comets === null) return;
      const drawn = comets.slice(0, MOST);
      drawn.forEach(({ at, tail }, k) => {
        dots.setXYZ(k, ...at);
        tails.setXYZ(2 * k, ...at);
        tails.setXYZ(2 * k + 1, ...tail);
      });
      dotGeometry.setDrawRange(0, drawn.length);
      tailGeometry.setDrawRange(0, 2 * drawn.length);
      dots.needsUpdate = true;
      tails.needsUpdate = true;
      dotGeometry.computeBoundingSphere();
      tailGeometry.computeBoundingSphere();
    },
  };
}

/** The comets on the globe: null takes them away, as does a globe with no moment yet. */
export const cometLayer: LayerFactory<readonly SceneComet[] | null> = (host) => {
  const marks = createCometMarks(host.scene);
  const names = createNameLabels(host, {
    className: 'comet-names',
    labelClass: 'comet-name',
    testId: 'comet-names',
  });
  return {
    update(comets) {
      const toScene = host.spaceToScene();
      if (comets === null || toScene === null) {
        marks.set(null);
        names.show(null);
        delete host.container.dataset['comets'];
        host.requestRender();
        return;
      }
      const placed = comets.map((comet) => ({
        ...comet,
        at: toScene(comet.km),
        tail: toScene(comet.tailKm),
      }));
      marks.set(placed);
      names.show(
        placed.map(({ key, name, at }) => ({
          key,
          name,
          pick: `comet:${key}`,
          scene: new Vector3(...at),
        })),
      );
      host.container.dataset['comets'] = String(comets.length);
      host.requestRender();
    },
  };
};
