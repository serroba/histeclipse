/**
 * A chip for each part of a body in its close-up, saying how that part is known (#2037, epic
 * #2034): Seen, Worked out, Modelled or Imagined, firmest first. A tap on one tells how, with its
 * sources and how far off it may be, so the reader can always tell what was measured from what
 * is drawn for looks. The words are the body's own (`contract.ts`), so the chips and the
 * picture cannot drift apart.
 */

import { citeHref } from '../../sources/cite';
import { SOURCES, type SourceId } from '../../sources/registry';
import { citedText } from '../../ui/citedText';
import { element } from '../../ui/dom';
import {
  type BodyModel,
  GRADE_LABELS,
  GRADE_MEANINGS,
  GRADES,
  PART_LABELS,
  type Part,
  type PartName,
} from '../../closeUp/contract';
import './gradeChips.css';

let made = 0;

/** A part as its chip names it: "Look", "Distance of the quasar". */
function partName(part: Part): string {
  const label = PART_LABELS[part.part];
  return part.of === undefined ? label : `${label} of ${part.of}`;
}

/** The sources a part lists beyond those its words cite, as links out. */
function sourceLinks(part: Part): HTMLElement[] {
  const links = part.sources.flatMap((id: SourceId) => {
    const href = citeHref(id);
    if (href === null) return [];
    const link = element('a', { href, target: '_blank', rel: 'noopener noreferrer' });
    link.textContent = SOURCES[id].name;
    return [link];
  });
  if (links.length === 0) return [];
  return [
    element(
      'p',
      {},
      'From ',
      ...links.flatMap((link, index) => (index === 0 ? [link] : [', ', link])),
      '.',
    ),
  ];
}

/** How a part is known, in words: its grade and what that means, how, how far off, from what. */
function partNote(part: Part): HTMLElement[] {
  return [
    element(
      'p',
      {},
      element('strong', {}, `${partName(part)}: ${GRADE_LABELS[part.grade]}`),
      `, ${GRADE_MEANINGS[part.grade]}`,
    ),
    element('p', {}, ...citedText(part.note)),
    ...(part.error === undefined
      ? []
      : [element('p', {}, 'How far off it may be: ', ...citedText(part.error))]),
    ...sourceLinks(part),
  ];
}

/** Within a grade, how a reader comes to a body: how it looks, which way, where, how big… */
const READING: readonly PartName[] = [
  'surface',
  'orientation',
  'place',
  'size',
  'shape',
  'motion',
  'activity',
  'interior',
];

/** Its parts firmest first, and within each grade as a reader comes to them. */
function firmestFirst(body: BodyModel): Part[] {
  const rank = (part: Part) =>
    GRADES.indexOf(part.grade) * READING.length + READING.indexOf(part.part);
  return [...body.parts].sort((a, b) => rank(a) - rank(b));
}

/** The chips for a body, and under them how the one tapped is known. */
export function gradeChips(body: BodyModel): HTMLElement {
  made += 1;
  const noteId = `grade-note-${String(made)}`;
  const note = element('div', { class: 'grade-note', id: noteId, hidden: '' });
  const chips = firmestFirst(body).map((part) => {
    const chip = element(
      'button',
      {
        type: 'button',
        class: 'grade-chip',
        'data-grade': part.grade,
        'aria-expanded': 'false',
        'aria-controls': noteId,
      },
      element('span', { class: 'grade-mark', 'aria-hidden': 'true' }),
      `${partName(part)} · ${GRADE_LABELS[part.grade]}`,
    );
    chip.onclick = () => {
      const opening = chip.getAttribute('aria-expanded') !== 'true';
      for (const other of chips) other.setAttribute('aria-expanded', 'false');
      chip.setAttribute('aria-expanded', String(opening));
      note.hidden = !opening;
      note.replaceChildren(...(opening ? partNote(part) : []));
    };
    return chip;
  });
  return element(
    'section',
    { class: 'grade-chips', 'aria-label': `How each part of ${body.name} is known` },
    element('p', { class: 'grade-lead' }, 'How do we know? Tap a part.'),
    element('div', { class: 'grade-row' }, ...chips),
    note,
  );
}
