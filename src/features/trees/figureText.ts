/**
 * "The branches of the tree family" (#1602), its words: the key to the branches' colours, as the
 * globe's marks take them, and the dashed bracket of a place argued; how each branch had trees,
 * each with its papers, the story's core; what the branches show and what is argued about them;
 * and what could not be checked, folded (`ui/storyFigure.ts`).
 */

import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { citations, claimList, figureKey, figureNotes, keyDot } from '../../ui/storyFigure';
import { svg } from '../../ui/storyTreeDrawing';
import { ABOUT_BRANCHES, BRANCHES, UNREAD } from './branches';
import type { TreeBranch } from './finds';
import { branchName } from './view';

/** The branches with finds, in the tree's order, then the forest of many branches. */
const KEYED: readonly TreeBranch[] = [
  'lycopsids',
  'cladoxylopsids',
  'progymnosperms',
  'seed-ferns',
  'glossopterids',
  'conifers',
  'ginkgos',
  'flowering',
  'many',
];

/** A short dashed line, as the tree's bracket to a branch whose place is argued. */
function dashedTick(): SVGSVGElement {
  return svg(
    'svg',
    { class: 'tree-argued-tick', viewBox: '0 0 18 10', 'aria-hidden': 'true', focusable: 'false' },
    svg('path', { d: 'M1 5H17', class: 'finds-bracket is-argued' }),
  );
}

/** The key: each branch's colour, then the dashed bracket of a place argued. */
export function branchKey(): HTMLElement {
  return figureKey('tree-key', [
    ...KEYED.map((branch) => ({
      data: ['data-branch', branch] as const,
      mark: keyDot(`tree-dot is-branch-${branch}`),
      label: branchName(branch),
    })),
    {
      data: ['data-branch', 'argued'] as const,
      mark: dashedTick(),
      label: 'Place in the family argued',
    },
  ]);
}

/** How each branch had trees, each with its papers: the story's core. */
export function branchClaims(): HTMLElement {
  return element(
    'section',
    { class: 'finds-claims tree-branches', 'aria-labelledby': 'tree-branches-title' },
    element('h3', { id: 'tree-branches-title' }, 'How each branch had trees'),
    element(
      'ul',
      { 'data-testid': 'tree-branches' },
      ...BRANCHES.map((branch) =>
        element(
          'li',
          { 'data-branch': branch.id },
          element('strong', {}, branch.name),
          '. ',
          ...citedText(branch.how.text),
          ...citations(branch.how.sources),
        ),
      ),
    ),
  );
}

/** What the branches show, and what is argued about them, each claim with its papers. */
export function aboutBranches(): HTMLElement {
  return claimList('tree-about-title', 'One form, many branches', 'tree-about', ABOUT_BRANCHES);
}

/** What could not be checked, folded. */
export function unreadNote(): HTMLElement {
  return figureNotes([{ id: 'unread', title: 'What could not be checked', claims: [UNREAD] }]);
}
