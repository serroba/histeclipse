/**
 * How far another galaxy's wind would reach across ours, drawn in the
 * Galaxy itself: a circle round its centre at the measured reach, a band as wide as that is
 * unsure, and a dashed line from the centre to the Sun to measure it against. Only the reach is
 * measured. Keck did not resolve the wind's shape.
 */

import { DoubleSide, Mesh, MeshBasicMaterial, RingGeometry, type Group } from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

import { R0_KPC } from '../../astro/milkyWay';
import { WINDS, type WindId } from '../../data/galaxyWinds';

const WIND = 0x8deaff;
const SUN = 0xffce74;
const SEGMENTS = 128;

/** A circle of this radius in the Galaxy's plane, as a line's points. */
function circle(radius: number): number[] {
  return Array.from({ length: SEGMENTS + 1 }, (_, i) => {
    const angle = (2 * Math.PI * i) / SEGMENTS;
    return [radius * Math.sin(angle), radius * Math.cos(angle), 0];
  }).flat();
}

const over = { transparent: true, depthTest: false, depthWrite: false } as const;

/** Draws one wind's reach in `group`, the Galaxy in kiloparsecs, or none. */
export function windMap(group: Group): (wind: WindId | null) => void {
  const band = new Mesh(
    new RingGeometry(),
    new MeshBasicMaterial({ ...over, color: WIND, opacity: 0.3, side: DoubleSide }),
  );
  const edge = new Line2(
    new LineGeometry(),
    new LineMaterial({ ...over, color: WIND, linewidth: 2.5 }),
  );
  const ruler = new Line2(
    new LineGeometry().setPositions([0, 0, 0, 0, R0_KPC, 0]),
    new LineMaterial({
      ...over,
      color: SUN,
      linewidth: 1.5,
      opacity: 0.8,
      dashed: true,
      dashSize: 0.22,
      gapSize: 0.18,
    }),
  );
  ruler.computeLineDistances();
  const parts = [ruler, band, edge];
  parts.forEach((part, index) => {
    part.name = `wind-${['ruler', 'band', 'edge'][index] ?? ''}`;
    part.renderOrder = 2 + index;
    part.frustumCulled = false;
    part.layers.mask = group.layers.mask;
    part.visible = false;
    group.add(part);
  });
  let drawn: WindId | null = null;
  return (wind) => {
    if (wind === drawn) return;
    drawn = wind;
    for (const part of parts) part.visible = wind !== null;
    if (wind === null) return;
    const { reachKpc, reachErrorKpc } = WINDS[wind];
    band.geometry.dispose();
    band.geometry = new RingGeometry(
      Math.max(0, reachKpc - reachErrorKpc),
      reachKpc + reachErrorKpc,
      SEGMENTS,
    );
    edge.geometry.dispose();
    edge.geometry = new LineGeometry().setPositions(circle(reachKpc));
  };
}
