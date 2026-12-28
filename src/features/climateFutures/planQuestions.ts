/**
 * What else is asked of London's plan (#2060): what could replace the barrier, what stays at
 * risk, what it costs, and whether it is on track. Each a row that opens, in the whole plan and,
 * one level down, under a step followed on the estuary (#2398).
 */

import { citedParagraph, citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import './planQuestions.css';

function more(title: string, ...given: (Node | string)[]): HTMLElement {
  return element('details', { class: 'plan-question' }, element('summary', {}, title), ...given);
}

function terms(rows: readonly (readonly [name: string, what: string])[]): HTMLElement {
  return element(
    'dl',
    {},
    ...rows.flatMap(([name, what]) => [
      element('dt', {}, name),
      element('dd', {}, ...citedText(what)),
    ]),
  );
}

function options(): HTMLElement {
  return more(
    'What could replace the barrier?',
    citedParagraph(
      'There are [seven options](te2100Barrier). For the four without locks, costs and benefits come out much the same, and [all stay open until 2040](te2100Updates). Design and building take many years, so the choice comes 30 years before it is needed.',
    ),
    terms([
      ['Make today’s barrier stronger', 'Stays where it is, and holds back higher storm tides.'],
      [
        'Let four marshes flood',
        'They take in storm water, so today’s barrier lasts longer before it is upgraded. Needs more reliable flood forecasts than there are now.',
      ],
      [
        'A new barrier downstream',
        'Two options, at Long Reach or at Gravesend Reach. Land has to be secured by 2050, where it is much in demand.',
      ],
      [
        'A barrier with locks',
        'Three options, at either place or at today’s barrier. Shuts out many ordinary high tides too, and ships pass through locks. Dearer, and harder on wildlife, water quality and shipping: not justified by today’s projections, but expected by 2120 whichever is chosen.',
      ],
    ]),
  );
}

function limits(): HTMLElement {
  return more(
    'What stays at risk?',
    citedParagraph(
      'In [some places flooding will become more frequent](te2100Barrier). These are mostly marshes in the outer estuary, where few buildings stand and higher walls are judged poor value. Main roads and railways there can still be protected.',
    ),
    citedParagraph(
      'Parts of west London will see more floods from the river itself once the barrier is no longer shut for them. Other measures are planned there.',
    ),
    citedParagraph('Nowhere is the risk zero: [no plan can stop every flood](te2100Why).'),
  );
}

function money(): HTMLElement {
  return more(
    'What does it cost?',
    terms([
      [
        'The plan',
        'About [£16.2 billion for 2023 to 2100](te2100Funding), some 50% more than estimated in 2012. Government grants will not cover it all.',
      ],
      [
        'What is behind the walls',
        '[1.51 million people, and homes worth £401 billion](te2100Review2026). That is what the homes are worth, not the damage avoided.',
      ],
    ]),
    element(
      'p',
      { class: 'climate-fine' },
      'The page gives no price year, so it is not clear how inflation is counted. Nor does it say whether later spending is counted for less than spending today, which economists call discounting. Don’t set this total against another project’s.',
    ),
  );
}

function checks(): HTMLElement {
  return more(
    'Is it on track?',
    citedParagraph('The plan is checked every five years. [In 2026](te2100Review2026):'),
    terms([
      ['The sea', 'Rose 4.1 mm a year from 1993 to 2024, the rate the plan expects.'],
      [
        'Flood forecasts',
        'Good to within 30 to 40 cm on average. They need to be within 20 cm by 2030 for the upstream dates to hold.',
      ],
      ['The barrier', 'Shut 211 times against floods from 1982 to 2025.'],
    ]),
  );
}

/** The four rows, shut; made anew for each place they are read in. */
export const planQuestions = (): readonly HTMLElement[] => [options(), limits(), money(), checks()];
