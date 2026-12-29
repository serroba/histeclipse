/** The panel and the whole feature use the same sampled Australian pixel. */
import levels from '../../../public/data/warming-levels/index.json';
import type { WarmingMap } from '../../data/warmingLevels';
import { WARMING_LEVELS, type WarmingVariable } from '../../data/warmingTypes';

export function maps(variable: WarmingVariable): readonly WarmingMap[] {
  // The point is nearest the 1° node at 24°S 134°E. Use the Australian map values for
  // temperature and contrive a weak signal, conflicting signs and drier rain at 4°C.
  const at = 4 * (114 * 361 + 314);
  return WARMING_LEVELS.map((level, i) => {
    const temperature = variable === 'temperature';
    const pixels = new Uint8ClampedArray(4 * 361 * 181);
    const mask = new Uint8ClampedArray(pixels.length);
    pixels.set(temperature ? ([[31], [41], [63], [84]][i] ?? []) : [60 - i * 3, 55], at);
    mask[at] = temperature ? 0 : i < 2 ? 128 : 255;
    return {
      variable,
      level,
      pixels,
      mask,
      columns: 361,
      rows: 181,
      models: levels.variables[variable].levels.find((row) => row.level === level)?.models ?? 0,
      low: temperature ? 0 : -50,
      high: temperature ? 15 : 180,
    };
  });
}
