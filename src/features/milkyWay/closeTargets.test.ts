import { describe, expect, it } from 'vitest';

import {
  closeTarget,
  famousClose,
  famousCloseTarget,
  famousInSpace,
  neighbourClose,
  neighbourTarget,
} from './closeTargets';
import { FAMOUS, famousByKey, famousTarget } from './famousObjects';
import { famousPicture, famousPictureSky } from './famousPictures';
import { NEIGHBOURS } from './neighbours';
import { pictureStandOff } from './pictureInSpace';

describe('the bodies beyond the Galaxy the camera can turn round (#2036)', () => {
  it.each(FAMOUS)('goes to $name as its card’s “Zoom to it” does', (item) => {
    expect(closeTarget(famousClose(item))).toEqual(famousCloseTarget(item));
  });

  it.each(FAMOUS.filter((item) => famousInSpace(item) === null))(
    'stands beyond $name, with no picture in space, as its view from Earth does',
    (item) => {
      expect(famousCloseTarget(item)).toEqual(famousTarget(item));
    },
  );

  it('faces a picture in space from Earth’s side, its middle held, framed to fill the view', () => {
    const item = famousByKey('famous-cartwheel');
    const shown = item && famousInSpace(item);
    if (!item || !shown) throw new Error('no Cartwheel in space');
    expect(shown.id).toBe('cartwheel');
    expect(shown.url).toBe(famousPicture('cartwheel')?.large);
    const target = famousCloseTarget(item);
    expect(target).toEqual({
      ...famousTarget(item),
      ra: famousPictureSky('cartwheel')?.ra,
      dec: famousPictureSky('cartwheel')?.dec,
      standOff: pictureStandOff(shown.placed),
      facing: true,
    });
    // Half a million light-years off, for a galaxy some 150,000 across.
    expect(target.standOff).toBeGreaterThan(0.3);
    expect(target.standOff).toBeLessThan(0.8);
  });

  it('goes to each nearby galaxy beyond the Magellanic Clouds', () => {
    const near = NEIGHBOURS.filter((item) => neighbourClose(item) === null).map(({ id }) => id);
    expect(near).toEqual(['lmc', 'smc']);
    for (const item of NEIGHBOURS) {
      const close = neighbourClose(item);
      if (close !== null) expect(closeTarget(close)).toEqual(neighbourTarget(item));
    }
    expect(closeTarget({ kind: 'galaxy', id: 'lmc' })).toBeUndefined();
  });

  it('knows no body it has not got', () => {
    expect(closeTarget({ kind: 'famous', id: 'nowhere' })).toBeUndefined();
    expect(closeTarget({ kind: 'galaxy', id: 'nowhere' })).toBeUndefined();
  });
});
