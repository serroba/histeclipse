import { describe, expect, it, vi } from 'vitest';

import { centreCard } from './centreCard';

const goes = () => ({
  closer: vi.fn(),
  fromEarth: vi.fn(),
  photo: vi.fn(),
  play: vi.fn(),
  leave: vi.fn(),
});

describe('the card of the stars round Sagittarius A*', () => {
  it('says what is seen and how it is known, with steps to pause, lay the picture over, stand back and leave', () => {
    const go = goes();
    const card = centreCard(go, { playing: true, withPhoto: false });
    expect(card.title).toBe('The stars round Sagittarius A*');
    expect(card.facts.map(([label]) => label)).toEqual([
      'What',
      'The black hole',
      'How fast',
      'How we know',
    ]);
    expect(card.links.map(({ href }) => href)).toEqual([
      'https://doi.org/10.3847/1538-4357/aa5c41',
      'https://doi.org/10.3847/2041-8213/ac6674',
    ]);
    expect(card.related?.map(({ label }) => label)).toEqual([
      'Pause the stars',
      'Lay the telescope’s picture over it',
      'See it as from Earth',
      'Stand back to see the orbits',
      'Back to Earth',
    ]);
    for (const step of card.related ?? []) step.run();
    expect(Object.values(go).every((run) => run.mock.calls.length === 1)).toBe(true);
    expect(card.note).not.toContain('CC BY');
    const paused = centreCard(go, { playing: false, withPhoto: false });
    expect(paused.related?.[0]?.label).toBe('Play the stars');
  });

  it('with the picture laid over, compares it with the model and credits it', () => {
    const card = centreCard(goes(), { playing: true, withPhoto: true });
    const picture = card.facts.find(([label]) => label === 'The picture')?.[1];
    expect(picture).toContain('51.8 ± 2.3');
    expect(picture).toContain('52.8');
    expect(card.note).toContain('EHT Collaboration, via ESO, CC BY 4.0');
    expect(card.related?.[1]?.label).toBe('Take the picture away');
  });

  it('shows the black hole’s pictures once had, and none before', () => {
    const pictures = {
      heading: 'The evidence, in pictures',
      source: 'ESO',
      licence: 'CC BY 4.0',
      licenceUrl: '',
      pictures: [],
    };
    expect(centreCard(goes(), { playing: true, withPhoto: false, pictures }).pictures).toBe(
      pictures,
    );
    expect('pictures' in centreCard(goes(), { playing: true, withPhoto: false })).toBe(false);
  });
});
