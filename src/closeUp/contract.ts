/**
 * How each part of a body in space is known (#2035, epic #2034): the one vocabulary a close-up
 * reads, so the reader can always tell what was measured from what is drawn for looks.
 *
 * A body is described by its parts (its surface, its shape, its place…), and each part says how
 * it is known, firmest first:
 *
 * - Seen: imaged, or measured directly, Doppler shifts included.
 * - Worked out: fitted to measurements, with a stated error.
 * - Modelled: computed from physics, never seen.
 * - Imagined: creative licence, for looks only; its note says why it is drawn so.
 *
 * `bodyProblems` holds the rules. Each feature that describes bodies runs it over every one in
 * its tests, so a part cannot come in ungraded or unsourced.
 *
 * Pure: no DOM.
 */

import { citeHref, citedIds } from '../sources/cite';
import type { SourceId } from '../sources/registry';

/** Firmest first. */
export const GRADES = ['seen', 'workedOut', 'modelled', 'imagined'] as const;

export type Grade = (typeof GRADES)[number];

/** As the reader will read them (the names are open in #2034). */
export const GRADE_LABELS: Readonly<Record<Grade, string>> = {
  seen: 'Seen',
  workedOut: 'Worked out',
  modelled: 'Modelled',
  imagined: 'Imagined',
};

/** What each grade means, as the reader is told it. */
export const GRADE_MEANINGS: Readonly<Record<Grade, string>> = {
  seen: 'imaged, or measured directly.',
  workedOut: 'fitted to measurements, with a stated error.',
  modelled: 'computed from physics, never seen.',
  imagined: 'drawn for looks only.',
};

/** Which part of a body: what it looks like, its form, how big, where, which way it faces… */
export type PartName =
  'surface' | 'shape' | 'size' | 'place' | 'orientation' | 'motion' | 'activity' | 'interior';

/** Each part as the reader will read it: what it is of the body, in a word or two. */
export const PART_LABELS: Readonly<Record<PartName, string>> = {
  surface: 'Look',
  shape: 'Shape',
  size: 'Size',
  place: 'Distance',
  orientation: 'Angle',
  motion: 'Motion',
  activity: 'Activity',
  interior: 'Inside',
};

export interface Part {
  readonly part: PartName;
  /** Which piece of the body, where it has more than one of a part: "the quasar behind it". */
  readonly of?: string;
  readonly grade: Grade;
  /**
   * What it is and how it is known, in the site's words, citing `[Label](sourceId)`; for an
   * Imagined part, why it is drawn so.
   */
  readonly note: string;
  /** The sources it rests on beyond those its words cite. */
  readonly sources: readonly SourceId[];
  /** How far off a Worked-out part may be, in words, citing as the note does. */
  readonly error?: string;
}

export interface BodyModel {
  /** As the body's selection names it: `famous-stephans-quintet`, `galaxy-m31`. */
  readonly id: string;
  readonly name: string;
  readonly parts: readonly Part[];
}

/** Every source a part rests on: listed, or cited in its note or its error. */
export function partSources(part: Part): string[] {
  return [...new Set([...part.sources, ...citedIds(part.note), ...citedIds(part.error ?? '')])];
}

/** What is wrong with one part, in words. */
function partProblems(part: Part): string[] {
  const name = part.of === undefined ? part.part : `${part.part} of ${part.of}`;
  if (!(GRADES as readonly string[]).includes(part.grade)) return [`${name}: no grade`];
  const label = GRADE_LABELS[part.grade];
  const problems: string[] = [];
  if (part.note.trim() === '') {
    problems.push(
      part.grade === 'imagined'
        ? `${name}: Imagined without saying why`
        : `${name}: ${label} without saying how`,
    );
  }
  const sources = partSources(part);
  if (part.grade !== 'imagined' && sources.length === 0) {
    problems.push(`${name}: ${label} on no source`);
  }
  for (const id of sources) {
    if (citeHref(id) === null) problems.push(`${name}: no source "${id}" in the registry`);
  }
  if (part.grade === 'workedOut' && (part.error ?? '').trim() === '') {
    problems.push(`${name}: Worked out with no error stated`);
  }
  return problems;
}

/** What breaks the rules, in words: none when the body is described as it should be. */
export function bodyProblems(body: BodyModel): string[] {
  const problems = body.parts.flatMap(partProblems);
  if (!body.parts.some((part) => part.part === 'shape')) problems.push('no shape part');
  const seen = new Set<string>();
  for (const part of body.parts) {
    const key = `${part.part} of ${part.of ?? 'it'}`;
    if (seen.has(key)) problems.push(`${key}: described twice`);
    seen.add(key);
  }
  return problems.map((problem) => `${body.name}: ${problem}`);
}
