/**
 * What the AADR gives of a person, in plain words (#2210, #2211): when they lived, who they were
 * and who their relatives were. Nothing is guessed: where the source does not say which of two
 * was the father, neither does this. Pure.
 */

import type { Person } from '../../data/genomePeople';

/** Years as the calendar has them, BCE negative (there is no year zero). */
interface Span {
  readonly from: number;
  readonly to: number;
}

const RANGE =
  /^(\d+)\s*(?:cal\s?)?(BCE|CE)?\s*(?:[-–]\s*(\d+)\s*(?:cal\s?)?(BCE|CE))?(?=$|[\s([±])/;

/** The years of a date as the AADR writes it, or null for one written another way. */
export function spanOf(date: string | null): Span | null {
  const [, first, firstEra, last, lastEra] = RANGE.exec(date ?? '') ?? [];
  const era = firstEra ?? lastEra;
  if (first === undefined || era === undefined) return null;
  const year = (digits: string, of: string) => (of === 'BCE' ? -Number(digits) : Number(digits));
  const from = year(first, era);
  const to = last === undefined ? from : year(last, lastEra ?? era);
  return from <= to ? { from, to } : null;
}

/** "1800–1900 CE", "100 BCE–50 CE", "500 BCE". */
export function spanText({ from, to }: Span): string {
  const era = (year: number) => (year < 0 ? 'BCE' : 'CE');
  const digits = (year: number) => String(Math.abs(year));
  if (from === to) return `${digits(from)} ${era(from)}`;
  return era(from) === era(to)
    ? `${digits(from)}–${digits(to)} ${era(to)}`
    : `${digits(from)} ${era(from)}–${digits(to)} ${era(to)}`;
}

/** From the earliest any of them may have lived to the latest; null where none is dated so. */
export function peopleSpan(people: readonly Person[]): Span | null {
  const spans = people.flatMap((person) => spanOf(person[3]) ?? []);
  if (spans.length === 0) return null;
  return {
    from: Math.min(...spans.map((span) => span.from)),
    to: Math.max(...spans.map((span) => span.to)),
  };
}

/** Whether the bones are a child's: the AADR's "subadult", but not its adolescents. */
function stage(age: string | null): 'infant' | 'child' | 'adolescent' | 'adult' | null {
  if (age === null) return null;
  if (age.includes('infant')) return 'infant';
  if (age.includes('adolescent')) return 'adolescent';
  if (age.includes('juvenile') || age.startsWith('subadult')) return 'child';
  return age.startsWith('adult') ? 'adult' : null;
}

const WHO = {
  female: { infant: 'Baby girl', child: 'Girl', adolescent: 'Teenage girl', adult: 'Woman' },
  male: { infant: 'Baby boy', child: 'Boy', adolescent: 'Teenage boy', adult: 'Man' },
  none: { infant: 'Infant', child: 'Child', adolescent: 'Teenager', adult: 'Adult' },
} as const;

/** "Woman", "Boy"; "Female" or "Male" where the source gives no age: it may have been a child. */
export function whoText(person: Person): string {
  const [sex, age] = [person[5], stage(person[14])];
  if (age !== null) return WHO[sex ?? 'none'][age];
  return sex === null ? 'Person' : sex === 'female' ? 'Female' : 'Male';
}

/** "about 20–49 years old", where the bones say. */
export function ageText(person: Person): string | null {
  const years = /(\d+)(?:-(\d+)|(\+))? yrs/.exec(person[14] ?? '');
  if (years === null) return null;
  const [, from = '', to, over] = years;
  if (over !== undefined) return `over ${from} years old`;
  return `about ${to === undefined ? from : `${from}–${to}`} years old`;
}

export interface Relative {
  /** "Mother of", "Brothers, with". */
  readonly how: string;
  /** The relative's lab ID. */
  readonly id: string;
}

/** The AADR's word for two people, said of one of them: by their sex where that settles it. */
function howRelated(relation: string, sex: Person[5]): string {
  const pair = relation.toLowerCase();
  const has = (...names: readonly string[]) => names.every((name) => pair.includes(name));
  if (has('mother', 'son'))
    return sex === 'female' ? 'Mother of' : sex === 'male' ? 'Son of' : 'Mother and son, with';
  if (has('father', 'daughter'))
    return sex === 'male'
      ? 'Father of'
      : sex === 'female'
        ? 'Daughter of'
        : 'Father and daughter, with';
  if (has('father', 'son')) return 'Father and son, with';
  if (has('mother', 'daughter')) return 'Mother and daughter, with';
  if (pair === 'parent-offspring') return 'Parent and child, with';
  if (pair.startsWith('brother')) return 'Brother of';
  if (pair === 'sisters') return 'Sister of';
  if (pair === 'siblings')
    return sex === 'female' ? 'Sister of' : sex === 'male' ? 'Brother of' : 'Brother or sister of';
  return 'Parent, child, brother or sister of';
}

/** A person's closest relatives by name, and how many more were found. */
export function relativesOf(person: Person): {
  readonly close: readonly Relative[];
  readonly more: number;
} {
  const close: Relative[] = [];
  let more = 0;
  for (const part of person[11]?.split('; ') ?? []) {
    const others = /^(\d+) (?:more )?relatives?\b/.exec(part)?.[1];
    if (others !== undefined) {
      more += Number(others);
      continue;
    }
    const at = part.lastIndexOf(' ');
    if (at > 0)
      close.push({ how: howRelated(part.slice(0, at), person[5]), id: part.slice(at + 1) });
  }
  return { close, more };
}

/** "1 person", "4 people". */
export function peopleCount(count: number): string {
  return `${count.toLocaleString('en')} ${count === 1 ? 'person' : 'people'}`;
}

/** A sentence on who they were: "3 female and 1 male, by their DNA. 2 have relatives here." */
export function whoTheyWere(people: readonly Person[]): string {
  const of = (sex: Person[5]) => people.filter((person) => person[5] === sex).length;
  const [female, male, untold] = [of('female'), of('male'), of(null)];
  const sexes = [
    ...(female > 0 ? [`${String(female)} female`] : []),
    ...(male > 0 ? [`${String(male)} male`] : []),
  ].join(' and ');
  const related = people.filter((person) => person[11] !== null).length;
  return [
    sexes === ''
      ? 'The source does not say whether they were female or male.'
      : `${sexes}, by their DNA${untold > 0 ? `; ${String(untold)} could not be told` : ''}.`,
    related > 0
      ? `Relatives have been found for ${related === people.length && related > 1 ? 'all of them' : peopleCount(related)}.`
      : null,
  ]
    .filter((sentence) => sentence !== null)
    .join(' ');
}

/** A reference local to this regional card, shared with its dating steps. */
export function personLabel(index: number): string {
  return `Person ${String(index + 1)}`;
}
