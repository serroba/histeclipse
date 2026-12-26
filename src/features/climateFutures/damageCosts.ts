/**
 * What the changes could cost (#2060): why no single figure is given for the world, and what to
 * ask of one met elsewhere. Money of a later year is counted for less, by a rate that is chosen.
 */

import { PRESENT_YEAR } from '../../time/present';
import { citedParagraph, citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import './damageCosts.css';

/** Yearly rates to set side by side: the UK Treasury's 3%, with a lower and a higher one. */
const RATES = [1, 3, 5] as const;

/** What `amount` in `years` counts for today, at `rate` percent a year. */
export function countedToday(amount: number, rate: number, years: number): number {
  return amount / (1 + rate / 100) ** Math.max(0, years);
}

/** The same harm at each rate, by the bar's year. */
function discounting() {
  const title = element('h3');
  const rows = RATES.map((rate) => {
    const fill = element('span');
    const value = element('strong');
    const row = element(
      'li',
      {},
      element('span', {}, `At ${String(rate)}% a year`),
      element('span', { class: 'cost-track', 'aria-hidden': 'true' }, fill),
      value,
    );
    return { rate, fill, value, row };
  });
  return {
    nodes: [title, element('ul', { class: 'cost-rates' }, ...rows.map(({ row }) => row))],
    update(year: number) {
      title.textContent = `£100 of harm in ${String(year)}, as counted today`;
      for (const { rate, fill, value } of rows) {
        const counted = countedToday(100, rate, year - PRESENT_YEAR);
        fill.style.width = `${counted.toFixed(1)}%`;
        value.textContent = `£${String(Math.round(counted))}`;
      }
    },
  };
}

const QUESTIONS = [
  [
    'Less than what?',
    'Mostly, less than in a world that warms no further, not less than today. An economy can lose 10% that way and still grow.',
  ],
  [
    'In whose prices?',
    'Prices rise, so a sum needs its year. Without one, two sums cannot be set side by side.',
  ],
  [
    'In what kind of world?',
    'How many people there are, how rich they are and how well they adapt are assumed, and change the answer.',
  ],
  [
    'What is left out?',
    'Many count only what is bought and sold. Lives, health and wildlife can be missing, or given a price that others would dispute.',
  ],
] as const;

export function damageCosts(): { readonly root: HTMLElement; update(year: number): void } {
  const later = discounting();
  const root = element(
    'div',
    { class: 'damage-costs' },
    citedParagraph(
      'No single figure is given here, because the evidence does not support one. The IPCC found the estimates too far apart, and the methods too different to compare, to give [a reliable range for the world](ipccWg2Spm) (high confidence).',
    ),
    element('h3', {}, 'What it could say'),
    element(
      'ul',
      { class: 'cost-known' },
      ...[
        'Losses rise faster as the world warms (high confidence).',
        'They are lower at 1.5°C than at 3°C or more (high confidence).',
        'Poorer countries often lose a larger share of each person’s income (high confidence).',
        'They could be higher than was thought in 2014 (low confidence).',
      ].map((said) => element('li', {}, said)),
    ),
    element('h3', {}, 'What to ask of a figure you meet'),
    element(
      'dl',
      {},
      ...QUESTIONS.flatMap(([ask, answer]) => [element('dt', {}, ask), element('dd', {}, answer)]),
    ),
    ...later.nodes,
    citedParagraph(
      'Harm in a later year is often counted for less than the same harm today. This is called discounting. How much less is a choice, not a finding about the climate: the UK government takes [3% a year for 30 years, then less](greenBook2026).',
    ),
    element('h3', {}, 'A figure you may have met'),
    citedParagraph(
      'A 2024 study said the world’s income would be 19% lower by about 2050 than without climate change. Its authors [withdrew it in December 2025](kotz2025Retraction), after others found faults in one country’s data and in how sure it claimed to be. They mean to submit it again.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      ...citedText(
        'The bars only do the sum, at the same rate every year. They are not an estimate of harm. The other subjects here say what changes, such as crops or days of heat. Only Heat and work puts a sum on it, for that one harm.',
      ),
    ),
  );
  return {
    root,
    update(year) {
      later.update(year);
    },
  };
}
