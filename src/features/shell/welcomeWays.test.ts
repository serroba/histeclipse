import { describe, expect, it, vi } from 'vitest';
import { destinationAnchor, TYRANNOSAURUS, welcomeAnchor } from '../../explore/destinations';
import { welcomeWays } from './welcomeWays';

describe('welcomeWays (#1917)', () => {
  it('leads each way in to a route the site already has', () => {
    const birds = vi.fn();
    const click = vi.fn();
    const explore = { click } as unknown as HTMLElement;
    const openAnchor = vi.fn();
    const cosmos = vi.fn();
    const ways = welcomeWays({ birds, openAnchor, cosmos, explore });
    ways.birds();
    ways.explore();
    ways.eclipse();
    ways.dinosaurs();
    ways.cosmos();
    expect(birds).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(openAnchor.mock.calls.map((call: unknown[]) => call[0])).toEqual([
      welcomeAnchor(),
      destinationAnchor(TYRANNOSAURUS),
    ]);
    // The cosmic web as Explore opens it: the DESI survey beyond the Milky Way.
    expect(cosmos).toHaveBeenCalledWith('desi');
  });
});
