/**
 * Earth itself (#603): the globe with its shader, built once from the uniforms every part shares
 * and the features' own parts (#379), and the atmosphere's glow around it. Until the map arrives
 * it wears the open ocean's plain colour.
 */

import {
  AdditiveBlending,
  BackSide,
  DataTexture,
  Mesh,
  type Object3D,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  type Vector3,
  Vector4,
} from 'three';
import { ATMOSPHERE_FRAGMENT, ATMOSPHERE_VERTEX } from './bodyShaders';
import {
  type AssembledParts,
  assembleEarthParts,
  partsShader,
  checkSamplers,
  type EarthPart,
  type PartUniforms,
} from './earthParts';
import { EARTH_VERTEX, earthFragment } from './earthShader';
import { surfaceUniforms } from './earthSurfaces';
import { SUN_RADIUS_EARTH_RADII } from './spaceFrame';
import { temperatureUniforms } from './temperatureShader';

/** Stand-ins until the maps arrive: the Blue Marble's open ocean and the Moon's mean grey. */
const OCEAN_RGB = [11, 28, 66] as const;
export const MOON_RGB = [128, 126, 122] as const;

/** A one-pixel texture of one colour (sRGB bytes). */
export function plainTexture([red, green, blue]: readonly [number, number, number]): DataTexture {
  const texture = new DataTexture(new Uint8Array([red, green, blue, 255]), 1, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** What lights Earth, shared with the Moon's shader and set with the bodies each moment. */
export interface EarthLight {
  readonly sunDirection: Vector3;
  /** 1 in deep time: the globe lit evenly, with no day and night. */
  readonly evenLight: { value: number };
  readonly moonPosition: Vector3;
  readonly sunPosition: Vector3;
}

export interface EarthMeshes {
  readonly earth: Mesh<SphereGeometry, ShaderMaterial>;
  readonly atmosphere: Mesh;
  /** The plain map Earth wears until its own arrives. */
  readonly plainMap: DataTexture;
  /** The features' parts, with each one's uniforms: built in at once, or when first asked for. */
  readonly parts: AssembledParts;
  /**
   * `part`'s uniforms, the part built into Earth's shader first if it is not yet: compiled again
   * for the next frame (#1426). A part not given to the globe is refused.
   */
  readonly partUniforms: <Uniforms extends PartUniforms>(part: EarthPart<Uniforms>) => Uniforms;
  /**
   * Build deep time's ground into Earth's shader, once (#1426): until it is first shown, the
   * shader leaves it out. It stays in afterwards, so going back and forth compiles nothing.
   */
  readonly buildDeepTime: () => void;
}

/** The features' parts: built into Earth's shader from the start, or when first asked for. */
export interface EarthPartsGiven {
  readonly now: readonly EarthPart[];
  readonly later?: readonly EarthPart[];
  /** Deep time's ground built in from the start, for a page that opens in it (#1426). */
  readonly deepTime?: boolean;
}

/**
 * Make Earth and its atmosphere; `overlay` is the map painted over its surface. The parts given
 * `now` are built into its shader at once, the `later` ones only when their uniforms are first
 * asked for, so a shader that starts without them compiles and draws faster (#1426).
 */
export function createEarthMeshes(
  light: EarthLight,
  overlay: Texture,
  { now, later = [], deepTime = false }: EarthPartsGiven,
): EarthMeshes {
  const plainMap = plainTexture(OCEAN_RGB);
  const earthFold = { value: new Vector4(0, 0, 0, 0) };
  const { sunDirection, evenLight, moonPosition, sunPosition } = light;
  const uniforms = {
    earthFold,
    dayMap: { value: plainMap },
    dayRect: { value: new Vector4(0, 0, 1, 1) },
    dayAlpha: { value: 1 },
    ...surfaceUniforms(),
    ...temperatureUniforms(),
    evenLight,
    overlayMap: { value: overlay },
    overlayInset: { value: 0 },
    empiresActive: { value: 0 },
    ownLight: { value: 0 },
    iceOutlinesActive: { value: 0 },
    sunDirection: { value: sunDirection },
    moonPosition: { value: moonPosition },
    moonRadius: { value: 0 },
    sunPosition: { value: sunPosition },
    sunRadius: { value: SUN_RADIUS_EARTH_RADII },
  };
  // The features' parts of the shader (#379), checked and given their uniforms all at once, and
  // the samplers counted with every part in, so building one in later never passes the limit.
  const parts = assembleEarthParts([...now, ...later], new Set(Object.keys(uniforms)));
  checkSamplers(earthFragment(parts));
  const built = new Set(now);
  const earth = new Mesh(
    new SphereGeometry(1, 128, 64),
    new ShaderMaterial({
      uniforms: { ...uniforms, ...parts.uniforms },
      vertexShader: EARTH_VERTEX,
      fragmentShader: earthFragment(partsShader(parts, built)),
      defines: deepTime ? { PALEO: '' } : {},
    }),
  );
  // Found by name by a layer's shell that reads the ground's uniforms (#1577).
  earth.name = 'earth';
  const partUniforms = <Uniforms extends PartUniforms>(part: EarthPart<Uniforms>): Uniforms => {
    const own = parts.byPart.get(part);
    if (own === undefined)
      throw new Error(`The Earth part "${part.name}" was not given to the globe`);
    if (!built.has(part)) {
      built.add(part);
      earth.material.fragmentShader = earthFragment(partsShader(parts, built));
      earth.material.needsUpdate = true;
    }
    return own as Uniforms;
  };
  const atmosphere = new Mesh(
    new SphereGeometry(1.04, 96, 48),
    new ShaderMaterial({
      uniforms: { sunDirection: { value: sunDirection }, evenLight, earthFold },
      vertexShader: ATMOSPHERE_VERTEX,
      fragmentShader: ATMOSPHERE_FRAGMENT,
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
  );
  const buildDeepTime = (): void => {
    if ('PALEO' in earth.material.defines) return;
    earth.material.defines = { ...earth.material.defines, PALEO: '' };
    earth.material.needsUpdate = true;
  };
  return { earth, atmosphere, plainMap, parts, partUniforms, buildDeepTime };
}

/**
 * Earth drawn at a share of its radius, its air with it (#1219): the layer capability
 * `earthSize`, for Earth growing before the Moon-forming impact.
 */
export function earthSizer(
  meshes: readonly Object3D[],
  stage: { invalidate(): void },
): (share: number) => void {
  return (share) => {
    for (const mesh of meshes) mesh.scale.setScalar(share);
    stage.invalidate();
  };
}
