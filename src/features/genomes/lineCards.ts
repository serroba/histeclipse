/**
 * The cards of maternal and paternal lines (#2213): a place's lines to choose from, and who else
 * near then has one, by place. Each says what sharing a line does not mean.
 */

import { peopleCount } from '../../data/ancientGenomes';
import { element } from '../../ui/dom';
import type { MarkerCardContent } from '../../ui/markerCard';
import { backButton, folded } from './card';
import type { CountedLine, Line, LineKind, LinePlace } from './lines';

/** Listed before the rest are folded. */
const LISTED = 8;

/** A way back to another card. */
export interface Back {
  readonly label: string;
  readonly run: () => void;
}

const PASSED: Readonly<Record<LineKind, string>> = {
  maternal: 'Maternal lines, passed from mothers to their children',
  paternal: 'Paternal lines, passed from fathers to their sons',
};

const NOTE =
  'Lines are compared by the first part of the name the source gives them, such as “U5a”. Names too rough or doubtful to compare are left out.';

/** What sharing a line means, and does not. */
const meaning = (kind: LineKind): string =>
  `Others whose DNA shows the same broad ${kind} line. Millions of people can share one, so it does not make them close family or show who moved where.`;

export const lineTitle = ({ kind, name }: Line): string =>
  `${kind === 'maternal' ? 'Maternal' : 'Paternal'} line ${name}`;

function choices<T>(
  each: readonly T[],
  words: (one: T) => { readonly label: string; readonly said: string },
  choose: (one: T) => void,
): HTMLElement[] {
  const items = each.map((one) => {
    const { label, said } = words(one);
    const go = element('button', { type: 'button' }, label);
    go.addEventListener('click', () => {
      choose(one);
    });
    return element('li', {}, go, element('span', {}, said));
  });
  const list = (some: readonly HTMLElement[]) => element('ul', { class: 'genome-places' }, ...some);
  const rest = items.slice(LISTED);
  return [
    list(items.slice(0, LISTED)),
    ...(rest.length === 0 ? [] : [folded(`Show ${String(rest.length)} more`, list(rest))]),
  ];
}

/** The lines of a place's people, to choose one. */
export function linesCard(
  lines: readonly CountedLine[],
  back: Back,
  choose: (line: Line) => void,
): MarkerCardContent {
  const part = (kind: LineKind): HTMLElement[] => {
    const of = lines.filter((line) => line.kind === kind);
    if (of.length === 0) return [];
    return [
      element('p', { class: 'genome-lead' }, PASSED[kind]),
      ...choices(
        of,
        (line) => ({ label: lineTitle(line), said: `${peopleCount(line.count)} here` }),
        choose,
      ),
    ];
  };
  return {
    title: 'Maternal and paternal lines',
    guide: [
      backButton(back),
      element('p', {}, 'Choose a line to see who else had it around this time.'),
      ...part('maternal'),
      ...part('paternal'),
    ],
    facts: [],
    links: [],
    note: NOTE,
  };
}

/** While everyone's lines are looked through, or where they could not be had. */
export function lineWaitCard(line: Line, back: Back, failed: boolean): MarkerCardContent {
  return {
    title: lineTitle(line),
    guide: [
      backButton(back),
      element(
        'p',
        { role: 'status' },
        failed
          ? 'The others could not be loaded. Go back and choose the line to try again.'
          : 'Looking for others who had it…',
      ),
    ],
    facts: [],
    links: [],
  };
}

/** Who else had a line near then, by place; `when` as "750–1250 CE". */
export function lineCard(
  line: Line,
  places: readonly LinePlace[],
  when: string,
  back: Back,
  go: (place: LinePlace) => void,
): MarkerCardContent {
  const people = places.reduce((sum, place) => sum + place.count, 0);
  const where = places.length === 1 ? '1 other place' : `${String(places.length)} other places`;
  return {
    title: lineTitle(line),
    guide: [
      backButton(back),
      element('p', {}, meaning(line.kind)),
      element(
        'p',
        { class: 'genome-lead' },
        people === 0
          ? `Nobody found elsewhere, dated ${when}, is known to have had it.`
          : `${peopleCount(people)} at ${where}, dated ${when}. Choose one to go there.`,
      ),
      ...choices(places, (place) => ({ label: place.name, said: peopleCount(place.count) }), go),
    ],
    facts: [],
    links: [],
    note: NOTE,
  };
}
