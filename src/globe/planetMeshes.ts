/**
 * The planets as meshes in the space view, at their true sizes, squashed at the poles as they
 * are, turned to their poles, lit by the Sun; Saturn, Uranus and Neptune with their rings. Looks come
 * from `planetLook.ts`.
 */

import {
  CanvasTexture,
  CustomBlending,
  DataTexture,
  DoubleSide,
  LinearFilter,
  Matrix4,
  Mesh,
  OneFactor,
  OneMinusSrcAlphaFactor,
  Quaternion,
  RGBAFormat,
  RingGeometry,
  type Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
  Vector3,
} from 'three';

import { ALL_PLANETS, FAR_PLANETS, type AnyPlanet } from '../astro/planets';
import {
  colourAt,
  planetRadius,
  poleVector,
  polarRatio,
  ringOpacity,
  SATURN_RINGS_KM,
} from './planetLook';
import { bodyAxes } from './planetTurn';
import { ringLines } from './ringLines';
import { EARTH_RADIUS_KM, toScene } from './spaceFrame';

export const PLANET_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

// Sunlit by a plain Lambert law. The night side keeps a trace of light so the disc stays
// findable, kept small: the floor is in linear light, and once encoded for the screen even 3%
// shows as a fifth of full brightness, which reads as a grey band, not night (#230).
export const PLANET_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D map;
  uniform vec3 toSun;
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    #include <logdepthbuf_fragment>
    float light = max(dot(normalize(vNormal), toSun), 0.0);
    vec3 colour = texture2D(map, vUv).rgb;
    gl_FragColor = vec4(colour * (0.006 + 0.994 * light), 1.0);
    #include <colorspace_fragment>
  }
`;

const RING_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying float vRadius;
  void main() {
    vRadius = length(position.xz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

// Colour and opacity by distance from Saturn, from a strip across the rings: the light they
// reflect, added on top, and the share of what is behind that they block (premultiplied, so
// the colour, already the light the rings send back, is not dimmed twice). Brighter when the
// Sun shines more steeply on the ring plane.
const RING_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform sampler2D rings;
  uniform float inner;
  uniform float outer;
  uniform vec3 toSun;
  uniform vec3 normal;
  varying float vRadius;
  void main() {
    #include <logdepthbuf_fragment>
    vec4 ring = texture2D(rings, vec2((vRadius - inner) / (outer - inner), 0.5));
    float light = 0.2 + 0.8 * sqrt(abs(dot(normal, toSun)));
    gl_FragColor = vec4(ring.rgb * light, ring.a);
    #include <colorspace_fragment>
  }
`;

export interface PlanetMeshes {
  readonly meshes: Readonly<Record<AnyPlanet, Mesh>>;
  /**
   * Place the planets (scene positions in Earth radii, null to hide them), lit from `sun`, with
   * `j2000ToScene` turning J2000 directions in scene axes into the scene's.
   */
  place(
    positions: Readonly<Record<AnyPlanet, Vector3>> | null,
    sun: Vector3,
    j2000ToScene: Quaternion,
    /** The moment and the planets' geocentric positions (km), to turn each as it was seen. */
    turn?: {
      readonly jdTT: number;
      readonly km: Readonly<Record<AnyPlanet, readonly [number, number, number]>>;
    },
  ): void;
  /** Wrap a planet in a mission's global map, in place of its painted colours; null goes back
   * to the colours. The maps are the caller's to keep: switching does not throw one away. */
  setMap(planet: AnyPlanet, map: Texture | null): void;
  /** Draw Saturn's rings from their measured strip: colour, and the opacity across them. */
  setRings(strip: Texture): void;
}

/** A map of latitude bands: north at the top, as SphereGeometry's v runs. */
function bandTexture(planet: AnyPlanet): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 180;
  const context = canvas.getContext('2d');
  if (context !== null) {
    for (let row = 0; row < canvas.height; row += 1) {
      context.fillStyle = colourAt(planet, 89.5 - row);
      context.fillRect(0, row, canvas.width, 1);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** The rings drawn by hand, until the measured ones load: one colour, rough opacities. */
function ringTexture(): DataTexture {
  const size = 512;
  const data = new Uint8Array(size * 4);
  const span = SATURN_RINGS_KM.outer - SATURN_RINGS_KM.inner;
  const colour = [219, 201, 163];
  for (let index = 0; index < size; index += 1) {
    const opacity = ringOpacity(SATURN_RINGS_KM.inner + ((index + 0.5) / size) * span);
    colour.forEach((value, channel) => {
      data[index * 4 + channel] = Math.round(value * opacity);
    });
    data[index * 4 + 3] = Math.round(255 * opacity);
  }
  const texture = new DataTexture(data, size, 1, RGBAFormat, UnsignedByteType);
  texture.colorSpace = SRGBColorSpace;
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * How a planet's mesh is turned in J2000 axes (mapped to the scene's) at a moment, seen from
 * `distanceKm`: the mesh's +Y to its north pole and +X to its prime meridian, which SphereGeometry
 * wraps with the middle of a map (longitude 0, east to the right).
 */
export function facing(planet: AnyPlanet, jdTT: number, distanceKm: number): Quaternion {
  const { pole, prime } = bodyAxes(planet, jdTT, distanceKm);
  const x = new Vector3(...toScene(prime));
  const y = new Vector3(...toScene(pole));
  const z = new Vector3().crossVectors(x, y);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

export function createPlanetMeshes(scene: Scene): PlanetMeshes {
  const up = new Vector3(0, 1, 0);
  const tilts = new Map<AnyPlanet, Quaternion>();
  const toSun = new Map<AnyPlanet, Vector3>();
  const maps = new Map<AnyPlanet, { value: Texture }>();
  const bands = new Map<AnyPlanet, Texture>();
  function planetMesh(planet: AnyPlanet): Mesh {
    const radius = planetRadius(planet);
    const geometry = new SphereGeometry(
      radius,
      planet === 'jupiter' || planet === 'saturn' ? 64 : 32,
      32,
    );
    geometry.scale(1, polarRatio(planet), 1);
    const direction = new Vector3(1, 0, 0);
    toSun.set(planet, direction);
    const painted = bandTexture(planet);
    bands.set(planet, painted);
    const map: { value: Texture } = { value: painted };
    maps.set(planet, map);
    const mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: { map, toSun: { value: direction } },
        vertexShader: PLANET_VERTEX,
        fragmentShader: PLANET_FRAGMENT,
      }),
    );
    mesh.visible = false;
    tilts.set(
      planet,
      new Quaternion().setFromUnitVectors(up, new Vector3(...toScene(poleVector(planet)))),
    );
    scene.add(mesh);
    return mesh;
  }
  const meshes: Record<AnyPlanet, Mesh> = {
    mercury: planetMesh('mercury'),
    venus: planetMesh('venus'),
    mars: planetMesh('mars'),
    jupiter: planetMesh('jupiter'),
    saturn: planetMesh('saturn'),
    uranus: planetMesh('uranus'),
    neptune: planetMesh('neptune'),
  };

  // The rings lie in Saturn's equator: the mesh's x–z plane.
  const inner = SATURN_RINGS_KM.inner / EARTH_RADIUS_KM;
  const outer = SATURN_RINGS_KM.outer / EARTH_RADIUS_KM;
  const ringGeometry = new RingGeometry(inner, outer, 256, 1);
  ringGeometry.rotateX(-Math.PI / 2);
  const ringNormal = new Vector3(0, 1, 0);
  const ringUniforms = {
    rings: { value: ringTexture() as Texture },
    inner: { value: inner },
    outer: { value: outer },
    toSun: { value: new Vector3(1, 0, 0) },
    normal: { value: ringNormal },
  };
  const rings = new Mesh(
    ringGeometry,
    new ShaderMaterial({
      uniforms: ringUniforms,
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
    }),
  );
  meshes.saturn.add(rings);
  // Uranus's and Neptune's, as lines and faint bands (#1329).
  for (const planet of FAR_PLANETS) meshes[planet].add(ringLines(planet));

  return {
    meshes,
    place(positions, sun, j2000ToScene, turn) {
      for (const planet of ALL_PLANETS) {
        const mesh = meshes[planet];
        if (positions === null) {
          mesh.visible = false;
          continue;
        }
        mesh.position.copy(positions[planet]);
        const orientation =
          turn === undefined
            ? (tilts.get(planet) ?? new Quaternion())
            : facing(planet, turn.jdTT, Math.hypot(...turn.km[planet]));
        mesh.quaternion.copy(j2000ToScene).multiply(orientation);
        toSun.get(planet)?.copy(sun).sub(mesh.position).normalize();
        mesh.visible = true;
      }
      ringUniforms.toSun.value.copy(toSun.get('saturn') ?? ringUniforms.toSun.value);
      ringNormal.set(0, 1, 0).applyQuaternion(meshes.saturn.quaternion);
    },
    setRings(strip) {
      ringUniforms.rings.value = strip;
    },
    setMap(planet, texture) {
      const map = maps.get(planet);
      const next = texture ?? bands.get(planet);
      if (map === undefined || next === undefined) return;
      map.value = next;
    },
  };
}
