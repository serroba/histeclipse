import type { Field } from './cloud';
import { position } from './fieldStars';

type Point = [number, number, number];
const gold: Point = [1, 0.56, 0.21],
  ice: Point = [0.32, 0.72, 1],
  pearl: Point = [1, 0.91, 0.72];
const tau = 2 * Math.PI;

// Trace of the bright jet in the NASA Hubble release, in reference-view units.
const spine = [
  [-0.92, -0.02],
  [-0.66, -0.08],
  [-0.52, -0.055],
  [-0.445, 0.032],
  [-0.32, -0.016],
  [-0.16, 0.01],
  [-0.09, 0.055],
  [0.08, -0.03],
  [0.38, -0.083],
  [0.58, -0.03],
  [0.72, -0.065],
  [0.94, 0.027],
] as const;
function jetAxis(x: number) {
  const i = spine.findIndex((p) => p[0] >= x);
  const [a, b] = spine[i - 1] ?? spine[0],
    [c, d] = spine[i] ?? spine[0];
  return a === c ? b : b + ((x - a) * (d - b)) / (c - a);
}
function jetPoint(x: number, y: number, z = 0): Point {
  const slope = Math.tan((37 * Math.PI) / 180);
  const depth = (x * slope) / (1 + (x * slope) / 3.12) + z;
  return position('hh47', 0.5 + 0.42 * x, 0.5 + ((0.42 * 1798) / 670) * y, depth);
}

// Draw ranges shared with the time view. Keep the jet, bow and cavity distinct.
export const jetCount = 82000,
  bowCount = 44000;
export function hh47({ add, random, scatter, landmarks }: Field): void {
  for (let i = 0; i < jetCount; i++) {
    const x = random() * 1.84 - 0.92,
      t = tau * random();
    const pulse = 0.5 + 0.5 * Math.cos(61 * x + 2 * Math.sin(17 * x));
    const radius = (0.012 + 0.024 * pulse) * (0.72 + scatter() * 0.55);
    const y = jetAxis(x) + Math.sin(t) * radius + 0.009 * scatter();
    add(
      ...jetPoint(x, y, radius * Math.cos(t)),
      pulse > 0.7 ? pearl : gold,
      0.022 + 0.046 * pulse,
      0.013,
    );
  }
  // Nested, rippled paraboloids open back toward the driving source.
  for (let i = 0; i < bowCount; i++) {
    const t = tau * random(),
      r = 0.205 * Math.sqrt(random());
    const x =
      0.974 - 6.3 * r * r + 0.012 * Math.cos(7 * t) + 0.02 * scatter() - (i % 4 === 0 ? 0.056 : 0);
    add(
      ...jetPoint(x, 0.03 + Math.sin(t) * r, r * Math.cos(t)),
      r < 0.085 ? pearl : gold,
      0.092 - 0.34 * r,
      0.018,
    );
  }
  for (let i = 0; i < 36000; i++) {
    const u = random(),
      t = tau * random(),
      r = (0.028 + 0.16 * Math.sqrt(u)) * (1 + 0.16 * scatter());
    const x = -1.03 + 0.62 * u;
    add(
      ...jetPoint(x, -0.017 - 0.06 * u + r * Math.sin(t), r * Math.cos(t)),
      ice,
      0.053 * (1 - u),
      0.036,
    );
  }
  landmarks.push(
    {
      name: 'Cavity',
      at: jetPoint(-0.89, -0.052),
      detail:
        'Starlight illuminates the wall of a cavity in the dark cloud. The young star driving the jet is hidden in dust.',
    },
    {
      name: 'Jet knots',
      at: jetPoint(-0.13, 0.01),
      detail:
        'Bursts of gas travel at different speeds. A faster burst catching up with slower gas produces a shock. Follow the knots in the Hubble time-lapse.',
    },
    {
      name: 'HH 47A',
      at: jetPoint(0.947, 0.03),
      detail:
        'The jet ploughs into the gas ahead of it. Turn to the side to trace the wings of this bow shock back toward the source.',
    },
  );
}

const tilt = (43 * Math.PI) / 180;
// Tilt the ring plane around its long axis, then rotate it on the sky.
// Offset the outer loops along the normal to the equatorial plane.
function ring(t: number, r: number, h: number): Point {
  const x = r * Math.cos(t),
    y = r * Math.sin(t) * Math.cos(tilt) + h * Math.sin(tilt);
  const z = r * Math.sin(t) * Math.sin(tilt) - h * Math.cos(tilt);
  const angle = 0.15;
  return [x * Math.cos(angle) - y * Math.sin(angle), y * Math.cos(angle) + x * Math.sin(angle), z];
}

export const ringCount = 80000,
  outerCount = 58000;
export function sn1987a({ add, random, scatter, landmarks }: Field): void {
  for (let i = 0; i < ringCount; i++) {
    const t = tau * random(),
      ripple = 0.009 * Math.cos(17 * t) + 0.006 * Math.sin(29 * t);
    const hot = i % 3 === 0;
    const r = 0.31 + ripple + (hot ? 0.01 * scatter() : 0.029 + 0.064 * scatter());
    const knot = 0.5 + 0.5 * Math.sin(24 * t + 2 * Math.sin(5 * t));
    const intensity = hot ? 0.024 + 0.24 * knot ** 3 : 0.021;
    add(
      ...ring(t, r, (hot ? 0.017 : 0.062) * scatter()),
      hot && knot > 0.68 ? pearl : gold,
      intensity,
      hot ? 0.015 : 0.025,
    );
  }
  for (let i = 0; i < outerCount; i++) {
    const t = tau * random(),
      side = i % 2 === 0 ? 1 : -1;
    const r = 0.71 + 0.045 * Math.cos(3 * t) + 0.036 * scatter();
    const h = side * (0.52 + 0.031 * Math.sin(4 * t) + 0.04 * scatter());
    add(...ring(t, r, h), [1, 0.35, 0.17], 0.018 + 0.01 * Math.sin(t * 9), 0.024);
  }
  // Irregular lobes of ejecta with a pinched waist.
  for (let i = 0; i < 40000; i++) {
    const y = 0.17 * scatter(),
      t = random() * tau;
    const r = (0.041 + 0.072 * Math.abs(Math.sin(y * 12))) * Math.sqrt(random());
    add(r * Math.cos(t) - 0.21 * y, y, r * Math.sin(t) + 0.018 * scatter(), ice, 0.039, 0.018);
  }
  landmarks.push(
    {
      name: 'Ejecta',
      at: [0, 0, 0],
      detail:
        'The blue keyhole contains debris from the explosion. Dust inside the ejecta blocks some of the near-infrared light.',
    },
    {
      name: 'Hot spots',
      at: ring(-0.88, 0.31, 0),
      detail:
        'The expanding blast wave struck dense clumps in a ring shed by the star before it exploded. Compare the time-lapse to see the spots light up.',
    },
    {
      name: 'Outer rings',
      at: ring(1.8, 0.71, 0.52),
      detail:
        'Two much fainter loops flank the equatorial ring. Orbit to separate the loops. Their exact shapes and spacing in depth are uncertain.',
    },
  );
}
