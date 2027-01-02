// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import { placeCard, regionCard, waitingCard, wayBack } from './card';
import type { GenomePlace } from './places';

function person(
  id: string,
  given: Partial<Record<'sex' | 'kin' | 'age' | 'date', string>>,
): Person {
  const sex = given.sex === 'female' || given.sex === 'male' ? given.sex : null;
  const date = given.date ?? '1800-1900 CE';
  return [
    id,
    'A shore, Chile',
    'bone',
    date,
    null,
    sex,
    null,
    'D1g',
    'shotgun',
    0.02,
    22433,
    given.kin ?? null,
    null,
    'PRJEB1',
    given.age ?? null,
  ];
}

function shore(count: number): { data: AncientGenomes; place: GenomePlace } {
  const rows = Array.from({ length: count }, (_, row) => row);
  const data = {
    source: 'https://doi.org/10.7910/DVN/FFIDCW',
    groups: Array.from({ length: 9 }, (_, n) => `Lab_${String(n)}`),
    papers: [
      { name: 'KeyNature2020', doi: 'https://doi.org/10.1/a' },
      { name: 'Unpublished', doi: '..' },
      { name: 'KeyCell2021', doi: 'https://doi.org/10.1/b' },
    ],
    genomes: rows.map((row) => [0, 100, row % 9, row % 3, 0, 0]),
  } as unknown as AncientGenomes;
  return {
    data,
    place: { name: 'A shore, Chile', rows },
  };
}

/** What it says in its own part, in the page as the corner puts it. */
function open(guide: readonly HTMLElement[] | undefined): HTMLElement {
  const body = document.createElement('div');
  body.className = 'heart-body';
  body.append(...(guide ?? []));
  document.body.replaceChildren(body);
  return body;
}

describe('a region’s card', () => {
  it('Given places in two countries, Then each is offered with its people, and opens', () => {
    const { place } = shore(4);
    const other = { ...place, name: 'A lake, Argentina', rows: [9] };
    const chosen = vi.fn();
    const card = regionCard([place, other], chosen);
    expect(card.title).toBe('2 places in Chile and Argentina');
    const body = open(card.guide);
    expect(body.querySelector('.genome-lead')?.textContent).toMatch(
      /^5 people whose DNA has been read/,
    );
    expect([...body.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'A shore, Chile4 people',
      'A lake, Argentina1 person',
    ]);
    body.querySelectorAll('button')[1]?.click();
    expect(chosen).toHaveBeenCalledWith(other);
  });
});

describe('a place’s card', () => {
  it('Given a mother and son, Then they come first, each leading to the other, in plain words', () => {
    const { data, place } = shore(3);
    const people = [
      person('I0', { sex: 'male' }),
      person('I1', {
        sex: 'female',
        kin: 'mother-son I2; 1 more relative',
        age: 'adult; 20-49 yrs',
      }),
      person('I2', {
        sex: 'male',
        kin: 'son-mother I1; brothers I77; brothers I78',
        age: 'subadult (juvenile); 7 yrs',
      }),
    ];
    const card = placeCard(data, place, (row) => people[row]);
    expect(card.title).toBe('A shore, Chile');
    const body = open(card.guide);
    expect(body.querySelector('.genome-lead')?.textContent).toBe(
      '3 people whose DNA has been read. They lived sometime in 1800–1900 CE.',
    );
    const entries = [...body.querySelectorAll<HTMLElement>('.genome-people li')];
    expect(entries.map((entry) => entry.querySelector('strong')?.textContent)).toEqual([
      'Boy',
      'Woman',
      'Male',
    ]);
    expect(entries[1]?.textContent).toContain('about 20–49 years old · 1800–1900 CE');
    expect(entries[1]?.textContent).toContain('1 more relative found');
    // A brother found elsewhere is named, not linked.
    expect(entries[0]?.textContent).toContain('Brother of I77, I78');
    expect(entries[0]?.querySelectorAll('button')).toHaveLength(1);
    entries[0]?.querySelector('button')?.click();
    expect(document.activeElement).toBe(entries[1]);
  });

  it('Given the card, Then what needs a glossary is folded, and the studies are named and linked', () => {
    const { data, place } = shore(9);
    const card = placeCard(data, place, (row) => person(`I${String(row)}`, {}));
    const body = open(card.guide);
    const plain = body.cloneNode(true) as HTMLElement;
    for (const fold of plain.querySelectorAll('details')) fold.remove();
    expect(plain.textContent).not.toMatch(/mtDNA|SNP|coverage|Lab_/);
    const researchers = [...body.querySelectorAll('details')].at(-1);
    expect(researchers?.textContent).toMatch(
      /For researchers.*Lab_0 ×1.*and 1 more.*mtDNA lines.*22,433 SNPs/s,
    );
    expect(card.links.map((link) => link.label)).toEqual([
      'KeyNature2020',
      'KeyCell2021',
      'Reads: PRJEB1',
      'Allen Ancient DNA Resource',
    ]);
    expect(card.facts).toEqual([]);
  });

  it('Given many people, Then the first few show, the rest a tap away, and a relative among them unfolds the list', () => {
    const { data, place } = shore(10);
    const card = placeCard(data, place, (row) =>
      person(`I${String(row)}`, row === 0 ? { kin: 'first-degree I9' } : {}),
    );
    const body = open(card.guide);
    const more = body.querySelector('details');
    expect(more?.querySelector('summary')?.textContent).toBe('Meet 4 more');
    expect(more?.open).toBe(false);
    body.querySelector<HTMLButtonElement>('.genome-people button')?.click();
    expect(more?.open).toBe(true);
    expect(document.activeElement?.textContent).toContain('I9');
  });

  it('Given one person of no plain date with distant relatives, Then the source’s own words stand', () => {
    const { data, place } = shore(1);
    const body = open(
      placeCard(data, place, () =>
        person('I0', { date: '12000 BP', kin: '2 relatives, second-degree or further' }),
      ).guide,
    );
    expect(body.querySelector('.genome-lead')?.textContent).toBe(
      '1 person whose DNA has been read.',
    );
    expect(body.textContent).toContain('12000 BP');
    expect(body.textContent).toContain('2 distant relatives found');
  });

  it('Given one person of a plain date, Then it says when this one person lived', () => {
    const { data, place } = shore(1);
    const body = open(placeCard(data, place, () => person('I0', {})).guide);
    expect(body.querySelector('.genome-lead')?.textContent).toBe(
      '1 person whose DNA has been read. This person lived sometime in 1800–1900 CE.',
    );
  });

  it('Given the corner has gone on to something else, When a relative’s name is pressed, Then nothing moves', () => {
    const { data, place } = shore(2);
    const card = placeCard(data, place, (row) =>
      person(`I${String(row)}`, row === 0 ? { kin: 'first-degree I1' } : {}),
    );
    const name = open(card.guide).querySelector<HTMLButtonElement>('.genome-people button');
    name?.closest('.genome-people')?.remove();
    const before = document.activeElement;
    name?.click();
    expect(document.activeElement).toBe(before);
  });

  it('Given their file cannot be had, Then it says so, with the studies still linked', () => {
    const { data, place } = shore(2);
    const card = placeCard(data, place, () => undefined);
    expect(open(card.guide).textContent).toContain('could not be loaded');
    expect(card.links).toHaveLength(2);
  });

  it('Given it is one of several places, Then the way back to them is named as one', () => {
    const run = vi.fn();
    const step = wayBack({ label: '2 places in Chile', run });
    expect(step).toMatchObject({ label: 'Back to 2 places in Chile', back: true });
    step.run();
    expect(run).toHaveBeenCalledOnce();
  });

  it('Given who they were is still being read, Then it says how many, and that they are being looked up', () => {
    const card = waitingCard(1);
    expect(card.title).toBe('1 person whose DNA has been read');
    expect(open(card.guide).querySelector('[role="status"]')?.textContent).toBe(
      'Looking up who they were…',
    );
  });
});
