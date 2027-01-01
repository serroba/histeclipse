/**
 * What is drawn of Omega Centauri, in arcseconds about the place its fast stars point to (east,
 * north, away from us): its stars as points of light, each moving as measured; the seven fast
 * ones with the way they came; and the circles of a mass picked.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  LineSegments,
  Mesh,
  type Object3D,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector2,
} from 'three';
import type { ClusterStars } from '../../../data/clusterStars';
import { GALAXY_ONLY } from '../blackHoleRings';
import { clusterColours } from './clusterLight';
import { FAST_STARS, offsetOf } from './fastStars';

interface Uniform<T> {
  value: T;
}

/** What changes with the view, the same for all of them. */
export interface CloudUniforms {
  /** Years since they were measured. */
  years: Uniform<number>;
  /** How much of what moves shows, 0 to 1. */
  seam: Uniform<number>;
  /** How much of the stars' light is drawn, 0 to 1. */
  exposure: Uniform<number>;
  /** Magnitudes brighter than life the stars are drawn, as with a longer exposure. */
  deeper: Uniform<number>;
  /** From the camera to the centre, scene units. */
  away: Uniform<number>;
  /** How much of the fast stars shows, 0 to 1. */
  fast: Uniform<number>;
  /** Years of the way they came that are drawn behind them. */
  tail: Uniform<number>;
  /** The circles to draw, arcseconds from the centre: none where 0. */
  rings: Uniform<Vector2>;
  /** Scene units in an arcsecond. */
  unit: Uniform<number>;
  pixelRatio: Uniform<number>;
}

export function cloudUniforms(): CloudUniforms {
  return {
    years: { value: 0 },
    seam: { value: 1 },
    exposure: { value: 1 },
    deeper: { value: 0 },
    away: { value: 1 },
    fast: { value: 0 },
    tail: { value: 0 },
    rings: { value: new Vector2() },
    unit: { value: 1 },
    pixelRatio: { value: Math.min(globalThis.devicePixelRatio || 1, 2) },
  };
}

// A star's light falls off with the square of how far it is from the camera, against one at the
// centre: those nearer stand out, and the crowd has depth. Even steps in magnitude are drawn as
// even steps, as the eye judges light.
const STARS_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec2 motion;
  attribute float magnitude;
  attribute vec3 colour;
  uniform float years;
  uniform float seam;
  uniform float exposure;
  uniform float deeper;
  uniform float away;
  uniform float pixelRatio;
  uniform float reach;
  varying vec4 vColour;
  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position + vec3(motion * years * 1e-3, 0.0), 1.0);
    float light = 0.4 * (16.0 + deeper - magnitude) + 2.0 * log(away / length(mvPosition.xyz)) / log(10.0);
    gl_PointSize = clamp(1.5 * pow(10.0, 0.24 * light), 1.3, 15.0) * pixelRatio;
    vColour = vec4(colour, clamp(1.1 * pow(10.0, 0.3 * light), 0.0, 1.0) * exposure * seam);
    // Fainter towards the edge of the ball, which is where the file stops and not the cluster.
    vColour.a *= 1.0 - smoothstep(0.72, 1.0, length(position) / reach);
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const FAST_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec2 motion;
  attribute float back;
  uniform float years;
  uniform float seam;
  uniform float fast;
  uniform float tail;
  uniform float pixelRatio;
  varying vec4 vColour;
  void main() {
    vec3 at = position + vec3(motion * (years - back * tail) * 1e-3, 0.0);
    gl_PointSize = 9.0 * pixelRatio;
    vColour = vec4(0.75, 0.91, 1.0, fast * seam * (1.0 - back));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
    #include <logdepthbuf_vertex>
  }
`;

const DOT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec4 vColour;
  void main() {
    #include <logdepthbuf_fragment>
    float r = 2.0 * length(gl_PointCoord - vec2(0.5));
    gl_FragColor = vec4(vColour.rgb, vColour.a * (1.0 - smoothstep(0.35, 1.0, r)));
    #include <colorspace_fragment>
  }
`;

const LINE = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  varying vec4 vColour;
  void main() {
    #include <logdepthbuf_fragment>
    gl_FragColor = vColour;
    #include <colorspace_fragment>
  }
`;

// A sheet always square on to the camera, a little wider than the wider circle; each circle is a
// light line with a dark one either side, as thick on screen however wide it is.
const RING_VERTEX = /* glsl */ `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform vec2 rings;
  uniform float unit;
  varying vec2 vAt;
  void main() {
    vAt = position.xy * 2.4 * max(rings.x, rings.y);
    vec4 mvPosition = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mvPosition.xy += vAt * unit;
    gl_Position = projectionMatrix * mvPosition;
    #include <logdepthbuf_vertex>
  }
`;

const RING_FRAGMENT = /* glsl */ `
  #include <logdepthbuf_pars_fragment>
  uniform vec2 rings;
  uniform float fast;
  uniform float pixelRatio;
  varying vec2 vAt;
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vAt);
    vec2 off = abs(vec2(r) - rings) / (fwidth(r) * pixelRatio);
    // No circle at all where its radius is nothing.
    off += step(rings, vec2(0.0)) * 1e3;
    float nearest = min(off.x, off.y);
    float line = 1.0 - smoothstep(0.7, 1.4, nearest);
    float edge = 0.55 * (1.0 - smoothstep(2.0, 3.0, nearest));
    float inside = 0.08 * step(r, max(rings.x, rings.y));
    float alpha = max(line, max(edge, inside));
    vec3 colour = vec3(0.75, 0.91, 1.0) * (edge > inside ? line : 1.0);
    gl_FragColor = vec4(colour, alpha * fast);
    #include <colorspace_fragment>
  }
`;

function inGalaxy<T extends Object3D>(object: T, name: string, order: number): T {
  object.name = name;
  object.renderOrder = order;
  object.frustumCulled = false;
  object.layers.enable(GALAXY_ONLY);
  return object;
}

const BLENDED = { transparent: true, depthWrite: false } as const;

/** The stars of the file. */
export function crowd(stars: ClusterStars, uniforms: CloudUniforms): Points {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(stars.positions, 3));
  geometry.setAttribute('motion', new BufferAttribute(stars.motions, 2));
  geometry.setAttribute('magnitude', new BufferAttribute(stars.magnitude, 1));
  geometry.setAttribute('colour', new BufferAttribute(clusterColours(stars), 3, true));
  const material = new ShaderMaterial({
    vertexShader: STARS_VERTEX,
    fragmentShader: DOT,
    uniforms: { ...uniforms, reach: { value: stars.reach } },
    blending: AdditiveBlending,
    ...BLENDED,
  });
  return inGalaxy(new Points(geometry, material), 'cluster-stars', 1);
}

/** Each fast star once for each of `ends`: 0 where it is, 1 where it came from. */
function fastGeometry(ends: readonly number[]): BufferGeometry {
  const geometry = new BufferGeometry();
  const each = FAST_STARS.flatMap((star) => ends.map((back) => ({ star, back })));
  const put = (name: string, size: number, values: number[]) =>
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  const places = each.flatMap(({ star }) => [...offsetOf(star), 0]);
  const motions = each.flatMap(({ star }) => [...star.motion]);
  const backs = each.map(({ back }) => back);
  put('position', 3, places);
  put('motion', 2, motions);
  put('back', 1, backs);
  return geometry;
}

/** The seven fast stars, and a line from each back the way it came. */
export function fastOnes(uniforms: CloudUniforms): readonly [Points, LineSegments] {
  const material = (fragmentShader: string) =>
    new ShaderMaterial({
      vertexShader: FAST_VERTEX,
      fragmentShader,
      uniforms: { ...uniforms },
      depthTest: false,
      ...BLENDED,
    });
  return [
    inGalaxy(new Points(fastGeometry([0]), material(DOT)), 'fast-stars', 4),
    inGalaxy(new LineSegments(fastGeometry([0, 1]), material(LINE)), 'fast-ways', 3),
  ];
}

/** The circles within which a mass picked could hold a star. */
export function ringSheet(uniforms: CloudUniforms): Mesh {
  const material = new ShaderMaterial({
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT,
    uniforms: { ...uniforms },
    depthTest: false,
    ...BLENDED,
  });
  return inGalaxy(new Mesh(new PlaneGeometry(1, 1), material), 'mass-rings', 5);
}
