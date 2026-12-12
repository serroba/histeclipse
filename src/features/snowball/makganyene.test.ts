import { describe, expect, it } from 'vitest';

import { makganyeneCard, makganyeneMark } from './makganyene';

describe('the Makganyene, the first snowball', () => {
  it('is marked where its rocks are today, only near its time', () => {
    expect(makganyeneMark(2430)?.point).toEqual({ latitude: -28.3, longitude: 23 });
    expect(makganyeneMark(2468)?.site.name).toBe('Griqualand West, South Africa');
    expect(makganyeneMark(2420)).not.toBeNull();
    expect(makganyeneMark(2475)).toBeNull();
    expect(makganyeneMark(2400)).toBeNull();
  });

  it('says on its card when, where it lay then, the earlier view, the cause argued, and what is not known', () => {
    const card = makganyeneCard();
    const facts = Object.fromEntries(card.facts);
    expect(facts['Here']).toContain('no plate model drawn here reaches back');
    expect(facts['When']).toContain('2,426 ± 3');
    expect(facts['Then']).toContain('11° ± 6°');
    expect(facts['Earlier view']).toContain('2,200 to 2,300');
    expect(facts['Cause']).toMatch(/^Argued/);
    expect(facts['Lasted']).toMatch(/^Not known/);
    expect(card.note).toContain('Huronian');
    expect(card.action).toBeUndefined();
    expect(card.links.map(({ label }) => label)).toEqual([
      'Gumsley et al. 2017',
      'Evans et al. 1997',
      'Kopp et al. 2005',
      'Warke et al. 2020',
    ]);
  });
});
