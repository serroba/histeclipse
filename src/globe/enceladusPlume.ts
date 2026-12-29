/** An illustration of the south polar jets Cassini saw, in Enceladus’s own frame. */
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { moonRadius } from './moonLook';

// Sketch several vents along each of the four tiger stripes. Offsets from the pole and
// the height at which each jet fades are in moon radii, not measured vent coordinates.
const JETS = [
  [-0.19, -0.12, 0.58],
  [-0.19, 0.04, 0.83],
  [-0.19, 0.15, 0.44],
  [-0.06, -0.2, 0.68],
  [-0.06, -0.09, 0.48],
  [-0.06, 0.02, 0.99],
  [-0.06, 0.18, 0.72],
  [0.06, -0.16, 0.9],
  [0.06, -0.04, 0.61],
  [0.06, 0.1, 0.84],
  [0.06, 0.21, 0.51],
  [0.19, -0.14, 0.53],
  [0.19, 0, 0.78],
  [0.19, 0.11, 0.67],
] as const;

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;
const SAMPLES = 48;

function plume(): Mesh {
  // Overlapping soft discs form a jet that spreads and thins as it rises. Draw all
  // the jets together, depth-tested against the moon so the far side stays hidden.
  const centres: number[] = [];
  const corners: number[] = [];
  const indices: number[] = [];
  const radius = moonRadius('enceladus');
  const centre = new Vector3();
  for (const [x, z, height] of JETS) {
    const vent = new Vector3(x, -1, z).normalize();
    // Vary the tilt a little between vents so the streams fan out and overlap.
    const direction = new Vector3(2 * x + (height - 0.7), -1, 2 * z - x).normalize();
    for (let i = 0; i < SAMPLES; i++) {
      const t = (i / SAMPLES) ** 2;
      centre
        .copy(vent)
        .addScaledVector(direction, height * t)
        .multiplyScalar(radius);
      const width = (0.034 + 0.4 * t) * radius;
      const opacity = 0.105 * height * (1 - t) ** 2;
      const start = centres.length / 3;
      for (const [u, v] of CORNERS) {
        centres.push(centre.x, centre.y, centre.z);
        corners.push(u, v, width, opacity);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(centres, 3));
  geometry.setAttribute('corner', new Float32BufferAttribute(corners, 4));
  geometry.setIndex(indices);
  return new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      attribute vec4 corner;
      varying vec3 mist;
      void main() {
        vec4 centre = modelViewMatrix * vec4(position, 1.0);
        centre.xy += corner.xy * corner.z;
        mist = corner.xyw;
        gl_Position = projectionMatrix * centre;
        #include <logdepthbuf_vertex>
      }
    `,
      fragmentShader: /* glsl */ `
      #include <logdepthbuf_pars_fragment>
      varying vec3 mist;
      void main() {
        #include <logdepthbuf_fragment>
        float r2 = dot(mist.xy, mist.xy);
        // A narrow core in a broader veil of falling brightness.
        float density = exp(-48.0 * r2) + 0.32 * exp(-5.0 * r2);
        gl_FragColor = vec4(0.64, 0.82, 1.0, mist.z * density);
        #include <colorspace_fragment>
      }
    `,
    }),
  );
}

/** Build the plume only on the first visit. Riding the moon keeps the jets at its pole. */
export function enceladusPlume(moon: Mesh): (show: boolean) => void {
  let jets: Mesh | undefined;
  return (show) => {
    if (show && !jets) {
      jets = plume();
      moon.add(jets);
    }
    if (jets) jets.visible = show;
  };
}
