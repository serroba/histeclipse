/**
 * What is told of a telescope (#848), on the ground or in space: its facts in words, its links,
 * and why it is among the most significant.
 *
 * Pure: no DOM.
 */

import type { Telescope } from './telescopes';

export const BAND_WORDS: Readonly<Record<Telescope['bands'][number], string>> = {
  radio: 'radio',
  microwave: 'microwaves',
  infrared: 'infrared',
  optical: 'visible light',
  ultraviolet: 'ultraviolet',
  'x-ray': 'X-rays',
  gamma: 'gamma rays',
};

/** A date as its source gives it, in words: "1897", "February 1845", "21 May 1897". */
export function dateText(date: string): string {
  const [year, month, day] = date.split('-');
  const when = new Date(Date.UTC(Number(year), Number(month ?? 1) - 1, Number(day ?? 1)));
  // All after 1789 CE: a year alone, as the dates with a month read.
  if (month === undefined) return String(year);
  const options: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric', timeZone: 'UTC' };
  if (day !== undefined) options.day = 'numeric';
  return when.toLocaleDateString('en-GB', options);
}

/** Its end in words. */
function untilText(telescope: Telescope): string {
  const { until } = telescope;
  if (until === 'operating') return 'Still working';
  if (typeof until === 'object') {
    return until.construction === null
      ? 'Being built'
      : `Being built; first light expected ${dateText(until.construction)}`;
  }
  return dateText(until);
}

/** What is told of `telescope`: its facts and links, and why it is among the most significant. */
export function telescopeCard(telescope: Telescope): {
  readonly title: string;
  readonly facts: readonly (readonly [string, string])[];
  readonly links: readonly { readonly label: string; readonly href: string }[];
  readonly note: string;
} {
  const where: readonly (readonly [string, string])[] =
    telescope.kind === 'ground'
      ? [['Where', telescope.site.name]]
      : [
          [
            'Orbit',
            telescope.orbit === 'L2' ? 'about L2, 1.5 million km from Earth' : telescope.orbit,
          ],
        ];
  return {
    title: telescope.name,
    facts: [
      ['Sees', telescope.bands.map((band) => BAND_WORDS[band]).join(', ')],
      [
        'Size',
        telescope.size.note === '' ? `${String(telescope.size.metres)} m` : telescope.size.note,
      ],
      [telescope.kind === 'ground' ? 'First light' : 'Launched', dateText(telescope.from)],
      [telescope.kind === 'ground' ? 'Until' : 'Worked until', untilText(telescope)],
      ...where,
      ['Operated by', telescope.operators.join('; ')],
      ...telescope.results.map((result) => ['Known for', result] as const),
    ],
    links: telescope.links,
    note: telescope.why,
  };
}
