import { describe, expect, it } from 'vitest';

import {
  type BodyModel,
  GRADES,
  type Grade,
  type Part,
  bodyProblems,
  partSources,
} from './contract';

const shape: Part = {
  part: 'shape',
  grade: 'imagined',
  note: 'Its depth is not measured, so it is shown flat.',
  sources: [],
};
const place: Part = {
  part: 'place',
  grade: 'workedOut',
  note: 'From its redshift ([Hickson et al. 1992](hickson1992)).',
  sources: [],
  error: '± 5%',
};

const body = (...parts: Part[]): BodyModel => ({ id: 'famous-test', name: 'Test', parts });

describe('the grades', () => {
  it('runs firmest first, so the lens can peel them back in order', () => {
    expect(GRADES).toEqual(['seen', 'workedOut', 'modelled', 'imagined']);
  });
});

describe('the rules for a body’s parts', () => {
  it('passes a body whose every part is graded, said and sourced', () => {
    expect(bodyProblems(body(shape, place))).toEqual([]);
  });

  it('asks every body for its shape, even when only imagined', () => {
    expect(bodyProblems(body(place))).toEqual(['Test: no shape part']);
  });

  it('lets only an Imagined part rest on no source, and asks it why', () => {
    const seen: Part = { part: 'surface', grade: 'seen', note: 'A picture.', sources: [] };
    expect(bodyProblems(body(shape, seen))).toEqual(['Test: surface: Seen on no source']);
    expect(bodyProblems(body({ ...shape, note: ' ' }))).toEqual([
      'Test: shape: Imagined without saying why',
    ]);
    expect(bodyProblems(body(shape, { ...place, note: '' }))).toEqual([
      'Test: place: Worked out without saying how',
      'Test: place: Worked out on no source',
    ]);
  });

  it('asks a Worked-out part for its error', () => {
    const unbounded: Part = { part: 'place', grade: 'workedOut', note: place.note, sources: [] };
    expect(bodyProblems(body(shape, unbounded))).toEqual([
      'Test: place: Worked out with no error stated',
    ]);
    expect(bodyProblems(body(shape, { ...place, error: ' ' }))).toEqual([
      'Test: place: Worked out with no error stated',
    ]);
  });

  it('rejects a source the registry does not hold, cited or listed', () => {
    const unknown: Part = { ...place, note: 'From [a paper](noSuchPaper1999).' };
    expect(bodyProblems(body(shape, unknown))).toEqual([
      'Test: place: no source "noSuchPaper1999" in the registry',
    ]);
  });

  it('rejects a grade outside the four', () => {
    const odd = { ...shape, grade: 'guessed' as Grade };
    expect(bodyProblems(body(odd))).toEqual(['Test: shape: no grade']);
  });

  it('describes each part of each piece once', () => {
    const behind: Part = { ...place, of: 'the quasar behind it' };
    expect(bodyProblems(body(shape, place, behind))).toEqual([]);
    expect(bodyProblems(body(shape, place, place))).toEqual(['Test: place of it: described twice']);
  });
});

describe('what a part rests on', () => {
  it('counts the sources it lists and those its note and error cite, once each', () => {
    expect(
      partSources({
        ...place,
        sources: ['hickson1992'],
        error: 'Its rate is argued ([Planck (2020)](planck2018Cosmology)).',
      }),
    ).toEqual(['hickson1992', 'planck2018Cosmology']);
  });
});
