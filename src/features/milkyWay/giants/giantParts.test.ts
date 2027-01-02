import { expect, it } from 'vitest';
import { bodyProblems, partSources } from '../../../closeUp/contract';
import { famousBody } from '../bodyModels';
import { FAMOUS } from '../famousObjects';
import { giantParts } from './giantParts';
import { GIANTS } from './giants';

it('grades each part of each giant’s model, and of no other object’s', () => {
  for (const { id } of GIANTS) {
    const parts = giantParts({ id }) ?? [];
    expect(parts.map(({ grade }) => grade)).toEqual(['modelled', 'workedOut', 'imagined']);
    const item = FAMOUS.find((one) => one.id === id);
    if (!item) throw new Error(id);
    const body = famousBody(item);
    expect(body.parts).toEqual(expect.arrayContaining([...parts]));
    expect(bodyProblems(body)).toEqual([]);
  }
  expect(giantParts({ id: 'oj-287' })).toBeUndefined();
});

it('sizes TON 618’s dark middle by the masses on its card', () => {
  const [, size] = giantParts({ id: 'ton-618' }) ?? [];
  expect(size?.note).toContain('About 39 light-days across');
  expect(size?.error).toContain('From 24 to 39 light-days');
  expect(size && partSources(size)).toEqual(['ehtM87PaperI']);
});
