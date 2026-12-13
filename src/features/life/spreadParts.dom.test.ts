// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { loadLifeSpread, type SpreadLineage } from './lifeSpread';
import { markSpread, spreadSection } from './spreadParts';
import { linksIn } from '../../test/links';
import { plainText } from '../../sources/cite';

const body = readFileSync('public/data/life-stories/spread.json', 'utf8');
const spread = await loadLifeSpread('spread.json', () => Promise.resolve(new Response(body)));
const [songbirds, parrots] = spread.lineages;
if (songbirds === undefined || parrots === undefined) throw new Error('no lineages');

function drawn(lineage: SpreadLineage, goTo = vi.fn()) {
  const root = document.createElement('div');
  root.append(...spreadSection(lineage, goTo));
  const all = (selector: string): HTMLElement[] => [
    ...root.querySelectorAll<HTMLElement>(selector),
  ];
  return { root, all, goTo };
}

describe('what DNA says, in a story’s panel', () => {
  it('has a heading, whose spread it is, what it is, and each study apart', () => {
    const { root, all } = drawn(songbirds);
    expect(root.querySelector('h3')?.textContent).toBe('What DNA says');
    expect(root.querySelector('.life-spread-title')?.textContent).toBe(
      'Out of Australia: the perching birds and the songbirds',
    );
    expect(root.querySelector('.life-note')?.textContent).toMatch(/^The fossils above are where/);
    expect(all('.life-spread-view h4').flatMap((each) => linksIn(each))).toEqual([
      { label: 'Oliveros et al. 2019', href: 'https://doi.org/10.1073/pnas.1813206116' },
      { label: 'Moyle et al. 2016', href: 'https://doi.org/10.1038/ncomms12709' },
    ]);
    expect(all('.life-spread-view')[0]?.querySelectorAll('li[data-ma]')).toHaveLength(6);
    expect(all('.life-spread-notes')[0]?.children).toHaveLength(3);
  });

  it('has one study’s two datings apart, and no list of notes where a view has none', () => {
    const { all } = drawn(parrots);
    expect(all('.life-spread-view h4').map((each) => each.textContent)).toEqual([
      plainText('[Wright et al. 2008](wright2008), dated from New Zealand’s parting'),
      plainText('[Wright et al. 2008](wright2008), dated from the oldest fossils'),
    ]);
    expect(all('.life-spread-view')[1]?.querySelector('.life-spread-notes')).toBeNull();
  });

  it('goes to a moment’s time, the globe turned to the land reached, else to where it was', () => {
    const { all, goTo } = drawn(songbirds);
    const moments = all('.life-spread-view')[0]?.querySelectorAll<HTMLElement>('.life-chapter');
    // The perching birds arise in Australia: no way on, so the globe turns to Australia then.
    moments?.[0]?.click();
    expect(goTo).toHaveBeenLastCalledWith(47, {
      latitude: expect.any(Number) as number,
      longitude: expect.any(Number) as number,
    });
    const arose = goTo.mock.calls.at(-1)?.[1] as { latitude: number };
    expect(arose.latitude).toBeLessThan(-30);
    expect(moments?.[0]?.textContent).not.toContain('Drawn on the globe');
    // Songbirds reach Eurasia: the globe turns to Asia, and the way is said to be drawn.
    moments?.[4]?.click();
    const reached = goTo.mock.calls.at(-1) as [number, { latitude: number }];
    expect(reached[0]).toBe(27);
    expect(reached[1].latitude).toBeGreaterThan(20);
    expect(moments?.[4]?.textContent).toContain('Drawn on the globe at 27 million years ago.');
  });

  it('marks each moment past, now or to come by the step of the time shown', () => {
    const { root, all } = drawn(songbirds);
    const marked = (name: string): (string | null)[] =>
      all('.life-spread-moments > li')
        .filter((item) => item.classList.contains(name))
        .map((item) => item.getAttribute('data-ma'));
    markSpread(root, 26, 5);
    expect(marked('is-now')).toEqual(['27', '24', '23']);
    expect(marked('is-past')).toEqual(['47', '44', '39', '38']);
    markSpread(root, null, 5);
    expect(marked('is-now')).toEqual([]);
    expect(marked('is-past')).toEqual([]);
  });
});
