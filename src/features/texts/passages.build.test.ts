import { describe, expect, it } from 'vitest';

import { loadPassages } from '../../text/passages';
import { passagesFile } from '../../util/passagesFile';
import { sitePassages } from '../../../search/sitePassages';

describe('the passages file', () => {
  it('Given the site’s texts, Then the file the tests and the build write is what they make, and it reads back through its schema', async () => {
    const built = await sitePassages();
    expect(passagesFile()).toEqual(JSON.parse(JSON.stringify(built)));
    await expect(
      loadPassages('passages.json', () => Promise.resolve(new Response(JSON.stringify(built)))),
    ).resolves.toEqual(built);
  });

  it('Given every passage, Then each has an id of its own', async () => {
    const ids = (await sitePassages()).passages.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
