import { expect, it, vi } from 'vitest';

import manifest from '../../public/textures/earth-tiles/manifest.json' with { type: 'json' };
import { readGround } from '../data/earthGround';
import { groundDetail } from './groundDetail';

vi.mock('../data/earthGround', () => ({ readGround: vi.fn() }));

it('is the finest level of the ground’s tiles, each read as a texture to draw', async () => {
  expect(groundDetail.level).toBe(manifest.levels.at(-1)?.z);
  const image = { width: 675, height: 675 } as HTMLImageElement;
  vi.mocked(readGround).mockResolvedValue(image);
  const map = await groundDetail.load({ z: 5, x: 37, y: 10 });
  expect(readGround).toHaveBeenCalledWith(37, 10);
  expect(map.image).toBe(image);
  expect(map.version).toBe(1);
});
