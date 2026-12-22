import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import type { Fetch } from '../../util/fetchJson';
import { recordDetails } from './recordPlot';

/** Reuse the chapter’s observations. Each comparison loads its own additional records on demand. */
export function holoceneComparisons(
  dataUrl: (file: string) => string,
  fetchJson: Fetch,
  temperature: HoloceneTemperature,
): HTMLDetailsElement[] {
  return [
    recordDetails('Why do Holocene temperature records disagree?', async () => {
      const { holoceneRecords } = await import('./holoceneRecords');
      return holoceneRecords(dataUrl('holocene-stacks/index.json'), fetchJson);
    }),
    recordDetails('How did the Sun and volcanoes affect climate?', async () => {
      const { naturalForcing } = await import('./naturalForcing');
      return naturalForcing(dataUrl('natural-forcing/'), fetchJson, temperature);
    }),
  ];
}
