/**
 * A telescope on the ground as its model, standing at its site on the globe (#864): when the
 * camera goes to it, the site is held for the camera to orbit, upright on Earth's surface with
 * east, up and south as the model's axes, turning with Earth; its model, and those of any
 * telescope within a few kilometres (Keck's and Subaru's on Mauna Kea), drawn over the globe in
 * metres (`globe/metreView.ts`), their own ground left out for the globe's.
 */

import { Box3, Group, Matrix4, Quaternion, Vector3, type Object3D } from 'three';

import type { GeoPoint } from '../../core/geo';
import { geoToVector } from '../../globe/geo';
import type { GlobeLayer } from '../../globe/layerHost';
import { needing } from '../../globe/layerCapabilities';
import { METRES_PER_SCENE, metrePass } from '../../globe/metreView';
import { GROUND } from '../../models/kit';
import { releaseModel } from '../../models/releaseModel';
import { telescopeModel } from '../../models/telescopeModels';

export interface GroundSite extends GeoPoint {
  /** Its id in the telescopes record. */
  readonly id: string;
}

/** The telescope the camera is at, and those near enough to stand beside it (itself among them). */
export interface HeldSite {
  readonly held: GroundSite;
  readonly near: readonly GroundSite[];
}

/** Telescopes within this of the one the camera is at stand beside it (metres). */
const NEAR_METRES = 3000;
const EARTH_METRES = METRES_PER_SCENE;

/** Metres east and north from `from` to `to`, on the ground: near enough flat at a few km. */
export function offsetMetres(from: GeoPoint, to: GeoPoint): [number, number] {
  const radians = Math.PI / 180;
  const east =
    (to.longitude - from.longitude) * radians * Math.cos(from.latitude * radians) * EARTH_METRES;
  const north = (to.latitude - from.latitude) * radians * EARTH_METRES;
  return [east, north];
}

/** The site's own axes in Earth's: east (+x), up (+y), south (+z), as a model stands (`kit.ts`). */
export function siteTurn(site: GeoPoint): Quaternion {
  const up = new Vector3(...geoToVector(site)).normalize();
  const east = new Vector3(0, 1, 0).cross(up).normalize();
  // Up × east is north; the model's +z is south.
  const south = up.clone().cross(east).negate();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(east, up, south));
}

/** The telescopes standing near `held`, from those at `sites`. */
export function nearSites(held: GroundSite, sites: readonly GroundSite[]): GroundSite[] {
  return sites.filter((site) => Math.hypot(...offsetMetres(held, site)) <= NEAR_METRES);
}

/** A model as the camera is held on it, in metres. */
interface Standing {
  /** Half its longest side. */
  readonly half: number;
  /** How high its middle is above the ground. */
  readonly middle: number;
}

/** `model` measured, its ground left out; its ground hidden too. */
export function standing(model: Object3D): Standing {
  model.updateMatrixWorld(true);
  const bounds = new Box3();
  model.traverse((part) => {
    if (part.name === GROUND) part.visible = false;
    else if (part.type === 'Mesh' || part.type === 'InstancedMesh') bounds.expandByObject(part);
  });
  const size = bounds.getSize(new Vector3());
  return {
    half: Math.max(size.x, size.y, size.z) / 2,
    middle: Math.max(0, bounds.getCenter(new Vector3()).y),
  };
}

/** Until its model has come, the camera is held as on a large dish. */
const FIRST: Standing = { half: 50, middle: 0 };

/** The models standing at a site, in `group`: each built once, let go when no longer near. */
function siteModels(group: Group, done: (id: string, size: Standing) => void) {
  const built = new Map<string, Object3D>();
  return {
    has: (id: string) => built.has(id),
    build(one: GroundSite, here: GroundSite, wanted: () => boolean): void {
      const model = telescopeModel(one.id);
      if (model === undefined || built.has(one.id)) return;
      model.load().then(
        ({ build: make }) => {
          if (!wanted() || built.has(one.id)) return;
          const object = make();
          const size = standing(object);
          const [east, north] = offsetMetres(here, one);
          object.position.set(east, 0, -north);
          built.set(one.id, object);
          group.add(object);
          done(one.id, size);
        },
        () => {
          done(one.id, FIRST);
        },
      );
    },
    keep(ids: ReadonlySet<string>): void {
      for (const [id, object] of built) {
        if (ids.has(id)) continue;
        group.remove(object);
        releaseModel(object);
        built.delete(id);
      }
    },
  };
}

export const groundModel = needing(['holdCraft'], (host): GlobeLayer<HeldSite | null> => {
  // Where the site is on Earth, turning with it: its place and turn read from it each frame.
  const anchor = new Group();
  host.onEarth.add(anchor);
  let site: HeldSite | null = null;
  let size = FIRST;

  const pass = metrePass(host, {
    name: 'ground-model',
    dataset: 'groundModel',
    fill: 0.8,
    drawn: () => (site !== null && models.has(site.held.id) ? site.held.id : null),
    follow() {
      const before = pass.at.clone();
      place();
      // Earth turns as the time plays: the site, and the camera on it, turn with it.
      if (before.distanceToSquared(pass.at) > 1e-18) hold();
    },
  });

  function place(): void {
    anchor.updateWorldMatrix(true, false);
    pass.place(anchor.getWorldPosition(new Vector3()), anchor.getWorldQuaternion(new Quaternion()));
  }

  function hold(): void {
    if (site === null) return;
    const { half: radius, middle: above } = size;
    pass.hold({ id: site.held.id, about: 'earth', radius, above, upright: true });
  }

  const models = siteModels(pass.group, (id, measured) => {
    if (id === site?.held.id) {
      size = measured;
      hold();
    }
    host.requestRender();
  });

  return {
    update(next) {
      models.keep(new Set(next?.near.map(({ id }) => id) ?? []));
      if (next === null) {
        site = null;
        pass.release();
        host.requestRender();
        return;
      }
      if (site?.held.id !== next.held.id) size = FIRST;
      site = next;
      anchor.position.set(...geoToVector(next.held));
      anchor.quaternion.copy(siteTurn(next.held));
      place();
      hold();
      for (const one of next.near) {
        models.build(one, next.held, () => site?.near.some(({ id }) => id === one.id) === true);
      }
      host.requestRender();
    },
  };
});
