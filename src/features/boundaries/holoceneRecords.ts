/** The temperature conundrum (#532). Compare like with like, keeping the ocean separate. */
import { HoloceneStacksSchema } from '../../data/contracts/deepSeries';
import { getJson, type Fetch } from '../../util/fetchJson';
import { recordPlot } from './recordPlot';

export async function holoceneRecords(url: string, fetchJson: Fetch): Promise<HTMLElement[]> {
  const { series } = await getJson(fetchJson, url, HoloceneStacksSchema);
  function readings(id: string, label: string) {
    const line = series.find((item) => item.id === id);
    if (line === undefined || line.points.length === 0) throw new Error(`Missing ${id}`);
    return { label, points: line.points };
  }
  // The file uses astronomical years and counts years before present from 1950.
  const axis = {
    years: [-10050, 1950],
    ticks: [
      [-10050, '12,000'],
      [-7050, '9,000'],
      [-4050, '6,000'],
      [-1050, '3,000'],
      [1950, '0'],
    ],
  } as const;
  return [
    recordPlot({
      ...axis,
      title: 'Global temperature change (°C) · years before 1950',
      values: [-5, -4, -3, -2, -1, 0, 1, 2],
      lines: [
        readings('temp12k', 'Temp12k · five methods'),
        readings('lgmr', 'Osman · reanalysis'),
      ],
      caption:
        'The combined [Temp12k record (Kaufman et al. 2020)](kaufman2020) peaks about 6,400 years ago, then cools. [Osman et al. (2021)](osman2021) combine proxy evidence with a climate model and find gradual warming instead. Lines show medians and shading spans the 5th to 95th percentiles. Temp12k uses 1800–1900 as its reference and Osman uses the period around 1850.',
    }),
    recordPlot({
      ...axis,
      title: 'Sea surface change (°C) · 40°S to 40°N · years before 1950',
      values: [-1.5, -1, -0.5, 0, 0.5, 1],
      lines: [
        readings('bova-sstsn', 'Season recorded'),
        readings('bova-masst', 'Estimated annual mean'),
      ],
      caption:
        'One possible explanation is that some marine records capture warm seasons better than the whole year. When [Bova et al. (2021)](bova2021) adjust for season, the early peak disappears. These estimates cover part of the ocean and use 950–1950 as their reference. Shading shows one standard error either side of the median.',
    }),
  ];
}
