/**
 * Distances for a present-day observer in the provider's flat ΛCDM approximation.
 * scripts/expansion.py tabulates cosmic and conformal time from last scattering.
 * At c = 1 Gly/Gyr a conformal time interval gives a comoving distance in Gly.
 */
import table from './expansion-v1.json' with { type: 'json' };

const rows = table.rows as [age: number, scale: number, conformal: number][];

function sample(index: number) {
  const row = rows[index];
  if (!row) throw new RangeError('Missing expansion sample');
  return row;
}

/** Ages in billion years. HORIZON is today's particle horizon radius in billion light-years. */
export const [CMB_AGE] = sample(0);
export const [TODAY, , HORIZON] = sample(rows.length - 1);

interface Expansion {
  /** Scale factor relative to today. */
  readonly scale: number;
  /** Proper radius of the particle horizon at this age. */
  readonly horizon: number;
  /** Proper distance then to a photon arriving here today. */
  readonly light: number;
  /** Present-day distance to the region that photon crossed then. */
  readonly comoving: number;
}

/** Clamp to the observable light journey. Interpolate time before forming distances. */
export function expansionAt(ageGyr: number): Expansion {
  const age = Number.isNaN(ageGyr) ? TODAY : Math.max(CMB_AGE, Math.min(TODAY, ageGyr));
  let low = 0;
  let high = rows.length - 1;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (sample(mid)[0] <= age) low = mid;
    else high = mid;
  }
  const [t0, a0, eta0] = sample(low);
  const [t1, a1, eta1] = sample(high);
  const fraction = (age - t0) / (t1 - t0);
  const scale = a0 + fraction * (a1 - a0);
  const conformal = eta0 + fraction * (eta1 - eta0);
  const comoving = HORIZON - conformal;
  return { scale, horizon: scale * conformal, light: scale * comoving, comoving };
}

/** Invert the same scale-factor table for a measured redshift. Distance today in Gly. */
export function comovingDistance(z: number): number {
  if (!(z >= 0 && z <= table.lastScatteringZ))
    throw new RangeError('Redshift outside the expansion table');
  const a = 1 / (1 + z);
  // Lower bound by scale factor. A volume view can convert thousands of
  // measured redshifts at once, most near the end of the table.
  let low = 0;
  let i = rows.length - 1;
  while (low < i) {
    const mid = Math.floor((low + i) / 2);
    if (sample(mid)[1] < a) low = mid + 1;
    else i = mid;
  }
  if (i === 0) return HORIZON - sample(0)[2];
  const [, a0, t0] = sample(i - 1);
  const [, a1, t1] = sample(i);
  return HORIZON - (t0 + ((t1 - t0) * (a - a0)) / (a1 - a0));
}

/** The age, billion years, at which the universe had stretched to `scale` of today's size. */
export function ageAtScale(scale: number): number {
  if (!(scale > 0)) throw new RangeError('Scale factor must be positive');
  let high = rows.length - 1;
  if (scale >= sample(high)[1]) return TODAY;
  if (scale <= sample(0)[1]) return CMB_AGE;
  let low = 0;
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);
    if (sample(mid)[1] <= scale) low = mid;
    else high = mid;
  }
  const [t0, a0] = sample(low);
  const [t1, a1] = sample(high);
  return t0 + ((t1 - t0) * (scale - a0)) / (a1 - a0);
}

/** Today's expansion rate, km/s per megaparsec, as the table was made with. */
export const H0 = table.h0KmPerSecPerMpc;

const MLY_PER_MPC = 3.261_563_777;

/** A size printed in megaparsecs over h (h = H0 / 100), in millions of light-years at this site's
 * expansion rate. */
export function mlyFromMpcOverH(mpcOverH: number): number {
  return (mpcOverH / (H0 / 100)) * MLY_PER_MPC;
}

/** Today's matter and radiation densities, as fractions of the critical density. */
export const OMEGA_MATTER = table.omegaMatter;
export const OMEGA_RADIATION = table.omegaRadiation;
export const LAST_SCATTERING_Z = table.lastScatteringZ;
