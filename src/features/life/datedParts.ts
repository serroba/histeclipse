/**
 * "When DNA dates it", in a story's panel: for each view of a dated family tree, when the
 * lineage's line split from its nearest relatives in the tree and when its kinds there first
 * branched, each a way to its time, and how the oldest fossils told stand against that split.
 * Beside the fossils, not instead of them; each view apart, none averaged.
 */

import type { LifeNode } from '../../data/lifeStories';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import { holds, said, standingOf, type DatedRange, type Reading } from './lifeDated';
import { button } from './panelParts';
import type { Story } from './story';

const INTRO =
  'The fossils above date a line by its oldest finds. A family tree built from DNA, and dated, dates it another way: when its line split from its nearest relatives in the tree, and when its kinds there first branched. Each dating is told apart.';

function named(node: LifeNode): string {
  return node.common === '' ? node.name : `the ${node.common} (${node.name})`;
}

function ago(range: DatedRange): string {
  const [ma, from, to] = range;
  return `about ${said(ma)} million years ago (${said(from)} to ${said(to)})`;
}

/** Whom the line split from: the lineage named, the rest of one that holds it, or unnamed. */
function relatives(story: Story, subject: LifeNode, sister: LifeNode | null): string {
  if (sister === null) return 'its nearest relatives in the tree';
  return holds(story.data, sister, subject) ? `the rest of ${named(sister)}` : named(sister);
}

/** The age of the subject's oldest finds told in the story, a map's age. */
export function oldestFinds(story: Story, subject: LifeNode): number | null {
  if (subject.index !== story.clade.index) {
    const kind = story.members.find((each) => each.node.index === subject.index);
    if (kind !== undefined) return kind.first;
  }
  return story.steps.find((step) => step.finds > 0)?.ma ?? null;
}

/** How the oldest fossils stand against a view's split, in a sentence. */
export function fossilsBeside(oldest: number, stem: DatedRange): string {
  const said_ = `about ${said(oldest)} million years old`;
  switch (standingOf(oldest, stem)) {
    case 'before':
      return `The oldest fossils told here, ${said_}, are older than this split: the fossils and this dating disagree.`;
    case 'within':
      return `The oldest fossils told here, ${said_}, fall within the range of this split.`;
    case 'after':
      return `The oldest fossils told here are ${said_}, at least ${said(stem[1] - oldest)} million years after this split.`;
  }
}

function moment(
  title: string,
  text: string,
  ma: number,
  goTo: (ma: number, where: null) => void,
): HTMLElement {
  const go = button('life-chapter', '', () => {
    goTo(ma, null);
  });
  go.append(
    element('span', { class: 'life-chapter-title' }, title),
    element('span', { class: 'life-chapter-text' }, text),
  );
  return element('li', { 'data-ma': String(ma) }, go);
}

/** The lineage's datings: a heading, a word on what they are, and each view with its moments. */
export function datedSection(
  story: Story,
  subject: LifeNode,
  readings: readonly Reading[],
  goTo: (ma: number, where: null) => void,
): HTMLElement[] {
  if (readings.length === 0) return [];
  const oldest = oldestFinds(story, subject);
  return [
    element('h3', {}, 'When DNA dates it'),
    element('p', { class: 'life-note' }, INTRO),
    ...readings.map((reading) => {
      const moments = [
        ...(reading.stem === null
          ? []
          : [
              moment(
                'Its line splits off',
                `${subject.name} split from ${relatives(story, subject, reading.sister)} ${ago(reading.stem)}.`,
                reading.stem[0],
                goTo,
              ),
            ]),
        ...(reading.crown === null
          ? []
          : [
              moment(
                'Its kinds branch',
                `Its kinds in the tree first branched ${ago(reading.crown)}.`,
                reading.crown[0],
                goTo,
              ),
            ]),
      ];
      return element(
        'section',
        { class: 'life-spread-view life-dated-view' },
        element('h4', {}, ...citedText(reading.name)),
        element('p', { class: 'life-note' }, ...citedText(reading.how)),
        element('ol', { class: 'life-chapters life-spread-moments' }, ...moments),
        ...(reading.stem === null || oldest === null
          ? []
          : [
              element(
                'p',
                { class: 'life-note life-dated-fossils' },
                fossilsBeside(oldest, reading.stem),
              ),
            ]),
      );
    }),
  ];
}
