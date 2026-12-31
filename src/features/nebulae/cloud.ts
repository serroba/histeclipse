import { hh47, sn1987a } from './outflows';
import { loadClusterLight } from './cluster';
import { anchor, position, reference } from './fieldStars';
import { lightSource } from './light';
import type { Nebula } from './catalogue';

type Triple = [number, number, number];
export interface Cloud {
  xyz: Float32Array;
  rgb: Float32Array;
  sizes: Float32Array;
  landmarks: { name: string; detail: string; at: Triple }[];
  /** Where the ultraviolet that lights the gas comes from, in the model's units. */
  light: Triple;
}

const amber: Triple = [1, 0.47, 0.16],
  ice: Triple = [0.23, 0.56, 1],
  rose: Triple = [1, 0.21, 0.22];

function particles(capacity: number) {
  let seed = 1876;
  const xyz = new Float32Array(capacity * 3),
    rgb = new Float32Array(capacity * 3),
    sizes = new Float32Array(capacity);
  let count = 0;
  const landmarks: Cloud['landmarks'] = [];
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const scatter = () => random() + random() + random() - 1.5;
  function add(x: number, y: number, z: number, color: Triple, power: number, size: number) {
    const offset = count * 3;
    xyz[offset] = x;
    xyz[offset + 1] = y;
    xyz[offset + 2] = z;
    rgb[offset] = color[0] * power;
    rgb[offset + 1] = color[1] * power;
    rgb[offset + 2] = color[2] * power;
    sizes[count++] = size;
  }
  function star(x: number, y: number, z: number) {
    const scale = 0.48 + random() ** 3;
    add(x, y, z, [1, 0.98, 0.88], 3, 0.012 * scale);
    add(x, y, z, [0.65, 0.86, 1], 0.4, 0.029 * scale);
    add(x, y, z, ice, 0.065, 0.108 * scale);
  }
  return {
    random,
    scatter,
    add,
    star,
    landmarks,
    finish: () => ({
      xyz: xyz.subarray(0, count * 3),
      rgb: rgb.subarray(0, count * 3),
      sizes: sizes.subarray(0, count),
      landmarks,
    }),
  };
}

export type Field = ReturnType<typeof particles>;

// Uniform area samples of the STScI sculpture. The fourth channel encodes
// synthetic illumination from a fixed direction, not density or temperature.
function pillars({ add, scatter, random, landmarks }: Field, packed: string) {
  const rows = atob(packed);
  const coord = (n: number) => (n & 511) / 255.5 - 1;
  for (let i = 0; i < rows.length; i += 4) {
    const bits =
      rows.charCodeAt(i) |
      (rows.charCodeAt(i + 1) << 8) |
      (rows.charCodeAt(i + 2) << 16) |
      (rows.charCodeAt(i + 3) << 24);
    const x = coord(bits),
      y = coord(bits >>> 9),
      z = coord(bits >>> 18);
    const light = (bits >>> 27) / 15.5 - 1;
    const fog = random() < 0.17;
    const s = fog ? 0.07 : 0.005;
    const fade = Math.min(1, Math.max(0, (y + 0.51) * 9));
    const power = (0.027 + 0.084 * Math.max(0, light)) * fade;
    const shade: Triple =
      light > 0.48 ? [1, 0.77, 0.42] : light > -0.1 ? amber : [0.46, 0.27, 0.46];
    add(
      x + s * scatter(),
      y + s * scatter(),
      z + s * scatter(),
      fog ? ice : shade,
      power * (fog ? 0.13 : 1),
      fog ? 0.047 : 0.011,
    );
  }
  landmarks.push(
    {
      name: '1A',
      detail:
        'Near this tip a newborn star hidden in dust ejects a diagonal jet. Gas in the jet strikes surrounding material. Look for the ridges along the edge of the pillar.',
      at: [-0.14, 0.52, -0.75],
    },
    {
      name: '1B',
      detail:
        'This shorter column sits in front of 1A in the STScI model. The side view separates their tips.',
      at: [-0.22, -0.12, -0.43],
    },
    {
      name: 'Protostar · 2',
      detail:
        'Look for the red glow near the tip of the middle pillar. Webb sees infrared light from a protostar still embedded in dust. Gravity pulls gas inward as the young star grows. The marker identifies the region.',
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

// Align the sculpture with Webb's diagonal view. Keep the same rigid
// transform for every point and landmark so relative distances are preserved.
function alignPillars({ xyz, landmarks }: Pick<Cloud, 'xyz' | 'landmarks'>) {
  const c = Math.cos(0.665),
    s = Math.sin(0.665);
  function rotate(x: number, y: number): [number, number] {
    return [c * x + s * y + 0.21, c * y - s * x + 0.34];
  }
  for (let i = 0; i < xyz.length; i += 3) {
    [xyz[i], xyz[i + 1]] = rotate(Number(xyz[i]), Number(xyz[i + 1]));
  }
  for (const tag of landmarks) {
    const at = tag.at;
    // Red emission at the tip of the central pillar in the Webb release.
    if (tag.name === 'Protostar · 2') tag.at = position('pillars', 0.866, 0.664, at[2]);
    else [at[0], at[1]] = rotate(at[0], at[1]);
  }
}

// Coherent folds across a shell, with fine knots on its inner rim.
function folds(x: number, y: number, z: number) {
  const curl = Math.sin(6 * x + 3 * z) * Math.cos(8 * y - 2 * z);
  return (
    curl +
    0.4 * Math.cos(17 * z + 7 * x + curl * 3) * Math.sin(19 * x - 10 * y) +
    0.17 * Math.sin(47 * y + 31 * z + 4 * curl) +
    0.067 * Math.sin(101 * x - 83 * y + 34 * z + 8 * curl) +
    0.026 * Math.cos(213 * z + 159 * y - 89 * x)
  );
}

// Cappa et al. report an expanding neutral shell around Gum 31.
// Only its overall morphology is constrained here. Angles and knots are illustrative.
function carina({ add, scatter, random, landmarks }: Field) {
  for (let i = 0; i < 183000; i++) {
    const a = random() * 2 * Math.PI,
      b = random() * 2 - 1,
      r = Math.sqrt(1 - b * b);
    const x = r * Math.cos(a),
      y = r * Math.sin(a),
      z = b;
    const f = folds(x, y, z);
    const radius = 0.66 + 0.075 * f + 0.022 * scatter();
    const rim = Math.abs(z) < 0.74;
    const hot = radius < 0.66;
    const color = hot ? ice : f > 0.22 ? amber : rose;
    const power = (rim ? 0.086 : 0.032) * Math.max(0, 0.7 + 0.45 * f);
    add(x * radius * 1.15, y * radius, z * radius, color, power, 0.018);
    if (i % 4 === 0) add(x * radius, y * radius * 0.92, z * radius * 0.91, ice, 0.009, 0.049);
  }

  landmarks.push(
    {
      name: 'NGC 3324',
      detail:
        'Massive stars in this young cluster illuminate Gum 31. Their radiation ionizes gas inside the cavity. The marker uses 2MASS J10372226-5837229 (RA 159.342773°, Dec −58.623047°) as a reference within the cluster.',
      at: anchor('carina'),
    },
    {
      name: 'J10372707',
      detail:
        '2MASS J10372707-5844000 stands out in the Roman image. Its infrared Ks magnitude is 3.66, brighter in our sky than the cluster reference at 7.48. Its distance and membership in Gum 31 are uncertain here.',
      at: reference('carina'),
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
export const backgroundCount = 108000;
function lagoon({ add, star, scatter, random, landmarks }: Field) {
  for (let i = 0; i < backgroundCount; i++) {
    const a = random() * 2 * Math.PI,
      r = Math.sqrt(random());
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    const f = folds(x, y, 0);
    const z = -0.67 + 0.32 * r * r + 0.14 * f + 0.044 * scatter();
    add(x, y, z, f > 0.15 ? rose : ice, Math.max(0, 0.081 + 0.046 * f) * (1 - r ** 5), 0.022);
  }
  for (let i = 0; i < 96000; i++) {
    const a = random() * Math.PI * 2,
      b = random() * 1.6 - 0.8;
    const x = Math.sqrt(1 - b * b) * Math.cos(a),
      y = Math.sqrt(1 - b * b) * Math.sin(a);
    const f = folds(x, y, b);
    if (f < -0.22) continue;
    const radius = 0.45 + 0.07 * f + 0.018 * scatter();
    add(x * radius, y * radius, b * radius + 0.12, b > 0 ? amber : ice, 0.071 + 0.043 * f, 0.015);
  }
  star(...anchor('lagoon'));
  add(0, 0, 0.12, ice, 0.11, 0.2);
  landmarks.push(
    {
      name: 'Herschel 36',
      detail:
        'Herschel 36 (2MASS J18034033-2422427, RA 270.918055°, Dec −24.378540°) illuminates the Hourglass region. Radiation and winds clear the gas it formed from, leaving less material for nearby stars to grow.',
      at: anchor('lagoon'),
    },
    {
      name: 'J18034510',
      detail:
        '2MASS J18034510-2422053 shines through the Lagoon field. Its infrared Ks magnitude is 9.03. A bright point in this direction can lie far behind the gas.',
      at: reference('lagoon'),
    },
    {
      name: 'Molecular cloud',
      detail:
        'In the proposed geometry, this cloud lies behind the ionized gas near Herschel 36. The side view shows their separation schematically.',
      at: [-0.54, 0.48, -0.54],
    },
  );
}

// Maximum samples, including inner haze and three layers per star.
const budget = {
  carina: 183000 + 183000 / 4,
  lagoon: backgroundCount + 96000 + 4,
  pillars: 192000,
  hh47: 162000,
  sn1987a: 178000,
};
/**
 * The nebula's model and where its light comes from. The Pillars' comes from their cluster's
 * stars, fetched with the model (`cluster`), so it fails as the model does when they can't load.
 */
export async function volume(
  id: Nebula['id'],
  cluster: () => Promise<Triple> = loadClusterLight,
): Promise<Cloud> {
  const field = particles(budget[id]);
  if (id !== 'pillars') {
    ({ carina, lagoon, hh47, sn1987a })[id](field);
    return { ...field.finish(), light: lightSource(id) };
  }
  const [model, light] = await Promise.all([import('./pillars.b64?raw'), cluster()]);
  pillars(field, model.default);
  const result = field.finish();
  alignPillars(result);
  return { ...result, light };
}
