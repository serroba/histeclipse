import { describe, expect, it } from 'vitest';

import { closeTarget, famousClose, neighbourClose, neighbourTarget } from './closeTargets';
import { FAMOUS, famousTarget } from './famousObjects';
import { NEIGHBOURS } from './neighbours';

describe('the bodies beyond the Galaxy the camera can turn round (#2036)', () => {
  it.each(FAMOUS)('goes to $name as its view from Earth does', (item) => {
    expect(closeTarget(famousClose(item))).toEqual(famousTarget(item));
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
