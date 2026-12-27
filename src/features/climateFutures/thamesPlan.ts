/**
 * One city's plan (#2060): what London and the Thames Estuary mean to raise, by when, and what
 * would still flood. The first documented case of adapting, beside the paths that cut emissions.
 */

import type { ScenarioId } from '../../data/warmingTypes';
import { citedParagraph, citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { SeaLevels } from './seaLevel';
import { LONGEST, rises, standings, STEPS, unraised, type Rise } from './thamesModel';
import type { ThamesAsks } from './thamesGlobe';
import { thamesWhere, type WhereView } from './thamesWhere';
import './thamesPlan.css';

export interface ThamesView {
  readonly year: number;
  /** The path picked, and the one beside it, if any. */
  readonly paths: readonly ScenarioId[];
  readonly sea: SeaLevels | null;
  readonly seaFailed: boolean;
  readonly where: WhereView;
}

/** The time bar's last year: a later step is told, not jumped to. */
const BAR_ENDS = 2100;
const WORDS = { due: 'Due by now', next: 'Next', later: '' };

function steps(jump: (year: number) => void) {
  const rows = STEPS.map((step) => {
    const mark = element('small');
    const head = [element('strong', {}, String(step.year)), mark];
    const name =
      step.year > BAR_ENDS
        ? element('div', { class: 'thames-year' }, ...head)
        : element('button', { type: 'button', class: 'thames-year' }, ...head);
    name.addEventListener('click', () => {
      if (step.year <= BAR_ENDS) jump(step.year);
    });
    return { mark, root: element('li', {}, name, element('p', {}, step.what)) };
  });
  return {
    root: element('ol', { class: 'thames-steps' }, ...rows.map((row) => row.root)),
    update(year: number) {
      standings(year).forEach(({ standing }, i) => {
        const row = rows[i];
        if (!row) return;
        row.root.dataset['standing'] = standing;
        row.mark.textContent = WORDS[standing];
      });
    },
  };
}

const part = (cm: number): string => `${((100 * cm) / LONGEST).toFixed(1)}%`;

function bar({ name, cm, range, shown }: Rise): HTMLElement {
  const fill = element('span', { class: 'thames-fill' });
  fill.style.width = part(cm);
  const track = element('span', { class: 'thames-track', 'aria-hidden': 'true' }, fill);
  if (range !== null) {
    const spread = element('span', { class: 'thames-range' });
    spread.style.left = part(range[0]);
    spread.style.width = part(range[1] - range[0]);
    track.append(spread);
  }
  const value = element('strong', {}, `${String(cm)} cm`);
  const row = element('li', {}, element('span', {}, name), track, value);
  if (range !== null)
    row.append(element('small', {}, `likely ${String(range[0])} to ${String(range[1])}`));
  row.classList.toggle('is-shown', shown);
  row.classList.toggle('is-plan', range === null);
  return row;
}

/** What the plan prepares for beside the paths: the cut in emissions, and the walls. */
function sea() {
  const bars = element('ul', { class: 'thames-rises' });
  const status = element('p', { class: 'climate-fine', role: 'status' });
  return {
    nodes: [
      element('h3', {}, 'How much sea it prepares for by 2100'),
      bars,
      status,
      citedParagraph(
        'The plan takes the highest of the UK’s 2018 scenarios. Cutting emissions slows the sea; the walls deal with the rise that still comes. If the sea is slower or faster than planned, [the dates can move](te2100Review2026), but [the heights to build to stay the same](te2100Barrier).',
      ),
      element(
        'p',
        { class: 'climate-fine' },
        ...citedText(
          'Bars: the middle estimate, with the likely range as a line, at the nearest [IPCC](garner2021) sea point to the river’s mouth. The plan counts from [1981–2000](te2100Review2026) and the paths from 1995–2014, so they are close but not exactly alike.',
        ),
      ),
    ],
    update(view: ThamesView) {
      bars.replaceChildren(...rises(view.sea, view.paths).map(bar));
      status.textContent =
        view.sea !== null
          ? ''
          : view.seaFailed
            ? 'Could not load the paths’ sea levels.'
            : 'Loading the paths’ sea levels…';
    },
  };
}

function more(title: string, ...given: (Node | string)[]): HTMLElement {
  return element('details', {}, element('summary', {}, title), ...given);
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

export function thamesPlan(
  jump: (year: number) => void,
  go: ThamesAsks['go'],
  /** Follow the plan one step at a time, on the estuary (#2395). */
  play: () => void,
): {
  readonly root: HTMLElement;
  update(view: ThamesView): void;
} {
  const due = steps(jump);
  const rise = sea();
  const where = thamesWhere(go);
  const heading = element('h3');
  const without = element('p');
  const follow = element(
    'button',
    { type: 'button', class: 'climate-pick thames-see thames-play' },
    `Play the plan’s ${String(STEPS.length)} steps on the estuary`,
  );
  follow.addEventListener('click', play);
  const root = element(
    'section',
    { class: 'thames-plan', 'aria-label': 'London’s plan for a rising sea' },
    // First, so the estuary can be on the globe while its plan is read: a step at a time, or
    // with all of it here.
    follow,
    where.see,
    citedParagraph(
      'Walls and a great barrier keep the tide out of London, but they were built for a lower sea. This is [the plan to adapt them](te2100Barrier), with its own dates. Tap a year to go there.',
    ),
    due.root,
    heading,
    without,
    ...where.nodes,
    ...rise.nodes,
    options(),
    limits(),
    money(),
    checks(),
    element(
      'p',
      { class: 'climate-fine' },
      'One estuary’s plan, by England’s Environment Agency. It cannot tell the risk to a home or a street, and another city’s choices would differ.',
    ),
  );
  return {
    root,
    update(view) {
      due.update(view.year);
      heading.textContent = `If nothing were raised, by ${String(view.year)}`;
      without.textContent = unraised(view.year);
      rise.update(view);
      where.update(view.where);
    },
  };
}
