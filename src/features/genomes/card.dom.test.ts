// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';

import type { AncientGenomes } from '../../data/ancientGenomes';
import type { Person } from '../../data/genomePeople';
import { byRelatives, regionCard } from './card';

function person(
  id: string,
  given: Partial<Record<'sex' | 'kin' | 'age' | 'date', string>>,
): Person {
  const sex = given.sex === 'female' || given.sex === 'male' ? given.sex : null;
  const date = given.date ?? '1800-1900 CE';
  return [
    id,
    'Synthetic-locality',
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
    null,
    given.age ?? null,
  ];
}

function region(count: number): { data: AncientGenomes; rows: number[] } {
  const rows = Array.from({ length: count }, (_, row) => row);
  const data = {
    source: 'https://example.org',
    groups: Array.from({ length: 9 }, (_, n) => `Synthetic-locality_${String(n)}`),
    papers: [
      { name: 'KeyNature2020', doi: 'https://doi.org/10.1/a' },
      { name: 'Unpublished', doi: '..' },
      { name: 'KeyCell2021', doi: 'https://doi.org/10.1/b' },
    ],
    genomes: rows.map((row) => [0, 100, row % 9, row % 3, 0, 0]),
  } as unknown as AncientGenomes;
  return {
    data,
    rows,
  };
}

/** The card's own part, in the page as the card puts it. */
function open(guide: readonly HTMLElement[] | undefined): HTMLElement {
  const body = document.createElement('div');
  body.className = 'marker-card-body';
  body.append(...(guide ?? []));
  document.body.replaceChildren(body);
  return body;
}

describe('a region’s card', () => {
  it.each([
    { names: ['candidate', 'unknown', 'unknown'] },
    { names: ['same', 'same'] },
    { names: ['sole'] },
  ])('keeps raw localities regional ($names)', ({ names }) => {
    const { data, rows } = region(names.length);
    const people = names.map((name, index) => {
      const row = person('Synthetic-locality-lines-' + String(index), {
        kin: 'siblings Synthetic-locality-external',
      });
      row[1] = 'Synthetic-locality-' + name;
      return row;
    });
    const card = regionCard(data, rows, people);
    const body = open(card.guide);
    expect(card.title).toBe('Ancient genomes in this region');
    expect(body.querySelectorAll('.genome-people li')).toHaveLength(rows.length);
    expect(body.querySelector('button')).toBeNull();
    expect(body.innerHTML).not.toContain('Synthetic-locality');
    expect(
      body.querySelector('.genome-lead')?.textContent.startsWith(String(rows.length) + ' '),
    ).toBe(true);
  });

  it('Given a mother and son, Then they come first, each leading to the other, in plain words', () => {
    const { data, rows } = region(3);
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
    const card = regionCard(data, rows, byRelatives(people));
    expect(card.title).toBe('Ancient genomes in this region');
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
    // Off-card relatives keep their relationship without a source identifier.
    expect(entries[0]?.textContent).toContain('Brother of someone outside this list');
    expect(entries[0]?.querySelectorAll('button')).toHaveLength(1);
    entries[0]?.querySelector('button')?.click();
    expect(document.activeElement).toBe(entries[1]);
  });

  it('Given the card, Then what needs a glossary is folded, and the studies are named and linked', () => {
    const { data, rows } = region(9);
    const card = regionCard(
      data,
      rows,
      rows.map((row) => person(String(row), {})),
    );
    const body = open(card.guide);
    const plain = body.cloneNode(true) as HTMLElement;
    for (const fold of plain.querySelectorAll('details')) fold.remove();
    expect(plain.textContent).not.toMatch(/mtDNA|SNP|coverage|Synthetic-locality_/);
    const researchers = [...body.querySelectorAll('details')].at(-1);
    expect(researchers?.textContent).toMatch(/For researchers.*mtDNA lines.*22,433 SNPs/s);
    expect(card.links.map((link) => link.label)).toEqual([
      'KeyNature2020',
      'KeyCell2021',
      'Allen Ancient DNA Resource',
    ]);
    expect(card.facts).toEqual([]);
  });

  it('Given many people, Then the first few show, the rest a tap away, and a relative among them unfolds the list', () => {
    const { data, rows } = region(10);
    const card = regionCard(
      data,
      rows,
      rows.map((row) => person(`I${String(row)}`, row === 0 ? { kin: 'first-degree I9' } : {})),
    );
    const body = open(card.guide);
    const more = body.querySelector('details');
    expect(more?.querySelector('summary')?.textContent).toBe('Meet 4 more');
    expect(more?.open).toBe(false);
    body.querySelector<HTMLButtonElement>('.genome-people button')?.click();
    expect(more?.open).toBe(true);
    expect(document.activeElement?.textContent).toContain('Person 10');
  });

  it('Given one person of no plain date with distant relatives, Then the numeric age and count remain', () => {
    const { data, rows } = region(1);
    const body = open(
      regionCard(data, rows, [
        person('I0', { date: '12000 BP', kin: '2 relatives, second-degree or further' }),
      ]).guide,
    );
    expect(body.querySelector('.genome-lead')?.textContent).toBe(
      '1 person whose DNA has been read.',
    );
    expect(body.textContent).toContain('12000 BP');
    expect(body.textContent).toContain('2 distant relatives found');
  });

  it('Given their file cannot be had, Then it says so, with the studies still linked', () => {
    const { data, rows } = region(2);
    const card = regionCard(data, rows, []);
    expect(open(card.guide).textContent).toContain('could not be loaded');
    expect(card.links).toHaveLength(2);
  });
});
