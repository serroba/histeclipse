import { expect, it } from 'vitest';

import { STORIES } from '../state/layerCatalog';
import { FINDER_STORIES } from '.';

it('has Life’s shelf offer every story Layers leaves to it, and no other (#2246)', () => {
  expect(FINDER_STORIES.map((story) => story.layer).sort()).toEqual(
    STORIES.map((story) => story.id).sort(),
  );
});
