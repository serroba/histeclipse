// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { GalaxyTopic } from '../../state/slices/galaxy';
import type { GalaxyRow } from './galaxyRows';
import { counted, hereBody, type GalaxyFound } from './hereBody';

const row = (name: string, kind = 'quiet'): GalaxyRow => ({
  name,
  kind,
  to: { 'data-pick': `galaxy:${name}` },
});

const found = (groups: GalaxyFound['groups']): GalaxyFound => ({
  at: [100, 100],
  radius: 24,
  groups,
  total: groups.reduce((sum, { count }) => sum + count, 0),
  only: null,
});

describe('“Here” in the Galaxy’s drawer (#2334)', () => {
  it('says how many of each kind there are, in words', () => {
    expect(counted('black-holes', 1)).toBe('1 black hole');
    expect(counted('black-holes', 82)).toBe('82 black holes');
    expect(counted('stars', 117_956)).toBe('117,956 stars');
    expect(counted('nebulae', 4)).toBe('4 nebulae');
    expect(counted('planets', 1)).toBe('1 star with planets');
    expect(counted('arms', 2)).toBe('2 arms');
  });

  it('lists each kind under its count: the first three, then the way to them all', () => {
    const open = vi.fn<(topic: GalaxyTopic) => void>();
    const body = hereBody(open);
    expect(body.root.hidden).toBe(true);
    body.fill(
      found([
        { kind: 'stars', count: 9, members: [row('The Sun', 'sun')] },
        {
          kind: 'black-holes',
          count: 5,
          members: ['a', 'b', 'c', 'd', 'e'].map((name) => row(name)),
        },
      ]),
    );
    expect([...body.root.querySelectorAll('h3')].map((each) => each.textContent)).toEqual([
      '9 stars',
      '5 black holes',
    ]);
    const lists = [...body.root.querySelectorAll('ul')].map((list) =>
      [...list.querySelectorAll('strong')].map((each) => each.textContent),
    );
    expect(lists).toEqual([
      ['The Sun', 'Nearby stars'],
      ['a', 'b', 'c', 'All black holes'],
    ]);
    // A finger's words, or with a mouse the same patch in a mouse's words (#2343).
    const said = (mouse: boolean): string => {
      const media = vi
        .spyOn(window, 'matchMedia')
        .mockReturnValue({ matches: mouse } as MediaQueryList);
      const here = hereBody(vi.fn());
      here.fill(found([]));
      media.mockRestore();
      return here.root.querySelector('p')?.textContent ?? '';
    };
    expect(said(false)).toContain('finger');
    expect(said(true)).toContain('clicked');
    // A line is a pick, as it is in its topic's list.
    expect(body.root.querySelector<HTMLElement>('[data-pick="galaxy:a"]')).not.toBeNull();

    body.root.querySelector<HTMLButtonElement>('[data-here-all="black-holes"]')?.click();
    expect(open).toHaveBeenCalledWith('black-holes');
    // The stars have no list to open: their last line goes in among them, a pick like the rest.
    const stars = body.root.querySelector<HTMLButtonElement>('[data-here-all="stars"]');
    expect(stars?.dataset['pick']).toBe('galaxy:nearby');
    stars?.click();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('is filled afresh by each tap', () => {
    const body = hereBody(vi.fn());
    body.fill(found([{ kind: 'nebulae', count: 2, members: [row('Carina'), row('Lagoon')] }]));
    body.fill(found([{ kind: 'arms', count: 1, members: [row('Local arm', 'arm')] }]));
    expect([...body.root.querySelectorAll('h3')].map((each) => each.textContent)).toEqual([
      '1 arm',
    ]);
    expect(body.root.querySelectorAll('li')).toHaveLength(2);
  });
});
