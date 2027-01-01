import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { loadTelescopes, type Telescope, type Telescopes } from '../../data/telescopes';
import { defaultViewState, type ViewState } from '../../state/viewState';
import { atSite, heldSite } from './groundSites';

const raw = readFileSync('public/data/telescopes.json', 'utf8');
const record: Telescopes = await loadTelescopes('t.json', () => Promise.resolve(new Response(raw)));
const named = (id: string): Telescope => {
  const found = record.telescopes.find((telescope) => telescope.id === id);
  if (found === undefined) throw new Error(`no ${id}`);
  return found;
};

describe('going to a telescope on the ground (#864)', () => {
  it('Given the view naming one, Then it and those beside it; naming a craft or nothing, none', () => {
    expect(
      heldSite(record, 'subaru')
        ?.near.map(({ id }) => id)
        .sort(),
    ).toEqual(['keck', 'subaru']);
    expect(heldSite(record, 'd01093')).toBeNull();
    expect(heldSite(record, null)).toBeNull();
    expect(heldSite(record, 'webb')).toBeNull();
  });

  it('Given one to go to, Then the view is at its site, about Earth, with the list put away', () => {
    const start = { ...defaultViewState(new Date('2026-01-01T00:00:00Z')), list: 'telescopes' };
    const at = atSite(start as ViewState, named('fast'));
    expect(at).toMatchObject({
      on: { kind: 'site', id: 'fast' },
      focus: 'earth',
      view: 'free',
      list: null,
    });
  });
});
