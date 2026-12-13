/**
 * A radiocarbon measurement as the Allen Ancient DNA Resource writes it in a person's date
 * (#1655): "657-777 calCE (1295±32 BP, Ua-50747)". The radiocarbon age and its error; what the
 * date says of the sample after it, as given (mostly the labs' codes, written many ways); the
 * percent modern carbon where a lab gives it; whether the age pools several measurements
 * ("R_Combine"); and whether its study calibrated it on the marine curve, which the site does not
 * hold. Pure.
 */

import { fractionLeft } from './radiocarbon';

export interface Measured {
  /** The conventional radiocarbon age, years BP, and its 1σ. */
  readonly age: number;
  readonly error: number;
  /** What follows the age, as given: "Ua-50747", "MAMS-40602/Otago-590"; null with nothing. */
  readonly sample: string | null;
  /** Percent modern carbon and its 1σ, where the lab gives it. */
  readonly pmc: { readonly value: number; readonly error: number } | null;
  /** The age pools several measurements of the person (the AADR's "R_Combine"). */
  readonly pooled: boolean;
  /** Its study calibrated it on the marine curve, not the air's. */
  readonly marine: boolean;
}

/** The first bracket with an age in it: "(2125±35 BP, Poz-98257)" or "(3625±20 BP; UCIAMS-259738)". */
const MEASUREMENT = /\((\d{1,3}(?:,\d{3})+|\d+)\s*±\s*(\d+)\s*BP\b([^)]*)\)?/u;
const PMC = /^(\d+(?:\.\d+)?)\s*±\s*(\d+(?:\.\d+)?)\s*pMC$/iu;
const POOLED = /\bR_combine\b/iu;
const MARINE = /\bmarine\b/iu;

/** The measurement in a person's date, or null where it gives none. */
export function measuredIn(date: string | null): Measured | null {
  if (date === null) return null;
  const match = MEASUREMENT.exec(date);
  if (match === null) return null;
  // Only the pooled measurements, not what they pool to: none of them is the person's age.
  const pooledAt = POOLED.exec(date)?.index;
  if (pooledAt !== undefined && pooledAt < match.index) return null;
  const [, age = '', error = '', rest = ''] = match;
  const parts = rest
    .split(/[,;]/u)
    .map((part) => part.trim())
    .filter((part) => part !== '');
  const pmcMatch = parts.map((part) => PMC.exec(part)).find((found) => found !== null);
  const sample = parts.filter((part) => !PMC.test(part) && !MARINE.test(part)).join(', ');
  return {
    age: Number(age.replaceAll(',', '')),
    error: Number(error),
    sample: sample === '' ? null : sample,
    pmc: pmcMatch === undefined ? null : { value: Number(pmcMatch[1]), error: Number(pmcMatch[2]) },
    pooled: POOLED.test(date),
    marine: parts.some((part) => MARINE.test(part)),
  };
}

/** The carbon-14 left, as a whole percentage of the modern standard's. */
export function percentLeft(measured: Measured): number {
  return Math.round(fractionLeft(measured.age) * 100);
}

/** A measurement in words: "1,295 ± 32 radiocarbon years (Ua-50747): about 85% of its carbon-14 left". */
export function measuredText(measured: Measured): string {
  const sample = measured.sample === null ? '' : ` (${measured.sample})`;
  const pooled = measured.pooled ? ', pooled from several measurements' : '';
  const left =
    measured.pmc === null
      ? `about ${String(percentLeft(measured))}% of its carbon-14 left`
      : `${String(measured.pmc.value)} ± ${String(measured.pmc.error)}% of modern carbon measured`;
  const marine = measured.marine ? '; calibrated by its study on the marine curve' : '';
  return `${measured.age.toLocaleString('en')} ± ${String(measured.error)} radiocarbon years${sample}${pooled}: ${left}${marine}`;
}
