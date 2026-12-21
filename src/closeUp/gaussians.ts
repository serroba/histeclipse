/**
 * Bodies as sums of flattened Gaussians (#2038): the multi-Gaussian expansion of Cappellari
 * (2002). A picture's light, fitted as Gaussians round a centre, becomes a body in space in one
 * step, as a flattened Gaussian seen at a tilt is a Gaussian on the sky, flattened by a known
 * amount; and the reverse holds for any tilt at which the fit's flattenings can be seen.
 *
 * Lengths are in kiloparsecs (kpc); light is in the picture's own linear units, per channel.
 *
 * Pure: no DOM.
 */

export type Triple = readonly [number, number, number];

/** `values`[`index`], or 0 past its end: one fallback for every read, as the types ask for one. */
export const nth = (values: ArrayLike<number>, index: number): number => values[index] ?? 0;

/** One Gaussian of a body, as it is in space: its light, its width in its own plane, and how
 * much thinner it is along its axis (`q`, 1 round). */
export interface Gaussian {
  readonly light: Triple;
  readonly sigma: number;
  readonly q: number;
}

/** How flat a Gaussian of flattening `q` looks seen `inclination` (radians) from its axis. */
export function seenFlattening(q: number, inclination: number): number {
  return Math.sqrt(Math.cos(inclination) ** 2 + (q * Math.sin(inclination)) ** 2);
}

/** Its light per unit area on the sky, seen `inclination` from its axis, `along` its long axis
 * on the sky and `across` it (kpc from its centre), in channel `channel`. */
export function skyLight(
  gaussians: readonly Gaussian[],
  inclination: number,
  along: number,
  across: number,
  channel = 1,
): number {
  let sum = 0;
  for (const { light, sigma, q } of gaussians) {
    const seen = seenFlattening(q, inclination);
    const r2 = along * along + (across * across) / (seen * seen);
    sum +=
      (nth(light, channel) / (2 * Math.PI * sigma * sigma * seen)) *
      Math.exp(-r2 / (2 * sigma * sigma));
  }
  return sum;
}

/** Its light per unit volume, `radius` from its axis and `height` above its plane (kpc). */
export function spaceLight(
  gaussians: readonly Gaussian[],
  radius: number,
  height: number,
  channel = 1,
): number {
  let sum = 0;
  const norm = (2 * Math.PI) ** 1.5;
  for (const { light, sigma, q } of gaussians) {
    const r2 = radius * radius + (height * height) / (q * q);
    sum += (nth(light, channel) / (norm * sigma ** 3 * q)) * Math.exp(-r2 / (2 * sigma * sigma));
  }
  return sum;
}

/** `count` widths from `smallest` to `largest`, evenly spaced in their logarithm. */
export function widths(smallest: number, largest: number, count: number): number[] {
  const step = Math.log(largest / smallest) / (count - 1);
  return Array.from({ length: count }, (_, index) => smallest * Math.exp(step * index));
}

/** The Cholesky factor of `normal`[set, set], a little stiffened so that near-twin Gaussians
 * do not make it singular: lower triangle, row by row. */
function cholesky(normal: Float64Array, n: number, set: readonly number[]): Float64Array {
  const m = set.length;
  const lower = new Float64Array(m * m);
  const entry = (row: number, column: number) => nth(lower, row * m + column);
  let trace = 0;
  for (const i of set) trace += nth(normal, i * n + i);
  const ridge = (1e-9 * trace) / Math.max(1, m);
  set.forEach((rowIndex, row) => {
    for (let column = 0; column <= row; column++) {
      let sum = nth(normal, rowIndex * n + nth(set, column)) + (row === column ? ridge : 0);
      for (let k = 0; k < column; k++) sum -= entry(row, k) * entry(column, k);
      lower[row * m + column] =
        row === column ? Math.sqrt(Math.max(sum, 1e-300)) : sum / entry(column, column);
    }
  });
  return lower;
}

/** Solves the symmetric system `normal`[set, set] · x = `right`[set] by Cholesky. */
function solveOn(normal: Float64Array, right: Float64Array, set: readonly number[]): Float64Array {
  const m = set.length;
  const lower = cholesky(normal, right.length, set);
  const entry = (row: number, column: number) => nth(lower, row * m + column);
  const y = new Float64Array(m);
  set.forEach((index, row) => {
    let sum = nth(right, index);
    for (let k = 0; k < row; k++) sum -= entry(row, k) * nth(y, k);
    y[row] = sum / entry(row, row);
  });
  const x = new Float64Array(m);
  for (let row = m - 1; row >= 0; row--) {
    let sum = nth(y, row);
    for (let k = row + 1; k < m; k++) sum -= entry(k, row) * nth(x, k);
    x[row] = sum / entry(row, row);
  }
  return x;
}

/** The unknowns in `set` set to the unconstrained solution there, the rest 0. */
function onSet(normal: Float64Array, right: Float64Array, set: readonly number[]): Float64Array {
  const full = new Float64Array(right.length);
  solveOn(normal, right, set).forEach((value, index) => {
    full[nth(set, index)] = value;
  });
  return full;
}

/** Steps from `x` towards `s` as far as all of `set` stays positive; drops those reaching 0. */
function stepBack(x: Float64Array, s: Float64Array, set: number[]): number[] {
  let alpha = 1;
  for (const i of set) {
    const to = nth(s, i);
    const from = nth(x, i);
    if (to <= 0) alpha = Math.min(alpha, from / (from - to));
  }
  for (const i of set) x[i] = nth(x, i) + alpha * (nth(s, i) - nth(x, i));
  return set.filter((i) => nth(x, i) > 1e-14);
}

/**
 * Solves `normal · x = right` for x ≥ 0 in the least-squares sense (`normal` is n×n, row by
 * row: AᵀA for samples A, `right` Aᵀb): Lawson and Hanson's active set, in Bro and De Jong's
 * form for the normal equations.
 */
export function nonNegative(normal: Float64Array, right: Float64Array): Float64Array {
  // Each unknown rescaled so its column has unit length: the Gaussians' sizes differ by
  // thousands of times, which would otherwise swamp the solve.
  const n = right.length;
  const unit = Float64Array.from(right, (_, i) => {
    const diagonal = nth(normal, i * n + i);
    return diagonal > 0 ? 1 / Math.sqrt(diagonal) : 0;
  });
  const scaledNormal = Float64Array.from(
    normal,
    (value, at) => value * nth(unit, Math.floor(at / n)) * nth(unit, at % n),
  );
  const scaledRight = Float64Array.from(right, (value, i) => value * nth(unit, i));
  return activeSet(scaledNormal, scaledRight).map((value, i) => value * nth(unit, i));
}

/** The unknown to let in next: outside `set`, not `blocked`, the gradient `w` largest there
 * and above `tolerance`; −1 for none. */
function entering(
  w: Float64Array,
  set: readonly number[],
  blocked: ReadonlySet<number>,
  tolerance: number,
): number {
  let best = -1;
  let most = tolerance;
  w.forEach((value, i) => {
    if (value > most && !set.includes(i) && !blocked.has(i)) {
      best = i;
      most = value;
    }
  });
  return best;
}

function activeSet(normal: Float64Array, right: Float64Array): Float64Array {
  const n = right.length;
  let x: Float64Array = new Float64Array(n);
  let set: number[] = [];
  const gradient = (): Float64Array =>
    Float64Array.from(right, (value, i) => {
      let sum = value;
      for (const j of set) sum -= nth(normal, i * n + j) * nth(x, j);
      return sum;
    });
  let scale = 0;
  for (const value of right) scale = Math.max(scale, Math.abs(value));
  const tolerance = 1e-10 * scale;
  // Unknowns that went straight back out when let in, until the set next changes: near-twin
  // Gaussians would otherwise be let in and thrown out for ever.
  let blocked = new Set<number>();
  for (let iteration = 0; iteration < 4 * n; iteration++) {
    const best = entering(gradient(), set, blocked, tolerance);
    if (best < 0) break;
    const before = set;
    set = [...set, best];
    let s = onSet(normal, right, set);
    for (let inner = 0; inner < n && set.some((i) => nth(s, i) <= 0); inner++) {
      set = stepBack(x, s, set);
      s = onSet(normal, right, set);
    }
    if (set.length === before.length && set.every((i) => before.includes(i))) blocked.add(best);
    else blocked = new Set();
    x = s;
  }
  return x;
}

/** A point of light on the sky to fit: kpc `along` the body's long axis and `across` it, its
 * light in each channel, and how much it counts. */
export interface Sample {
  readonly along: number;
  readonly across: number;
  readonly light: Triple;
  readonly weight: number;
}

/** The normal equations of the samples, for basis functions `basis` (one value a sample each):
 * AᵀWA and AᵀW·light for each channel. */
function normalEquations(
  samples: readonly Sample[],
  basis: (sample: Sample, into: Float64Array) => void,
  n: number,
) {
  const normal = new Float64Array(n * n);
  const right = [new Float64Array(n), new Float64Array(n), new Float64Array(n)];
  const row = new Float64Array(n);
  for (const sample of samples) {
    basis(sample, row);
    const w2 = sample.weight * sample.weight;
    for (let i = 0; i < n; i++) {
      const value = nth(row, i) * w2;
      if (value === 0) continue;
      for (let j = i; j < n; j++) normal[i * n + j] = nth(normal, i * n + j) + value * nth(row, j);
      right.forEach((channel, c) => {
        channel[i] = nth(channel, i) + value * nth(sample.light, c);
      });
    }
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < i; j++) normal[i * n + j] = nth(normal, j * n + i);
  return { normal, right };
}

/**
 * The Gaussians, of the widths `sigmas` and flattenings `qs` in space, whose light seen
 * `inclination` from their axis best matches the samples, none of it negative.
 */
export function fitGaussians(
  samples: readonly Sample[],
  sigmas: readonly number[],
  qs: readonly number[],
  inclination: number,
): Gaussian[] {
  const shapes = sigmas.flatMap((sigma) =>
    qs.map((q) => ({ sigma, q, seen: seenFlattening(q, inclination) })),
  );
  const { normal, right } = normalEquations(
    samples,
    ({ along, across }, row) => {
      shapes.forEach(({ sigma, seen }, index) => {
        const r2 = along * along + (across * across) / (seen * seen);
        row[index] = Math.exp(-r2 / (2 * sigma * sigma));
      });
    },
    shapes.length,
  );
  const peaks = right.map((channel) => nonNegative(normal, channel));
  return shapes.flatMap(({ sigma, q, seen }, index) => {
    // A peak brightness on the sky, turned into the Gaussian's whole light.
    const area = 2 * Math.PI * sigma * sigma * seen;
    const light = peaks.map((peak) => nth(peak, index) * area) as unknown as Triple;
    return light.some((value) => value > 0) ? [{ light, sigma, q }] : [];
  });
}

/** The Sérsic profile's b for index `n` (Ciotti & Bertin 1999's series), so that `re` holds
 * half its light. */
function sersicB(n: number): number {
  return 2 * n - 1 / 3 + 4 / (405 * n) + 46 / (25515 * n * n);
}

/**
 * A Sérsic profile of index `n` and half-light radius `re` (kpc), seen face on, as Gaussians
 * flattened to `q` in space: its brightness 1 at `re`, matched to 2% from a fiftieth of `re`
 * to six times it.
 */
export function sersicGaussians(n: number, re: number, q: number, count = 28): Gaussian[] {
  const b = sersicB(n);
  const samples: Sample[] = widths(re / 50, 6 * re, 120).map((radius) => {
    const value = Math.exp(-b * ((radius / re) ** (1 / n) - 1));
    return { along: radius, across: 0, light: [value, value, value], weight: 1 / value };
  });
  return fitGaussians(samples, widths(re / 100, 8 * re, count), [q], 0);
}

/** The Gaussians with their light scaled, channel by channel, by `by`. */
export function scaled(gaussians: readonly Gaussian[], by: Triple): Gaussian[] {
  return gaussians.map(({ light, sigma, q }) => ({
    sigma,
    q,
    light: [light[0] * by[0], light[1] * by[1], light[2] * by[2]],
  }));
}
