import { MILESTONES, type Estimate, type Milestone } from '../../deepTime/milestones';
import { formatRange } from '../../deepTime/milestoneText';
import { element } from '../../ui/dom';

interface EventDate {
  event: Milestone;
  estimate: Estimate;
}
const dates = MILESTONES.filter((m) => ['climate', 'continents', 'extinction'].includes(m.kind))
  .flatMap((event) => event.estimates.map((estimate) => ({ event, estimate })))
  .sort((a, b) => b.estimate.max - a.estimate.max);

/** Use individual estimates. Gaps between proposed dates aren't evidence of continuous change. */
export function earthEvents(
  at: number,
  youngest: number,
): { here: EventDate[]; next: EventDate | undefined } {
  const here: EventDate[] = [];
  for (const date of dates) {
    const { min, max } = date.estimate;
    if (max >= at && min <= at && !here.some((d) => d.event === date.event)) here.push(date);
  }
  const next = dates.find(
    (d) =>
      d.estimate.max < at && d.estimate.max >= youngest && !here.some((h) => h.event === d.event),
  );
  return { here, next };
}

function evidence({ event, estimate }: EventDate) {
  return element(
    'div',
    { class: 'earth-event' },
    element('strong', {}, event.title + ' · ' + formatRange(estimate.min, estimate.max)),
    element('p', {}, event.description),
    element(
      'details',
      {},
      element('summary', {}, 'Dating evidence'),
      estimate.label + ' · ',
      element(
        'a',
        { href: estimate.url, target: '_blank', rel: 'noopener noreferrer' },
        estimate.source,
      ),
    ),
  );
}

export function eventGuide(jump: (ma: number) => void): {
  root: HTMLElement;
  show: (at: number, youngest: number) => void;
  reset: () => void;
} {
  const root = element('div', { class: 'earth-guide' });
  let origin: number | undefined;
  function show(at: number, youngest: number) {
    const { here, next } = earthEvents(at, youngest);
    const nodes: HTMLElement[] = [];
    if (here.length)
      nodes.push(
        element('div', {}, element('h4', {}, 'Earth events at this age'), ...here.map(evidence)),
      );
    if (next) {
      const target = next.estimate.max;
      const go = element('button', { type: 'button' }, 'Jump to ' + formatRange(target, target));
      go.addEventListener('click', () => {
        origin ??= at;
        jump(target);
      });
      nodes.push(
        element(
          'div',
          {},
          element('h4', {}, 'Next Earth event on this timeline'),
          evidence(next),
          go,
        ),
      );
    }
    if (origin !== undefined) {
      const age = origin;
      const back = element('button', { type: 'button' }, 'Return to ' + formatRange(age, age));
      back.addEventListener('click', () => {
        origin = undefined;
        jump(age);
      });
      nodes.unshift(back);
    }
    root.replaceChildren(...nodes);
  }
  return {
    root,
    show,
    reset() {
      origin = undefined;
    },
  };
}
