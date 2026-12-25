// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import periods from '../../../public/data/periods.json';
import { mountPeriodsHere } from '.';

const ATHENS = { place: { latitude: 37.98, longitude: 23.73 }, year: -1499 };

function mounted(options: { readonly failing?: boolean } = {}) {
  const answer = { failing: options.failing === true };
  const notify = vi.fn();
  const fetchJson = vi.fn(() =>
    answer.failing
      ? Promise.reject(new Error('offline'))
      : Promise.resolve(new Response(JSON.stringify(periods))),
  );
  const why = vi.fn((_: unknown, label: string) => {
    const mark = document.createElement('button');
    mark.setAttribute('aria-label', label);
    return mark;
  });
  const section = mountPeriodsHere({ base: '/', fetchJson, notify, why });
  const said = () => section.root.querySelector('[data-testid="here-periods-said"]')?.textContent;
  const items = () => [...section.root.querySelectorAll('li')].map((each) => each.textContent);
  const more = section.root.querySelector<HTMLButtonElement>('.here-retry');
  if (more === null) throw new Error('no button');
  return { section, said, items, more, fetchJson, notify, why, answer };
}

describe('the periods named for a place, in About here (#2245)', () => {
  it('asks for nothing until there is a place, and hides where there is none', () => {
    const { section, fetchJson, why } = mounted();
    expect(section.root.hidden).toBe(true);
    section.show(null);
    expect(fetchJson).not.toHaveBeenCalled();
    // Its sources are a tap away, the layer on or not.
    expect(why).toHaveBeenCalledWith('periods', 'Named periods');
    section.show(ATHENS);
    expect(section.root.hidden).toBe(false);
    section.show(null);
    expect(section.root.hidden).toBe(true);
  });

  it('says it is loading, once, then lists the shortest first with years and source', async () => {
    const { section, said, items, more, fetchJson } = mounted();
    section.show(ATHENS);
    section.show({ ...ATHENS, year: -1498 });
    expect(said()).toBe('Loading…');
    expect(fetchJson).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => {
      expect(said()).toBe('Greece in 1499 BCE, the shortest first, each by its source');
    });
    expect(items()).toHaveLength(3);
    for (const item of items()) expect(item).toMatch(/BCE – .+ · .+/);
    more.click();
    expect(items().length).toBeGreaterThan(3);
    expect(items().join(' ')).toContain('Bronze Age');
    expect(more.textContent).toBe('Show fewer');
    more.click();
    expect(items()).toHaveLength(3);
  });

  it('asks for land at sea, and says where no period is named', async () => {
    const { section, said, items, more } = mounted();
    section.show({ place: { latitude: 0, longitude: -30 }, year: -1499 });
    await vi.waitFor(() => {
      expect(said()).toBe('No country here. Tap a place on land to see the periods named there.');
    });
    section.show({ place: { latitude: -33.45, longitude: -70.67 }, year: 1400 });
    expect(said()).toBe('No named periods for Chile in 1400 CE in PeriodO.');
    expect(items()).toEqual([]);
    expect(more.hidden).toBe(true);
  });

  it('says so when they cannot be loaded, and tries again only when asked (#762)', async () => {
    const { section, said, items, more, fetchJson, notify, answer } = mounted({ failing: true });
    section.show(ATHENS);
    await vi.waitFor(() => {
      expect(said()).toBe('Could not load the named periods.');
    });
    expect(notify).toHaveBeenCalledWith('Could not load the named periods: offline');
    section.show({ ...ATHENS, year: -1400 });
    expect(fetchJson).toHaveBeenCalledTimes(1);
    answer.failing = false;
    more.click();
    expect(fetchJson).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => {
      expect(items()).toHaveLength(3);
    });
  });
});
