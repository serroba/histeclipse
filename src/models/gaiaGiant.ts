import { Color, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three';
import { lazyModel, withView } from './lazyModel';

/** Illustrative visible clouds. Sampling on the unit sphere keeps the longitude seam closed. */
export function giant(hip: number, warm: boolean): Mesh {
  const geometry = new SphereGeometry(1, 256, 160);
  const position = geometry.attributes['position'];
  if (!position) throw new Error('Missing sphere positions');
  const colour = position.clone();
  const belt = new Color(warm ? 0x997862 : 0x9c9989);
  const cloud = new Color(warm ? 0xffe3ba : 0xf2eee1);
  const tint = new Color();
  const seed = hip % 31;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const curl =
      Math.sin(8 * x + seed + 4 * Math.sin(z * 3 + y * 8)) + 0.4 * Math.sin(26 * z + 6 * x + seed);
    const latitude = Math.asin(Math.max(-1, Math.min(1, y))) + 0.018 * curl * (1 - y * y);
    const bands =
      0.5 +
      0.24 * Math.cos(latitude * (26 + (seed % 9))) +
      0.14 * Math.sin(latitude * 52 + seed) +
      0.08 * Math.sin(125 * latitude + curl);
    tint.copy(belt).lerp(cloud, bands);
    colour.setXYZ(i, tint.r, tint.g, tint.b);
  }
  geometry.setAttribute('color', colour);
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}

export function atmosphere(hip: number, temperature: number): ReturnType<typeof lazyModel> {
  return lazyModel(
    'Illustrative atmosphere',
    'Modelled clouds',
    new Vector3(-1, 0.4, 0.5),
    withView(() => Promise.resolve(() => giant(hip, temperature > 300))),
  );
}
