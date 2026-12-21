/** Load one variable's four maps and their agreement masks for the globe and point readout. */

import type { WarmingLevels, WarmingMap } from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';
import { loadImage } from '../../util/loadImage';

export async function loadWarmingMaps(
  base: string,
  index: WarmingLevels,
  variable: WarmingVariable,
): Promise<readonly WarmingMap[]> {
  const { columns, rows } = index;
  const { low, high, levels } = index.variables[variable];
  const read = readGrid(base + 'data/warming-levels/', columns, rows);
  return Promise.all(
    WARMING_LEVELS.map(async (level) => {
      const entry = levels.find((item) => item.level === level);
      if (entry === undefined) throw new Error(`Missing ${variable} at ${String(level)}°C`);
      const [pixels, mask] = await Promise.all([read(entry.file), read(entry.robustness)]);
      return { level, variable, columns, rows, low, high, models: entry.models, pixels, mask };
    }),
  );
}

/** Each map and its mask share a grid. Fail closed on an unexpected image size. */
export function readGrid(
  folder: string,
  columns: number,
  rows: number,
): (file: string) => Promise<Uint8ClampedArray> {
  const canvas = document.createElement('canvas');
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (context === null) throw new Error('Cannot read warming maps without a 2D canvas');

  return async (file: string): Promise<Uint8ClampedArray> => {
    const image = await loadImage(folder + file);
    if (image.naturalWidth !== columns || image.naturalHeight !== rows) {
      throw new Error(`Unexpected dimensions for ${file}`);
    }
    context.clearRect(0, 0, columns, rows);
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, columns, rows).data;
  };
}
