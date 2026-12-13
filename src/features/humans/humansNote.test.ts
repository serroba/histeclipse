import { describe, expect, it } from 'vitest';

import { note } from './humansNote';

const noop = (): void => undefined;

describe('the Humans note (#1644)', () => {
  it('Given a claim naming a study, When the note lists it, Then the study links to its DOI', () => {
    const blocks = note(
      {
        sites: [],
        questions: [],
        others: [
          {
            text: '2.8 million years ago: dated after [DiMaggio et al.](doi:10.1126/science.aaa1415)',
            citation: 'Villmoare et al. 2015, Science',
            doi: '10.1126/science.aaa1343',
            reached: true,
          },
        ],
      },
      [],
      { scenario: 'off', name: null, share: null },
      noop,
      { species: noop, route: noop, only: noop, pick: noop },
      'all',
      null,
      noop,
    );
    const parts = blocks.flatMap((block) =>
      typeof block === 'object' && 'list' in block ? block.list.flatMap((item) => item.parts) : [],
    );
    expect(parts).toContainEqual({
      text: 'DiMaggio et al.',
      href: 'https://doi.org/10.1126/science.aaa1415',
    });
    expect(parts).toContainEqual({
      text: 'Villmoare et al. 2015, Science',
      href: 'https://doi.org/10.1126/science.aaa1343',
    });
    expect(parts.filter((part) => typeof part === 'string').join('')).not.toContain('](');
  });
});
