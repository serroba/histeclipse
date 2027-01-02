/**
 * What a layer on the globe may ask for by name (#938), as a feature does (#909): it is lent
 * those and no others, so what each layer touches is written down with it. Something one or two
 * layers need of the globe is a capability here, not a field of `LayerCore`.
 */

import type { CubeCamera, Matrix4, Scene, Vector3, WebGLRenderer } from 'three';
import type { CraftFrame, PointFocus } from './focus';
import type { GlobeLayer, LayerFactory, LayerHost } from './layerHost';
import type { SunImageTextures } from './surfaces';

export interface LayerCapabilities {
  /** Reveal the fossil tree above the same Earth, from the ordinary view (0) to the horizon (1). */
  setHorizon(depth: number): void;
  /**
   * Something opaque of `owner`'s covers the globe (the tree's map, the metals' cubes #2075).
   * Continue stepping its camera without redrawing it, until every owner has uncovered it.
   */
  coverEarth(covered: boolean, owner: 'tree' | 'cubes'): void;
  /** Hold a craft where it is now for the camera to orbit (#796), or none. */
  holdCraft(craft: CraftFrame | null): void;
  /** Hold a point where it is now, in the scene, for the camera to orbit: a constellation's
   * middle, or the black hole at the Galaxy's centre; null for none. `least`: the nearest the
   * camera comes to it, in Earth radii, where that is its own. */
  holdPoint(focus: PointFocus, at: Vector3 | null, least?: number): void;
  /** The scene point the camera is approaching, or null after it lands. */
  approaching(): Vector3 | null;
  /** Say where the Galaxy is drawn, its model's matrix in the scene, or null for nowhere: far
   * out, the camera's way up and the middle of its view are the Galaxy's (`galaxyFrame.ts`). */
  frameGalaxy(matrix: Matrix4 | null): void;
  /** Draw the scene all round `camera`, from where it is, into its cube map now: the sky as seen
   * from a point, for light bent there (the black hole's, `milkyWay/lensing.ts`). */
  captureAround(camera: CubeCamera): void;
  /** Show these images on the Sun, and the corona from its newest frame; null shows it plain. */
  showSunImage(image: SunImageTextures | null): void;
  /** Draw Earth at `share` of its radius, its air with it: 1 as it is (#1219, Earth growing). */
  earthSize(share: number): void;
  /**
   * Hang a curtain down the globe `at` px from the view's left edge (#2405): right of it Earth's
   * painted map shows what its parts paint on the other side (`PaintSlot.show`). Null takes it away.
   */
  curtainAt(at: number | null): void;
}

export type LayerCapability = keyof LayerCapabilities;

/** Every capability, so one not asked for can be held back. */
const CAPABILITIES: Readonly<Record<LayerCapability, true>> = {
  holdCraft: true,
  holdPoint: true,
  approaching: true,
  frameGalaxy: true,
  captureAround: true,
  showSunImage: true,
  earthSize: true,
  setHorizon: true,
  coverEarth: true,
  curtainAt: true,
};

/** `captureAround`, as the globe does it: `scene` drawn by `renderer` round the camera. */
export function capturing(renderer: WebGLRenderer, scene: Scene): (camera: CubeCamera) => void {
  return (camera) => {
    camera.update(renderer, scene);
  };
}

/**
 * What a layer asking for `needs` is given of `host`: all of it but the capabilities it did not
 * name.
 */
export function lend<Core extends object, Needs extends LayerCapability>(
  host: Core & LayerCapabilities,
  needs: readonly Needs[],
): Core & Pick<LayerCapabilities, Needs> {
  const asked = new Set<string>(needs);
  return Object.fromEntries(
    Object.entries(host).filter(([key]) => !(key in CAPABILITIES) || asked.has(key)),
  ) as Core & Pick<LayerCapabilities, Needs>;
}

/** A layer that asks for capabilities by name: it is made with those, and no others. */
export function needing<Input, Needs extends LayerCapability>(
  needs: readonly Needs[],
  make: (host: LayerHost<Needs>) => GlobeLayer<Input>,
): LayerFactory<Input, Needs> {
  return Object.assign(make, { needs });
}

/** The capabilities `factory` asked for, if any. */
export function needsOf(factory: object): readonly LayerCapability[] {
  return 'needs' in factory ? (factory.needs as readonly LayerCapability[]) : [];
}
