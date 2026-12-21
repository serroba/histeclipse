import { describe, expect, it } from 'vitest';

import {
  closeTarget,
  famousClose,
  famousCloseTarget,
  famousInSpace,
  neighbourClose,
  neighbourCloseTarget,
  neighbourInSpace,
  neighbourOutline,
  neighbourTarget,
} from './closeTargets';
import { FAMOUS, famousByKey, famousTarget } from './famousObjects';
import { famousPicture, famousPictureSky } from './famousPictures';
import { nearbyPicture, nearbyPictureSky } from './nearbyPictures';
import { NEIGHBOURS } from './neighbours';
import { GLOW_REACH, pictureStandOff } from './pictureInSpace';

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
    expect('url' in shown && shown.url).toBe(famousPicture('cartwheel')?.large);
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
      if (close !== null) expect(closeTarget(close)).toEqual(neighbourCloseTarget(item));
    }
    expect(closeTarget({ kind: 'galaxy', id: 'lmc' })).toBeUndefined();
  });

  it('faces a nearby galaxy’s picture in space where it has one, its middle held (#2037)', () => {
    const m51 = NEIGHBOURS.find(({ id }) => id === 'm51');
    const shown = m51 && neighbourInSpace(m51);
    if (!m51 || !shown || !('url' in shown)) throw new Error('no picture of M51 in space');
    expect(shown.url).toBe(nearbyPicture('m51')?.large);
    const target = neighbourCloseTarget(m51);
    expect(target).toMatchObject({
      ra: nearbyPictureSky('m51')?.ra,
      dec: nearbyPictureSky('m51')?.dec,
      distanceMly: m51.distanceMly,
      standOff: pictureStandOff(shown.placed),
      facing: true,
    });
    // Its picture is some 78,000 light-years across.
    expect(target.standOff).toBeCloseTo(0.134, 2);
  });

  it('fills a nearby galaxy’s outline with a glow where it has no picture placed (#2037)', () => {
    const glows = NEIGHBOURS.flatMap((item) => {
      const shown = neighbourInSpace(item);
      return shown !== null && 'glow' in shown ? [item.id] : [];
    });
    expect(glows).toEqual(['m32', 'm110', 'ngc253', 'm81', 'ngc5128', 'ngc4993', 'ngc4889']);
    const m81 = NEIGHBOURS.find(({ id }) => id === 'm81');
    if (!m81) throw new Error('no M81');
    const outline = neighbourOutline(m81);
    // RC3's 26.9′, a glow reaching past it as its marker's does, its long axis up at 157°.
    expect(outline.height).toBeCloseTo(10 ** 2.43 * 6 * GLOW_REACH, 0);
    expect(outline.width / outline.height).toBeCloseTo(m81.axisRatio);
    expect(outline).toMatchObject({ ra: m81.ra, dec: m81.dec, up: 157 });
    expect(neighbourInSpace(m81)).toMatchObject({ id: 'm81', glow: '#98dfff' });
    const round = NEIGHBOURS.find(({ id }) => id === 'ngc4993');
    if (!round) throw new Error('no NGC 4993');
    expect(neighbourOutline(round)).toMatchObject({ up: 0 });
    expect(neighbourOutline(round).width).toBe(neighbourOutline(round).height);
  });

  it('places nothing in space for the Magellanic Clouds, and looks past them from Earth', () => {
    for (const item of NEIGHBOURS.filter((galaxy) => neighbourClose(galaxy) === null)) {
      expect(neighbourInSpace(item)).toBeNull();
      expect(neighbourCloseTarget(item)).toEqual(neighbourTarget(item));
    }
  });

  it('knows no body it has not got', () => {
    expect(closeTarget({ kind: 'famous', id: 'nowhere' })).toBeUndefined();
    expect(closeTarget({ kind: 'galaxy', id: 'nowhere' })).toBeUndefined();
  });
});
