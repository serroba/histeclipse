/**
 * A snowball's ice on the globe as its clock plays (#1548): a white cap from each pole, softly
 * edged, reaching toward the equator as far as the moment says, out to the edge of the snowball
 * the reader has chosen (frozen over, a thin open band, or open tropics). An illustration. A layer
 * on the globe's host: `globe.addLayer(iceLayer)`.
 */

import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';

import type { LayerFactory } from '../../globe/layerHost';

/** The ice at a moment: how far each cap reaches from its pole, degrees; 0 draws none. */
export interface IceMoment {
  readonly reach: number;
}

const ICE = new Color(0.94, 0.97, 1);

/** The degrees from its pole a snowball's ice reaches, its edge at `edge` latitude (<0: none). */
export function capDegrees(edge: number, share: number): number {
  return (90 - Math.max(0, edge)) * Math.min(1, Math.max(0, share));
}

/** A cap `degrees` across from its pole on +Y, made once a degree and kept. */
function capGeometry(cache: Map<number, SphereGeometry>, degrees: number): SphereGeometry {
  const whole = Math.min(90, Math.max(1, Math.round(degrees)));
  const made =
    cache.get(whole) ??
    new SphereGeometry(1.004, 64, 16, 0, Math.PI * 2, 0, (whole * Math.PI) / 180);
  cache.set(whole, made);
  return made;
}

/** Opaque over a cap's middle, fading out to its rim, so it has no hard edge. */
function softEdge(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (context !== null) {
    const gradient = context.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.8, '#fff');
    gradient.addColorStop(1, '#000');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1, 64);
  }
  return new CanvasTexture(canvas);
}

export const iceLayer: LayerFactory<IceMoment | null> = (host) => {
  const cache = new Map<number, SphereGeometry>();
  const edge = softEdge();
  const material = new MeshBasicMaterial({
    color: ICE,
    alphaMap: edge,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
  });
  const north = new Mesh(capGeometry(cache, 1), material);
  const south = new Mesh(capGeometry(cache, 1), material);
  // The south's cap is the north's turned over.
  south.rotation.x = Math.PI;
  const group = new Group();
  group.visible = false;
  group.add(north, south);
  host.onEarth.add(group);

  return {
    update(moment) {
      const reach = moment?.reach ?? 0;
      host.container.dataset['snowballIce'] = moment === null ? 'off' : String(Math.round(reach));
      group.visible = reach >= 0.5;
      if (group.visible) {
        const geometry = capGeometry(cache, reach);
        north.geometry = geometry;
        south.geometry = geometry;
      }
      host.requestRender();
    },
    dispose() {
      for (const geometry of cache.values()) geometry.dispose();
      edge.dispose();
      material.dispose();
      group.removeFromParent();
    },
  };
};
