import { describe, expect, it, vi } from 'vitest';

import { centreCard } from './centreCard';

describe('the card of the stars round Sagittarius A*', () => {
  it('says what is seen and how it is known, with steps to pause, stand back and leave', () => {
    const go = { closer: vi.fn(), play: vi.fn(), leave: vi.fn() };
    const card = centreCard(go, true);
    expect(card.title).toBe('The stars round Sagittarius A*');
    expect(card.facts.map(([label]) => label)).toEqual([
      'What',
      'The black hole',
      'How fast',
      'How we know',
    ]);
    expect(card.links[0]?.href).toBe('https://doi.org/10.3847/1538-4357/aa5c41');
    for (const step of card.related ?? []) step.run();
    expect([go.play, go.closer, go.leave].every((run) => run.mock.calls.length === 1)).toBe(true);
    expect(card.related?.[0]?.label).toBe('Pause the stars');
    expect(centreCard(go, false).related?.[0]?.label).toBe('Play the stars');
  });
});
