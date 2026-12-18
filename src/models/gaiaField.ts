import { Group, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three';
import { lazyModel, withView, type LazyModel } from './lazyModel';

export interface FieldStar {
  readonly ra: number;
  readonly dec: number;
  readonly ly: number;
}

/** Same J2000 equatorial frame as nearbyStars, with north up. One unit per light-year. */
function field(stars: readonly FieldStar[], selected: FieldStar): Group {
  const group = new Group();
  const sphere = new SphereGeometry(1, 12, 8);
  const sun = new Mesh(sphere, new MeshBasicMaterial({ color: 0xffcc84 }));
  sun.scale.setScalar(7);
  group.add(sun);
  const other = new MeshBasicMaterial({ color: 0x90a7c3 });
  const active = new MeshBasicMaterial({ color: 0x66efff });
  for (const star of stars) {
    const alpha = (star.ra * Math.PI) / 180,
      delta = (star.dec * Math.PI) / 180;
    const point = new Mesh(sphere, star === selected ? active : other);
    const radius = star.ly * Math.cos(delta);
    point.position.set(
      radius * Math.cos(alpha),
      star.ly * Math.sin(delta),
      -radius * Math.sin(alpha),
    );
    point.scale.setScalar(star === selected ? 10 : 2.5);
    group.add(point);
  }
  return group;
}

export function gaiaField(stars: readonly FieldStar[], selected: FieldStar): LazyModel {
  return lazyModel(
    'Gaia stars in 3D',
    'Drag to turn the field',
    new Vector3(0, 1, 0),
    withView(() => Promise.resolve(() => field(stars, selected))),
  );
}
