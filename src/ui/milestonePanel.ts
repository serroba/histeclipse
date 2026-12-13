/**
 * Milestones in the deep-time bar: buttons to jump to the previous or next one, and a folded
 * panel naming those near the moment shown. Open, it lists every estimate with its age, its
 * evidence and its source, side by side, none preferred; and notes where the camps measure
 * different things.
 */

import { basisNote, formatRange } from '../deepTime/milestoneText';
import {
  anchorMa,
  type Estimate,
  type Milestone,
  milestonesNear,
  nextMilestone,
} from '../deepTime/milestones';
import { knownMethods, methodCard, METHODS } from '../sources/datingMethods';
import { citedText } from './citedText';
import { withMethodModel } from './methodModels';
import { element } from './dom';
import { eventVignette } from './eventVignette';
import { MOON_IMPACT_VIGNETTE, SNOWBALL_VIGNETTES } from './milestoneVignettes';
import type { MarkerCardContent } from './markerCard';
import './milestonePanel.css';

/** A milestone counts as near the moment shown within this share of the span shown. */
const NEAR_SHARE = 2.5 / 540;

export interface MilestonePanel {
  readonly root: HTMLElement;
  /** The bar shows `oldest` to `youngest` Ma (#1074); nearness scales with its length. */
  render(ma: number, oldest: number, youngest?: number): void;
}

/** The milestones whose card offers the formation clock (#1218): the start, and the Moon. */
const FORMATION_MILESTONES: ReadonlySet<string> = new Set([
  'solar-system-formation',
  'moon-forming-impact',
]);

/**
 * How an estimate was dated (#1485): each method a button opening its card, "How was this dated?",
 * with the estimate's paper beside the method's own.
 */
function datedBy(estimate: Estimate, onCard: (card: MarkerCardContent) => void): HTMLElement {
  const buttons = knownMethods(estimate.methods).map((method) => {
    const button = element(
      'button',
      { type: 'button', class: 'milestone-method' },
      METHODS[method].name,
    );
    button.addEventListener('click', () => {
      const card = methodCard(method, `${estimate.label} (${estimate.source})`);
      onCard(
        withMethodModel(method, {
          ...card,
          links: [{ label: estimate.source, href: estimate.url }, ...card.links],
        }),
      );
    });
    return button;
  });
  return element(
    'span',
    { class: 'milestone-dated' },
    ' Dated by: ',
    ...buttons.flatMap((button, index) => (index === 0 ? [button] : [', ', button])),
  );
}

/** A milestone's card; Earth's and the Moon's formation offer their clock with `onWatch`. */
function card(
  milestone: Milestone,
  onWatch: () => void,
  onCard: (card: MarkerCardContent) => void,
): HTMLElement {
  const watch = element(
    'button',
    { type: 'button', class: 'milestone-watch' },
    'Watch Earth and the Moon form',
  );
  watch.addEventListener('click', onWatch);
  const estimates = element(
    'ul',
    { class: 'milestone-estimates' },
    ...milestone.estimates.map((estimate) => {
      const note = basisNote(estimate.basis);
      const vignette =
        milestone.id === 'snowball-earth' ? SNOWBALL_VIGNETTES[estimate.label] : undefined;
      return element(
        'li',
        {},
        element('strong', {}, formatRange(estimate.min, estimate.max)),
        ` ${estimate.label}. `,
        element(
          'a',
          { href: estimate.url, target: '_blank', rel: 'noopener noreferrer' },
          estimate.source,
        ),
        note === null ? '' : element('span', { class: 'milestone-basis' }, ` (${note})`),
        datedBy(estimate, onCard),
        vignette === undefined ? '' : eventVignette(vignette),
      );
    }),
  );
  return element(
    'article',
    { class: `milestone milestone-${milestone.kind}`, 'data-milestone': milestone.id },
    element('h3', {}, milestone.title),
    element('p', {}, milestone.description),
    milestone.note === undefined
      ? ''
      : element('p', { class: 'milestone-note' }, ...citedText(milestone.note)),
    milestone.id === 'moon-forming-impact' ? eventVignette(MOON_IMPACT_VIGNETTE) : '',
    estimates,
    FORMATION_MILESTONES.has(milestone.id) ? watch : '',
  );
}

/** What the milestones ask of the bar around them. */
export interface MilestoneHandlers {
  onMa(ma: number): void;
  /** Watch Earth and the Moon form, in their own time (#1218). */
  readonly onWatchFormation: () => void;
  /** An estimate's dating method asks for its card (#1485). */
  readonly onCard: (card: MarkerCardContent) => void;
}

export function createMilestonePanel(
  handlers: MilestoneHandlers,
  /** Under the cards, open with them: how playing treats milestones (#1077). */
  ...after: HTMLElement[]
): MilestonePanel {
  const earlier = element(
    'button',
    { type: 'button', class: 'step milestone-step', 'aria-label': 'Earlier milestone' },
    '‹ Earlier',
  );
  const later = element(
    'button',
    { type: 'button', class: 'step milestone-step', 'aria-label': 'Later milestone' },
    'Later ›',
  );
  const summary = element('summary', {});
  const cards = element('div', { class: 'milestone-cards' });
  const panel = element(
    'details',
    { class: 'deep-milestones', 'data-testid': 'deep-milestones' },
    summary,
    cards,
    ...after,
  );
  const root = element('div', { class: 'deep-milestone-row' }, earlier, panel, later);

  let ma = 0;
  let oldest = Infinity;
  // The milestones whose cards are shown, by id; null before the first render.
  let shownIds: string | null = null;
  earlier.addEventListener('click', () => {
    const milestone = nextMilestone(ma, 1, oldest);
    if (milestone !== null) handlers.onMa(anchorMa(milestone));
  });
  later.addEventListener('click', () => {
    const milestone = nextMilestone(ma, -1, oldest);
    if (milestone !== null) handlers.onMa(anchorMa(milestone));
  });

  return {
    root,
    render(now, span, youngest = 0) {
      ma = now;
      oldest = span;
      earlier.disabled = nextMilestone(ma, 1, oldest) === null;
      later.disabled = nextMilestone(ma, -1, oldest) === null;
      const near = milestonesNear(ma, NEAR_SHARE * (oldest - youngest));
      // As deep time plays the same milestones stay near for many frames: build their cards
      // only when the set changes (#670).
      const ids = near.map(({ id }) => id).join(' ');
      if (ids === shownIds) return;
      shownIds = ids;
      summary.textContent =
        near.length === 0
          ? 'Milestones: none near here'
          : `Milestones: ${near.map(({ title }) => title).join(' · ')}`;
      panel.classList.toggle('is-empty', near.length === 0);
      cards.replaceChildren(
        ...near.map((milestone) =>
          card(
            milestone,
            () => {
              handlers.onWatchFormation();
            },
            handlers.onCard,
          ),
        ),
      );
    },
  };
}
