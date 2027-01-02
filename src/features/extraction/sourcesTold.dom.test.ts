// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import type { MarkerCardContent } from '../../ui/markerCard';
import type { Tell, Thing } from '../../ui/told/things';
import { sourcesTold } from './sourcesTold';

function told(of: () => MarkerCardContent | null) {
  const tell = vi.fn<Tell>();
  const last = (): Thing | null => tell.mock.lastCall?.[1] ?? null;
  const text = (): string => {
    const thing = last();
    if (thing === null || 'card' in thing) return '';
    return [thing.title, ...thing.body.map(({ textContent }) => textContent)].join('\n');
  };
  return { tell, last, text, sources: sourcesTold('extraction', tell, of) };
}

const people = (): MarkerCardContent => ({
  title: 'People: sources',
  guide: [Object.assign(document.createElement('p'), { textContent: 'Everyone alive.' })],
  facts: [['The record', 'From 1750.']],
  note: 'Scenarios, not forecasts.',
  links: [{ label: 'The United Nations', href: 'https://population.un.org/' }],
});
const gold = (): MarkerCardContent => ({ title: 'Gold: sources', facts: [], links: [] });

describe('where a curve or a metal comes from, told in the corner', () => {
  it('Given they are asked for, Then all of it is told, nothing folded away', () => {
    const { tell, text, sources } = told(people);
    sources.keep('people burned');
    expect(tell).not.toHaveBeenCalled();
    sources.show();
    expect(tell).toHaveBeenCalledTimes(1);
    for (const said of [
      'People: sources',
      'Everyone alive.',
      'From 1750.',
      'Scenarios, not forecasts.',
      'The United Nations',
    ])
      expect(text()).toContain(said);
  });

  it('Given another is picked while they are read, Then its sources take their place', () => {
    let card = people;
    const { tell, last, text, sources } = told(() => card());
    sources.keep('people burned');
    sources.show();
    const before = last()?.key;
    sources.keep('people burned');
    expect(tell).toHaveBeenCalledTimes(1);
    card = gold;
    sources.keep('gold burned');
    expect(text()).toBe('Gold: sources');
    expect(last()?.key).toBe(before);
  });

  it('Given the reader has put them away, Then another picked tells of nothing', () => {
    const { tell, last, sources } = told(people);
    sources.keep('people burned');
    sources.show();
    last()?.away?.();
    sources.keep('gold burned');
    sources.keep(null);
    expect(tell).toHaveBeenCalledTimes(1);
  });

  it('Given they are put away, Then the reader is back at what they asked with', async () => {
    const { last, sources } = told(people);
    const button = document.createElement('button');
    document.body.append(button);
    button.focus();
    sources.keep('people burned');
    expect(sources.open()).toBe(false);
    sources.show();
    expect(sources.open()).toBe(true);
    button.blur();
    last()?.away?.();
    await Promise.resolve();
    expect(document.activeElement).toBe(button);
    expect(sources.open()).toBe(false);
  });

  it('Given its layer goes, Then they go with it, once', () => {
    const { tell, sources } = told(people);
    sources.keep('people burned');
    sources.show();
    sources.keep(null);
    sources.keep(null);
    expect(tell.mock.calls.slice(1)).toEqual([['extraction', null]]);
  });

  it('Given nothing has loaded, Then nothing is told', () => {
    const { tell, sources } = told(() => null);
    sources.keep('gold countries');
    sources.show();
    expect(tell).not.toHaveBeenCalled();
  });
});
