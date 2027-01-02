/** Life's finds as a story's tests see them. Imported by tests only. */

import { vi } from 'vitest';

import type { MarkerCardContent } from '../ui/markerCard';
import type { Finds } from './findsTold';

/** Each find told of is added to `cards`. */
export function fakeFinds(cards: MarkerCardContent[]): Finds {
  let told: string | null = null;
  return {
    told: () => told,
    go: vi.fn(),
    tell(find, card) {
      told = find;
      cards.push(card);
    },
    wait: vi.fn(),
    restore: vi.fn(),
    leave() {
      told = null;
    },
  };
}
