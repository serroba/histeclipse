/** An equirectangular world. The longitude at the centre can cross the date line. */
import type { GeoPoint } from '../core/geo';

export interface RecordPin {
  readonly id: string;
  readonly name: string;
  readonly detail: string;
  readonly point: GeoPoint;
  readonly inspect: () => void;

  readonly lineage?: boolean;
}

export interface Viewport {
  readonly width: number;
  readonly height: number;
  readonly zoom: number;
  readonly longitude: number;
  readonly latitude: number;
}

export const whole = { zoom: 1, longitude: 0, latitude: 0 };

export function wrap(degrees: number): number {
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

export function frame(v: Viewport): {
  width: number;
  height: number;
  unit: number;
  left: number;
  top: number;
} {
  const width = Math.min(v.width, 2 * v.height) * v.zoom;
  const unit = width / 360;
  const height = width / 2;
  return {
    width,
    height,
    unit,
    left: v.width / 2 - width / 2 - v.longitude * unit,
    top: v.height / 2 - height / 2 + v.latitude * unit,
  };
}

export function move(v: Viewport, dx: number, dy: number, zoom = v.zoom): Viewport {
  const next = { ...v, zoom: Math.min(16, Math.max(1, zoom)) };
  const { unit } = frame(next);
  // At regional scales allow the pole to reach the centre, even on a tall phone.
  const limit = next.zoom === 1 ? 0 : 90;
  return {
    ...next,
    longitude: wrap(v.longitude - dx / unit),
    latitude: Math.max(-limit, Math.min(limit, v.latitude + dy / unit)),
  };
}

export interface Cluster {
  x: number;
  y: number;
  records: RecordPin[];
}

/** Make the selected site the centre of its cluster, even when several share a coordinate. */
export function clusters(
  records: readonly RecordPin[],
  v: Viewport,
  selected: string | null,
): Cluster[] {
  const { unit } = frame(v);
  const groups: Cluster[] = [];
  const first = records.find((pin) => pin.id === selected);
  const ordered = first ? [first, ...records.filter((pin) => pin !== first)] : records;
  for (const pin of ordered) {
    const y = v.height / 2 - (pin.point.latitude - v.latitude) * unit;
    if (y < 0 || y > v.height) continue;
    const x = v.width / 2 + wrap(pin.point.longitude - v.longitude) * unit;

    if (x < 0 || x >= v.width) continue;
    const near = groups.find((g) => Math.hypot(g.x - x, g.y - y) < 40);
    if (near) near.records.push(pin);
    else groups.push({ x, y, records: [pin] });
  }
  return groups;
}

export function mapStep(ma: number): number | null {
  return ma > 540 || ma < 0 ? null : Math.round(ma / 5) * 5;
}
