import { describe, expect, it, vi } from 'vitest';

import type { DepthStar } from '../../data/figureDepths';
import { figureCard } from './figureCard';
import type { FigureInSpace } from './figureInSpace';

function star(hip: number, lightYears: number, certainty: DepthStar['certainty']): DepthStar {
  return {
    hip,
    vmag: 2,
    position: [lightYears, 0, 0],
    lightYears,
    certainty,
    range: [lightYears * 0.8, certainty === 'least' ? null : lightYears * 1.25],
  };
}

function figure(stars: DepthStar[]): FigureInSpace {
  return {
    name: 'Orion',
    stars,
    segments: stars.slice(1).map((to, index) => [stars[index] ?? to, to] as const),
  };
}

const go = () => ({ beside: vi.fn(), sky: vi.fn(), close: vi.fn() });

describe('what is told of a figure in 3D', () => {
  it('says how far apart its stars are, how sure, and steps back to the sky or beside it', () => {
    const steps = go();
    const card = figureCard(
      figure([
        star(1, 26.4, 'sure'),
        star(2, 243, 'sure'),
        star(3, 860, 'rough'),
        star(4, 1734, 'least'),
      ]),
      steps,
    );
    expect(card.title).toBe('Orion in 3D');
    expect(card.facts).toEqual([
      [
        'What',
        'Its 4 stars lie from 26 to 1,730 light-years from the Sun: the farthest 66 times as far as the nearest.',
      ],
      ['Seen from here', expect.stringMatching(/^Only from near the Sun do they line up/)],
      [
        'How sure',
        'Measured by Hipparcos: 2 stars within a fifth, 1 star only roughly, 1 star only as a least distance. The unsure ones are amber, each with a bar over the distances its parallax allows.',
      ],
    ]);
    expect(card.links[0]?.href).toBe('https://heasarc.gsfc.nasa.gov/W3Browse/all/hipparcos.html');
    const [sky, beside, close] = card.related ?? [];
    sky?.run();
    beside?.run();
    close?.run();
    expect([steps.sky, steps.beside, steps.close].map((step) => step.mock.calls.length)).toEqual([
      1, 1, 1,
    ]);
  });

  it('gives no ratio for stars alike in distance, and no amber when all are sure', () => {
    const card = figureCard(figure([star(1, 400, 'sure'), star(2, 640, 'sure')]), go());
    expect(card.facts[0]?.[1]).toBe('Its 2 stars lie from 400 to 640 light-years from the Sun.');
    expect(card.facts[2]?.[1]).toBe('Measured by Hipparcos: 2 stars within a fifth.');
  });

  it('names only the kinds of measure it has', () => {
    const card = figureCard(figure([star(1, 900, 'rough'), star(2, 1500, 'least')]), go());
    expect(card.facts[2]?.[1]).toMatch(
      /^Measured by Hipparcos: 1 star only roughly, 1 star only as a least distance\. The unsure/,
    );
  });
});
