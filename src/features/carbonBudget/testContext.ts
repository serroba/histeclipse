/** What the carbon budget's tests mount it with: the served files, and what it drew, kept. */

import { readFileSync } from 'node:fs';

import { vi } from 'vitest';

import { loadEmpireCentury } from '../../data/empires';
import type { FeatureContext } from '../feature';
import type { CarbonBudgetNeeds } from './here';

export const fetchServed = (url: string): Promise<Response> =>
  Promise.resolve(new Response(readFileSync(`public${url}`, 'utf8')));

export const century = await loadEmpireCentury('/data/empires/2000.json', fetchServed);

type Fetching = (url: string) => Promise<Response>;
type Spy = ReturnType<typeof vi.fn>;

export function testContext(fetching: Fetching = fetchServed): {
  readonly context: FeatureContext<CarbonBudgetNeeds>;
  readonly drawn: readonly (readonly unknown[])[];
  readonly refresh: Spy;
  readonly setEvenLight: Spy;
  readonly change: Spy;
  readonly travelling: Spy;
} {
  // The panel is added first, then the countries on the globe.
  const drawn: unknown[][] = [];
  const refresh = vi.fn();
  const setEvenLight = vi.fn();
  const change = vi.fn();
  const travelling = vi.fn(() => false);
  const context = {
    base: '/',
    fetchJson: fetching,
    globe: {
      addLayer: () => {
        const updates: unknown[] = [];
        drawn.push(updates);
        return { update: (input: unknown) => updates.push(input) };
      },
    },
    stateBorders: { centuryFor: () => Promise.resolve(century) },
    timeline: { travelling },
    evenLight: { setEvenLight },
    notify: vi.fn(),
    change,
    refresh,
  } as unknown as FeatureContext<CarbonBudgetNeeds>;
  return { context, drawn, refresh, setEvenLight, change, travelling };
}
