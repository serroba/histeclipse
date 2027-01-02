/**
 * What is told of Ancient genomes, for someone new to the subject (#2210): a region's places to
 * choose from, and a place's people (#2211), each in a line of plain words with their relatives first.
 * What a specialist wants, the lab's labels, lines of descent and coverage, is folded below.
 */

import { peopleCount, type AncientGenomes } from '../../data/ancientGenomes';
import { peopleFacts, personLine, type Person, type PersonAt } from '../../data/genomePeople';
import { element } from '../../ui/dom';
import { cardFacts, type MarkerCardContent, type RelatedStep } from '../../ui/markerCard';
import { elementAt } from '../../util/arrays';
import type { GenomePlace } from './places';
import { ageText, peopleSpan, relativesOf, spanOf, spanText, whoText, whoTheyWere } from './words';

/** People shown before the rest are folded. */
const PEOPLE_SHOWN = 6;
/** Lab labels listed before saying how many more. */
const LABELS_LISTED = 8;

/** A way back to what a step came from. */
export interface Back {
  readonly label: string;
  readonly run: () => void;
}

export const wayBack = ({ label, run }: Back): RelatedStep => ({
  label: `Back to ${label}`,
  explain: 'Where this came from.',
  back: true,
  run,
});

/** While who a region's people were is being read. */
export function waitingCard(people: number): MarkerCardContent {
  return {
    title: `${peopleCount(people)} whose DNA has been read`,
    guide: [element('p', { role: 'status' }, 'Looking up who they were…')],
    facts: [],
    links: [],
  };
}

/** A region's places to choose from, most people first. */
export function regionCard(
  places: readonly GenomePlace[],
  open: (place: GenomePlace) => void,
): MarkerCardContent {
  const count = places.reduce((sum, place) => sum + place.rows.length, 0);
  const countries = [...new Set(places.map((place) => place.name.split(', ').at(-1) ?? ''))];
  const list = places.map((place) => {
    const go = element('button', { type: 'button' }, place.name);
    go.addEventListener('click', () => {
      open(place);
    });
    return element('li', {}, go, element('span', {}, peopleCount(place.rows.length)));
  });
  return {
    title: `${String(places.length)} places in ${countries.join(' and ')}`,
    guide: [
      element(
        'p',
        { class: 'genome-lead' },
        `${peopleCount(count)} whose DNA has been read were found here. Choose a place to meet them.`,
      ),
      element('ul', { class: 'genome-places' }, ...list),
    ],
    facts: [],
    links: [],
    note: 'These are the places where DNA has been read, not a count of how many people lived.',
  };
}

/** Those with relatives found first, the closest-related first; then as the file has them. */
function byRelatives(people: readonly Person[]): readonly Person[] {
  const kin = (person: Person) => {
    const { close, more } = relativesOf(person);
    return close.length * 1000 + more;
  };
  return [...people].sort((a, b) => kin(b) - kin(a));
}

const entryId = (id: string) => `genome-person-${encodeURIComponent(id)}`;

/** Show the entry of someone told of here, unfolding the list it is in. */
function goToPerson(from: HTMLElement, id: string): void {
  const entry = from.closest('.heart-body')?.querySelector(`[id="${entryId(id)}"]`);
  if (!(entry instanceof HTMLElement)) return;
  const folded = entry.closest('details');
  if (folded !== null) folded.open = true;
  entry.focus();
  entry.scrollIntoView({ block: 'nearest' });
}

function relativeName(id: string, here: ReadonlyMap<string, Person>): HTMLElement | string {
  if (!here.has(id)) return id;
  const go = element('button', { type: 'button' }, id);
  go.addEventListener('click', () => {
    goToPerson(go, id);
  });
  return go;
}

/** One line for each way of being related: "Brother of I1, I2", those told of here to go to. */
function relatives(person: Person, here: ReadonlyMap<string, Person>): HTMLElement[] {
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

function personEntry(person: Person, here: ReadonlyMap<string, Person>): HTMLElement {
  const span = spanOf(person[3]);
  const age = ageText(person);
  const when = span === null ? person[3] : spanText(span);
  return element(
    'li',
    { id: entryId(person[0]), tabindex: '-1' },
    element('strong', {}, whoText(person)),
    element('span', {}, [age, when].filter((part) => part !== null).join(' · ')),
    ...relatives(person, here),
    element('small', {}, person[0]),
  );
}

/** Some of what is told, folded under a line that says what it is. */
export function folded(summary: string, ...content: readonly HTMLElement[]): HTMLElement {
  return element('details', { class: 'genome-more' }, element('summary', {}, summary), ...content);
}

function peopleList(people: readonly Person[]): HTMLElement[] {
  const here = new Map(people.map((person) => [person[0], person]));
  const entries = byRelatives(people).map((person) => personEntry(person, here));
  const list = (some: readonly HTMLElement[]) => element('ul', { class: 'genome-people' }, ...some);
  const rest = entries.slice(PEOPLE_SHOWN);
  return [
    list(entries.slice(0, PEOPLE_SHOWN)),
    ...(rest.length === 0 ? [] : [folded(`Meet ${String(rest.length)} more`, list(rest))]),
  ];
}

function counted(names: readonly string[]): readonly string[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => `${name} ×${String(count)}`);
}

/** The lab's own words for them, and each person's lines of descent and how much was read. */
function forResearchers(
  data: AncientGenomes,
  place: GenomePlace,
  people: readonly Person[],
): HTMLElement {
  const labels = counted(
    place.rows.map((row) => elementAt(data.groups, elementAt(data.genomes, row)[2])),
  );
  const more = labels.length - LABELS_LISTED;
  const tallies = peopleFacts(people).facts.filter(([label]) => label.includes('lines'));
  return folded(
    'For researchers',
    cardFacts([
      [
        'Lab labels',
        labels.slice(0, LABELS_LISTED).join(', ') + (more > 0 ? `, and ${String(more)} more` : ''),
      ],
      ...tallies,
      ...people.map((person) => [person[0], personLine(person)] as const),
    ]),
    element('p', { class: 'heart-credit' }, 'Labels are the lab’s, not peoples.'),
  );
}

/** A place's people, or what is known of them while their file cannot be had. */
export function placeCard(
  data: AncientGenomes,
  place: GenomePlace,
  personAt: PersonAt,
  /** The way into its story, if it has one. */
  story?: HTMLElement,
): MarkerCardContent {
  const people = place.rows.map(personAt).filter((person) => person !== undefined);
  const count = place.rows.length;
  const span = peopleSpan(people);
  const lived =
    span === null
      ? ''
      : ` ${count === 1 ? 'This person' : 'They'} lived sometime in ${spanText(span)}.`;
  const papers = [...new Set(place.rows.map((row) => elementAt(data.genomes, row)[3]))];
  return {
    title: place.name,
    guide: [
      element(
        'p',
        { class: 'genome-lead' },
        `${peopleCount(count)} whose DNA has been read.${lived}`,
      ),
      ...(story === undefined ? [] : [story]),
      ...(people.length === 0
        ? [
            element(
              'p',
              {},
              'More about them could not be loaded. Tap their count on the globe to try again.',
            ),
          ]
        : [
            element('p', {}, whoTheyWere(people)),
            ...peopleList(people),
            forResearchers(data, place, people),
          ]),
    ],
    facts: [],
    links: [
      ...papers.flatMap((paper) => {
        const { name, doi } = elementAt(data.papers, paper);
        return doi.startsWith('https://') ? [{ label: name, href: doi }] : [];
      }),
      ...peopleFacts(people).links,
      { label: 'Allen Ancient DNA Resource', href: data.source },
    ],
    note: 'DNA tells of ancestry and relatives, not of the people someone belonged to.',
  };
}
