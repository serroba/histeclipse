/** Ancient genomes (#2209). A locality string is neither a public place key nor a review.
 * Keep the whole selection regional, including folded details and references between people.
 */

import type { AncientGenomes } from '../../data/ancientGenomes';
import { lineTallies, personLine, type Person } from '../../data/genomePeople';
import { element } from '../../ui/dom';
import { cardFacts, type MarkerCardContent } from '../../ui/markerCard';
import { elementAt } from '../../util/arrays';
import {
  ageText,
  peopleCount,
  personLabel,
  peopleSpan,
  relativesOf,
  spanOf,
  spanText,
  whoText,
  whoTheyWere,
} from './words';

/** People shown before the rest are folded. */
const PEOPLE_SHOWN = 6;

/** Those with relatives found first, the closest-related first; then as the file has them. */
export function byRelatives(people: readonly Person[]): readonly Person[] {
  const kin = (person: Person) => {
    const { close, more } = relativesOf(person);
    return close.length * 1000 + more;
  };
  return [...people].sort((a, b) => kin(b) - kin(a));
}

const entryId = (id: string) => `genome-person-${encodeURIComponent(id)}`;

/** Show the entry of someone on this card, unfolding the list it is in. */
function goToPerson(from: HTMLElement, id: string): void {
  const entry = from.closest('.marker-card-body')?.querySelector(`[id="${entryId(id)}"]`);
  if (!(entry instanceof HTMLElement)) return;
  const folded = entry.closest('details');
  if (folded !== null) folded.open = true;
  entry.focus();
  entry.scrollIntoView({ block: 'nearest' });
}

function relativeName(id: string, here: ReadonlyMap<string, string>): HTMLElement | string {
  const label = here.get(id);
  if (label === undefined) return 'someone outside this list';
  const go = element('button', { type: 'button' }, label);
  go.addEventListener('click', () => {
    goToPerson(go, label);
  });
  return go;
}

/** One line for each way of being related: "Brother of Person 2", those on this card to go to. */
function relatives(person: Person, here: ReadonlyMap<string, string>): HTMLElement[] {
  const { close, more } = relativesOf(person);
  const lines = [...new Set(close.map(({ how }) => how))].map((how) => {
    const names = close
      .filter((relative) => relative.how === how)
      .flatMap(({ id }, index) => [index === 0 ? ' ' : ', ', relativeName(id, here)]);
    return element('p', {}, how, ...names);
  });
  if (more > 0) {
    const also = close.length > 0 ? 'more relative' : 'distant relative';
    lines.push(element('p', {}, `${String(more)} ${also}${more === 1 ? '' : 's'} found`));
  }
  return lines;
}

function personEntry(
  person: Person,
  label: string,
  here: ReadonlyMap<string, string>,
): HTMLElement {
  const span = spanOf(person[3]);
  const age = ageText(person);
  const when = span === null ? /^\d+ BP$/.exec(person[3] ?? '')?.[0] : spanText(span);
  return element(
    'li',
    { id: entryId(label), tabindex: '-1' },
    element('strong', {}, whoText(person)),
    element(
      'span',
      {},
      [age, when].filter((part) => part !== null && part !== undefined).join(' · '),
    ),
    ...relatives(person, here),
    element('small', {}, label),
  );
}

function folded(summary: string, ...content: readonly HTMLElement[]): HTMLElement {
  return element('details', { class: 'genome-more' }, element('summary', {}, summary), ...content);
}

function peopleList(people: readonly Person[]): HTMLElement[] {
  const here = new Map(people.map((person, index) => [person[0], personLabel(index)]));
  const entries = people.map((person, index) => personEntry(person, personLabel(index), here));
  const list = (some: readonly HTMLElement[]) => element('ul', { class: 'genome-people' }, ...some);
  const rest = entries.slice(PEOPLE_SHOWN);
  return [
    list(entries.slice(0, PEOPLE_SHOWN)),
    ...(rest.length === 0 ? [] : [folded(`Meet ${String(rest.length)} more`, list(rest))]),
  ];
}

function forResearchers(people: readonly Person[]): HTMLElement {
  return folded(
    'For researchers',
    cardFacts([
      ...lineTallies(people),
      ...people.map(
        (person, index) => [personLabel(index), personLine(person, 'regional')] as const,
      ),
    ]),
  );
}

export function regionCard(
  data: AncientGenomes,
  rows: readonly number[],
  people: readonly Person[],
): MarkerCardContent {
  const count = rows.length;
  const span = peopleSpan(people);
  const lived =
    span === null
      ? ''
      : ` ${count === 1 ? 'This person' : 'They'} lived sometime in ${spanText(span)}.`;
  const papers = [...new Set(rows.map((row) => elementAt(data.genomes, row)[3]))];
  return {
    title: 'Ancient genomes in this region',
    guide: [
      element(
        'p',
        { class: 'genome-lead' },
        `${peopleCount(count)} whose DNA has been read.${lived}`,
      ),
      ...(people.length === 0
        ? [
            element(
              'p',
              {},
              'More about them could not be loaded. Close this and tap the count to try again.',
            ),
          ]
        : [element('p', {}, whoTheyWere(people)), ...peopleList(people), forResearchers(people)]),
    ],
    facts: [],
    links: [
      ...papers.flatMap((paper) => {
        const { name, doi } = elementAt(data.papers, paper);
        return doi.startsWith('https://') ? [{ label: name, href: doi }] : [];
      }),
      { label: 'Allen Ancient DNA Resource', href: data.source },
    ],
    note: 'DNA tells of ancestry and relatives, not of the people someone belonged to.',
  };
}
