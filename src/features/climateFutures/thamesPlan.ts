/**
 * One city's plan (#2060): what London and the Thames Estuary mean to raise, by when, and what
 * would still flood. The first documented case of adapting, beside the paths that cut emissions.
 */

import type { ScenarioId } from '../../data/warmingTypes';
import { citedParagraph, citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import type { SeaLevels } from './seaLevel';
import { riseBar } from './riseBar';
import { planQuestions } from './planQuestions';
import { rises, standings, STEPS, unraised } from './thamesModel';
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
          'Bars show the middle estimate and lines show the [likely range](foxKemper2021) at the nearest [IPCC](garner2021) sea point to the river’s mouth. The plan counts from [1981–2000](te2100Review2026) and the paths from 1995–2014, so they are close but not exactly alike.',
        ),
      ),
    ],
    update(view: ThamesView) {
      bars.replaceChildren(...rises(view.sea, view.paths).map(riseBar));
      status.textContent =
        view.sea !== null
          ? ''
          : view.seaFailed
            ? 'Could not load the paths’ sea levels.'
            : 'Loading the paths’ sea levels…';
    },
  };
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
    ...planQuestions(),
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
