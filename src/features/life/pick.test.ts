import { describe, expect, it } from 'vitest';

import { lifePick, lifeView, pickedLife } from './pick';

describe('an animal’s story as a pick (#1436)', () => {
  it('Given a story with a kind picked out, Then its pick reads back as that story', () => {
    const key = lifePick('mammals', 41045, 41066);
    expect(key).toBe('life:mammals-41045-41066');
    expect(pickedLife(key)).toEqual({ group: 'mammals', pbdb: 41045, focus: 41066 });
  });

  it('Given a lineage’s own story, Then it reads back with no kind picked out', () => {
    expect(pickedLife(lifePick('dinosaurs', 52775, null))).toEqual({
      group: 'dinosaurs',
      pbdb: 52775,
      focus: null,
    });
  });

  it('Given another feature’s pick or no group of the stories, Then it is not a story', () => {
    expect(pickedLife('extinction:meishan')).toBeNull();
    expect(pickedLife('life:insects-1')).toBeNull();
    expect(pickedLife('life:mammals')).toBeNull();
  });
});

describe('an animal’s story as a link (#1436)', () => {
  it('Given a story, Then its link names its group, its lineage and the kind picked out', () => {
    expect(lifeView('mammals', 41045, 41066)).toBe('life=mammals:41045:41066');
    expect(lifeView('dinosaurs', 52775, null)).toBe('life=dinosaurs:52775');
  });
});
