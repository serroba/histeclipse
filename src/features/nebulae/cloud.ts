import type { Nebula } from './catalogue';
import packed from './pillars.b64?raw';

type Triple = [number, number, number];
export interface Cloud {
  xyz: Float32Array;
  rgb: Float32Array;
  sizes: Float32Array;
  landmarks: { name: string; detail: string; at: Triple }[];
}

const amber: Triple = [1, 0.47, 0.16],
  ice: Triple = [0.23, 0.56, 1],
  rose: Triple = [1, 0.21, 0.22];

function particles() {
  let seed = 1876;
  const xyz: number[] = [],
    rgb: number[] = [],
    sizes: number[] = [];
  const landmarks: Cloud['landmarks'] = [];
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const scatter = () => random() + random() + random() - 1.5;
  function add(x: number, y: number, z: number, color: Triple, power: number, size: number) {
    xyz.push(x, y, z);
    rgb.push(color[0] * power, color[1] * power, color[2] * power);
    sizes.push(size);
  }
  function star(x: number, y: number, z: number) {
    add(x, y, z, [1, 0.98, 0.88], 2, 0.024);
    add(x, y, z, ice, 0.62, 0.135);
  }
  return {
    random,
    scatter,
    add,
    star,
    landmarks,
    finish: () => ({
      xyz: new Float32Array(xyz),
      rgb: new Float32Array(rgb),
      sizes: new Float32Array(sizes),
      landmarks,
    }),
  };
}

type Field = ReturnType<typeof particles>;

// Uniform area samples of the STScI sculpture. The fourth channel encodes
// synthetic illumination from a fixed direction, not density or temperature.
function pillars({ add, scatter, random, landmarks }: Field) {
  const rows = atob(packed);
  const coord = (i: number) => rows.charCodeAt(i) / 127.5 - 1;
  for (let i = 0; i < rows.length; i += 4) {
    const x = coord(i),
      y = coord(i + 1),
      z = coord(i + 2),
      light = coord(i + 3);
    const fog = random() < 0.22;
    const s = fog ? 0.06 : 0.011;
    const power = (0.032 + 0.12 * Math.max(0, light)) * Math.min(1, (y + 0.54) * 8);
    const shade: Triple =
      light > 0.48 ? [1, 0.78, 0.42] : light > -0.1 ? amber : [0.43, 0.32, 0.67];
    add(
      x + s * scatter(),
      y + s * scatter(),
      z + s * scatter(),
      fog ? ice : shade,
      power * (fog ? 0.18 : 1),
      fog ? 0.052 : 0.017,
    );
  }
  landmarks.push(
    {
      name: '1A',
      detail:
        'The tallest tip belongs to the rear column of the left pair in the STScI model. Viewed from the front, it rises above 1B.',
      at: [-0.14, 0.52, -0.75],
    },
    {
      name: '1B',
      detail:
        'This shorter column sits in front of 1A in the STScI model. The side view separates their tips.',
      at: [-0.22, -0.12, -0.43],
    },
    {
      name: '2',
      detail:
        'The middle pillar lies between the left pair and pillar 3 in depth in the STScI model.',
      at: [0.17, 0.26, -0.12],
    },
    {
      name: '3',
      detail:
        'The rightmost pillar is closest to the observer in the STScI model. Cutaway removes it to reveal the more distant columns.',
      at: [0.33, -0.04, 0.65],
    },
  );
}

// Coherent folds across a shell, with fine knots on its inner rim.
function folds(x: number, y: number, z: number) {
  const curl = Math.sin(6 * x + 3 * z) * Math.cos(8 * y - 2 * z);
  return (
    curl +
    0.4 * Math.cos(17 * z + 7 * x + curl * 3) * Math.sin(19 * x - 10 * y) +
    0.17 * Math.sin(47 * y + 31 * z)
  );
}

// Cappa et al. report an expanding neutral shell around Gum 31.
// Only its overall morphology is constrained here. Angles and knots are illustrative.
function carina({ add, star, scatter, random, landmarks }: Field) {
  for (let i = 0; i < 61000; i++) {
    const a = random() * 2 * Math.PI,
      b = random() * 2 - 1,
      r = Math.sqrt(1 - b * b);
    const x = r * Math.cos(a),
      y = r * Math.sin(a),
      z = b;
    const f = folds(x, y, z);
    const radius = 0.66 + 0.075 * f + 0.05 * scatter();
    const rim = Math.abs(z) < 0.74;
    const hot = radius < 0.66;
    const color = hot ? ice : f > 0.22 ? amber : rose;
    const power = (rim ? 0.115 : 0.053) * (0.7 + 0.45 * f);
    add(x * radius * 1.15, y * radius, z * radius, color, power, 0.031);
    if (i % 4 === 0) add(x * radius, y * radius * 0.92, z * radius * 0.91, ice, 0.018, 0.057);
  }
  for (let i = 0; i < 45; i++) star(scatter() * 0.12, scatter() * 0.1, scatter() * 0.1);
  landmarks.push(
    {
      name: 'NGC 3324',
      detail:
        'The hot stars of this young cluster illuminate Gum 31. Their radiation ionizes gas inside the cavity. The points show the cluster schematically.',
      at: [0, 0, 0],
    },
    {
      name: 'Gum 31 shell',
      detail:
        'Radio observations trace a shell of neutral hydrogen roughly 10 parsecs in radius expanding at about 11 kilometres per second around NGC 3324.',
      at: [-0.52, 0.49, 0.05],
    },
  );
}

// Damiani et al., Fig. 31: irregular near and far fragments at Herschel 36,
// separated from a more distant molecular cloud.
function lagoon({ add, star, scatter, random, landmarks }: Field) {
  for (let i = 0; i < 36000; i++) {
    const a = random() * 2 * Math.PI,
      r = Math.sqrt(random());
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    const f = folds(x, y, 0);
    const z = -0.67 + 0.32 * r * r + 0.14 * f + 0.08 * scatter();
    add(x, y, z, f > 0.15 ? rose : ice, Math.max(0, 0.12 + 0.06 * f) * (1 - r ** 5), 0.036);
  }
  for (let i = 0; i < 32000; i++) {
    const a = random() * Math.PI * 2,
      b = random() * 1.6 - 0.8;
    const x = Math.sqrt(1 - b * b) * Math.cos(a),
      y = Math.sqrt(1 - b * b) * Math.sin(a);
    const f = folds(x, y, b);
    if (f < -0.22) continue;
    const radius = 0.45 + 0.07 * f + 0.04 * scatter();
    add(x * radius, y * radius, b * radius + 0.12, b > 0 ? amber : ice, 0.12 + 0.06 * f, 0.025);
  }
  star(0, 0, 0.12);
  landmarks.push(
    {
      name: 'Herschel 36',
      detail:
        'This hot young star illuminates the Hourglass region. Gas moving toward and away from us suggests a broken shell around it.',
      at: [0, 0, 0.12],
    },
    {
      name: 'Molecular cloud',
      detail:
        'In the proposed geometry, this cloud lies behind the ionized gas near Herschel 36. The side view shows their separation schematically.',
      at: [-0.54, 0.48, -0.54],
    },
  );
}

export function volume(id: Nebula['id']): Cloud {
  const field = particles();
  ({ pillars, carina, lagoon })[id](field);
  return field.finish();
}
