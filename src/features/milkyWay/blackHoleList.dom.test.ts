// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';

import data from '../../../public/data/black-holes.json' with { type: 'json' };
import type { BlackHole } from '../../data/blackHoles';
import { blackHoleList } from './blackHoleList';

const holes = data.holes as readonly BlackHole[];
const dialog = () => document.querySelector<HTMLDialogElement>('.black-holes');
const names = () => [...(dialog()?.querySelectorAll('li strong') ?? [])].map((n) => n.textContent);
const press = (label: string) => {
  [...(dialog()?.querySelectorAll('button') ?? [])]
    .find((button) => button.textContent === label)
    ?.click();
};

describe('the list of the Milky Way’s black holes', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it('lists the 82 weighed and the disputed one, the nearest first', () => {
    blackHoleList(vi.fn()).show(holes, null);
    expect(names()).toHaveLength(83);
    expect(names()[0]).toBe('Gaia BH27');
    expect(names()).toContain('Sagittarius A*');
    const disputed = dialog()?.querySelector('[data-hole="omega-centauri"]');
    expect(disputed?.textContent).toContain('A middleweight, if it is there');
    expect(disputed?.textContent).toContain('Disputed');
    expect(disputed?.textContent).toContain('17,700 light-years');
  });

  it('offers a stream only where the close-up can follow it', () => {
    blackHoleList(vi.fn()).show(holes, null);
    const streams = [...(dialog()?.querySelectorAll('li') ?? [])].filter((row) =>
      row.textContent.includes('Follow the gas stream'),
    );
    expect(streams.map((row) => row.querySelector('strong')?.textContent)).toEqual([
      'V616 Monocerotis',
      'XTE J1118+480',
      'MAXI J1820+070',
    ]);
  });

  it('puts the heaviest first when asked, the giant at the head', () => {
    blackHoleList(vi.fn()).show(holes, null);
    press('Heaviest');
    expect(names().slice(0, 3)).toEqual(['Sagittarius A*', 'Omega Centauri', 'Gaia BH52']);
    expect(dialog()?.querySelector('[aria-pressed="true"]')?.textContent).toBe('Heaviest');
  });

  it('groups them by kind, with how many of each', () => {
    blackHoleList(vi.fn()).show(holes, null);
    press('Kind');
    expect([...(dialog()?.querySelectorAll('h3') ?? [])].map((h) => h.textContent)).toEqual([
      'The giant at the centre (1)',
      'A middleweight, if it is there (1)',
      'Quiet, with a star (57)',
      'Feeding, seen in X-rays (22)',
      'Alone in space (2)',
    ]);
  });

  it('closes and goes to the one chosen', () => {
    const choose = vi.fn();
    const list = blackHoleList(choose);
    list.show(holes, null);
    dialog()?.querySelector<HTMLButtonElement>('li button')?.click();
    expect(choose).toHaveBeenCalledWith('gaia-bh27');
    expect(list.isOpen()).toBe(false);
  });

  it('says it is loading, offers to try again, then fills', () => {
    const retry = vi.fn();
    const list = blackHoleList(vi.fn());
    list.show(null, { state: 'loading' });
    expect(dialog()?.textContent).toContain('Loading…');
    list.show(null, { state: 'failed', retry });
    press('Try again');
    expect(retry).toHaveBeenCalledOnce();
    list.show(holes, null);
    expect(names()).toHaveLength(83);
    dialog()?.querySelector<HTMLButtonElement>('.black-holes-close')?.click();
    expect(list.isOpen()).toBe(false);
  });
});
