import { expect, it } from 'vitest';

import { futuresOpened } from '../../state/yearsAhead';
import { parseViewState } from '../../state/url';
import { LAST_YEAR, PRESENT_YEAR } from '../../time/present';
import { aheadOffer } from '.';

const at = (query: string) => parseViewState(query, new Date(Date.UTC(PRESENT_YEAR, 5, 1))).state;

it('offers to go on up to today, to ask past it, and nothing once it is open (#2286)', () => {
  expect(aheadOffer(at('t=1950-07-01T12:00Z'))).toBe('go');
  const ahead = at('t=2070-07-01T12:00Z');
  expect(aheadOffer(ahead)).toBe('ask');
  expect(aheadOffer(futuresOpened(ahead))).toBeNull();
  expect(aheadOffer(at(`t=${String(LAST_YEAR + 1)}-07-01T12:00Z`))).toBeNull();
  expect(aheadOffer(at('t=1950-07-01T12:00Z&focus=mars'))).toBeNull();
});
