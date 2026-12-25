import { describe, expect, it } from 'vitest';

import type { Person } from '../../data/genomePeople';
import { ageText, peopleSpan, relativesOf, spanOf, spanText, whoText, whoTheyWere } from './words';

function person(given: {
  date?: string;
  sex?: 'female' | 'male';
  kin?: string;
  age?: string;
}): Person {
  const { date = '1800-1900 CE', sex = null, kin = null, age = null } = given;
  return [
    'I1',
    'A cave',
    null,
    date,
    null,
    sex,
    null,
    null,
    null,
    null,
    null,
    kin,
    null,
    null,
    age,
  ];
}

describe('when people lived, as the AADR writes it', () => {
  it.each([
    ['1800-1900 CE', '1800–1900 CE'],
    ['4842-4551 calBCE (5855±55 BP, Lyon-5881)', '4842–4551 BCE'],
    ['50 BCE - 100 CE', '50 BCE–100 CE'],
    ['91 calBCE - 60 calCE (2010±30 BP)', '91 BCE–60 CE'],
    ['36calBCE - 66calCE', '36 BCE–66 CE'],
    ['400–300 BCE', '400–300 BCE'],
    ['3361-3103 cal BCE (4520±30 BP)', '3361–3103 BCE'],
    ['1650 CE', '1650 CE'],
  ])('Given %s, Then it reads %s', (date, text) => {
    const span = spanOf(date);
    expect(span && spanText(span)).toBe(text);
  });

  it.each(['12000–11000 BP', '>1950 calBCE (x)', '300-400 BCE', ''])(
    'Given %s, which is not such a range, Then none is made up',
    (date) => {
      expect(spanOf(date)).toBeNull();
    },
  );

  it('Given several people, Then the span holds them all; with no dates, there is none', () => {
    const span = peopleSpan([person({ date: '50 BCE - 100 CE' }), person({ date: '200-100 BCE' })]);
    expect(span).toEqual({ from: -200, to: 100 });
    expect(peopleSpan([person({ date: 'unclear' })])).toBeNull();
  });
});

describe('who someone was', () => {
  it.each([
    ['female', 'adult (middle); 20-49 yrs', 'Woman', 'about 20–49 years old'],
    ['male', 'subadult (juvenile); 7 yrs', 'Boy', 'about 7 years old'],
    ['male', 'subadult (infant)', 'Baby boy', null],
    ['female', 'subadult (adolescent)', 'Teenage girl', null],
    ['female', 'subadult', 'Girl', null],
    ['male', 'adult; 30+ yrs; male', 'Man', 'over 30 years old'],
    // Its "male" is the bones' sex, not an age: a child is not called a man.
    ['male', 'male', 'Male', null],
    ['female', undefined, 'Female', null],
    [undefined, 'adult', 'Adult', null],
    [undefined, undefined, 'Person', null],
  ] as const)('Given %s and "%s", Then %s, %s', (sex, age, who, years) => {
    const someone = person({ ...(sex && { sex }), ...(age && { age }) });
    expect(whoText(someone)).toBe(who);
    expect(ageText(someone)).toBe(years);
  });
});

describe('their relatives', () => {
  it.each([
    ['female', 'mother-son', 'Mother of'],
    ['male', 'son-mother', 'Son of'],
    [undefined, 'mother-son', 'Mother and son, with'],
    ['male', 'father-daughter', 'Father of'],
    ['female', 'daughter-father', 'Daughter of'],
    [undefined, 'father-daughter', 'Father and daughter, with'],
    // Two of one sex: the file does not say which was the parent.
    ['male', 'father-son', 'Father and son, with'],
    ['female', 'mother-daughter', 'Mother and daughter, with'],
    [undefined, 'Parent-offspring', 'Parent and child, with'],
    ['male', 'brothers', 'Brother of'],
    ['female', 'sisters', 'Sister of'],
    ['female', 'siblings', 'Sister of'],
    ['male', 'siblings', 'Brother of'],
    [undefined, 'siblings', 'Brother or sister of'],
    ['male', 'first-degree', 'Parent, child, brother or sister of'],
  ] as const)('Given a %s and "%s", Then "%s"', (sex, relation, how) => {
    const found = relativesOf(
      person({ ...(sex && { sex }), kin: `${relation} I2; 3 more relatives` }),
    );
    expect(found).toEqual({ close: [{ how, id: 'I2' }], more: 3 });
  });

  it('Given only distant ones, or none, Then they are counted', () => {
    expect(relativesOf(person({ kin: '1 relative, second-degree or further' }))).toEqual({
      close: [],
      more: 1,
    });
    expect(relativesOf(person({}))).toEqual({ close: [], more: 0 });
  });

  it('Given a relation that names nobody, Then no relative is made up from it', () => {
    expect(relativesOf(person({ kin: 'brothers; sisters I2' }))).toEqual({
      close: [{ how: 'Sister of', id: 'I2' }],
      more: 0,
    });
  });
});

describe('the people of a place in a sentence', () => {
  it('Given women, a man and one untold, Then all are counted, with their relatives', () => {
    const people = [
      person({ sex: 'female' }),
      person({ sex: 'female' }),
      person({ sex: 'male', kin: 'brothers I2' }),
      person({}),
    ];
    expect(whoTheyWere(people)).toBe(
      '2 female and 1 male, by their DNA; 1 could not be told. Relatives have been found for 1 person.',
    );
  });

  it('Given a family, or nobody whose sex is known, Then it says so', () => {
    const son = person({ sex: 'male', kin: 'mother-son I2' });
    expect(whoTheyWere([son, son])).toBe(
      '2 male, by their DNA. Relatives have been found for all of them.',
    );
    expect(whoTheyWere([person({})])).toBe(
      'The source does not say whether they were female or male.',
    );
  });
});
