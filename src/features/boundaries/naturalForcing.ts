/** Natural drivers of climate (#536). Irradiance, sulfur and optical depth have different units. */
import {
  SolarCmip6Schema,
  SolarHoloceneSchema,
  VolcanicAodSchema,
  VolcanicEruptionsSchema,
} from '../../data/contracts/naturalForcing';
import { seriesOf, type HoloceneTemperature } from '../../data/holoceneTemperature';
import { getJson, type Fetch } from '../../util/fetchJson';
import { valueAt } from '../../util/arrays';
import { recordPlot } from './recordPlot';

function observation(year: number, value: number, sigma: number) {
  return [year, value, value - sigma, value + sigma] as const;
}

function recentSun(
  firstYear: number,
  tsi: readonly number[],
  temperature: HoloceneTemperature,
): HTMLElement[] {
  const last = firstYear + tsi.length - 1;
  const axis = {
    years: [firstYear, last],
    ticks: [
      [firstYear, String(firstYear)],
      [1900, '1900'],
      [1950, '1950'],
      [last, String(last)],
    ],
  } as const;
  const measured = seriesOf(temperature, 'hadcrut5').points.filter(
    ([year]) => year >= firstYear && year <= last,
  );
  return [
    recordPlot({
      ...axis,
      title: 'Sunlight reaching Earth (W/m²)',
      values: [1360, 1361, 1362],
      lines: [
        {
          label: 'CMIP6 · annual mean at Earth’s orbit',
          points: tsi.map((v, i) => [firstYear + i, v]),
        },
      ],
      caption:
        'Solar output rises and falls in cycles of about 11 years. The [CMIP6 reconstruction (Matthes et al. 2017)](matthes2017) shows no sustained rise since the mid-20th century. The historical series ends in 2014.',
    }),
    recordPlot({
      ...axis,
      title: 'Global temperature change (°C)',
      values: [-0.5, 0, 0.5, 1, 1.5],
      lines: [
        {
          label: 'HadCRUT5 · relative to 1850–1900',
          points: measured.map(([year, value, low, high]) => [
            year,
            value,
            low ?? value,
            high ?? value,
          ]),
        },
      ],
      caption:
        'Over those same years, [measured temperature](hadcrut5) rose sharply in recent decades. Shading shows the 95% range. The [IPCC assessment, A.1.3](ar6Spm) places the likely combined effect of solar and volcanic changes between −0.1 and +0.1 °C from 1850–1900 to 2010–2019, compared with about 1 °C of human-caused warming.',
    }),
  ];
}

export async function naturalForcing(
  folder: string,
  fetchJson: Fetch,
  temperature: HoloceneTemperature,
): Promise<HTMLElement[]> {
  const [sun, ancient, eruptions, veil] = await Promise.all([
    getJson(fetchJson, folder + 'solar-cmip6.json', SolarCmip6Schema),
    getJson(fetchJson, folder + 'solar-holocene.json', SolarHoloceneSchema),
    getJson(fetchJson, folder + 'volcanic-evolv2k.json', VolcanicEruptionsSchema),
    getJson(fetchJson, folder + 'volcanic-aod-holvol.json', VolcanicAodSchema),
  ]);
  const solar = ancient.year.map((year, i) =>
    observation(year, valueAt(ancient.tsi, i), valueAt(ancient.tsiSigma, i)),
  );
  const sulfur = eruptions.year.map((year, i) =>
    observation(year, valueAt(eruptions.sulfur, i), valueAt(eruptions.sigma, i)),
  );
  const longAxis = {
    years: [-9500, 2000],
    ticks: [
      [-9500, '9501 BCE'],
      [-5500, '5501 BCE'],
      [-1500, '1501 BCE'],
      [2000, '2000 CE'],
    ],
  } as const;
  return [
    ...recentSun(sun.firstYear, sun.tsi, temperature),
    recordPlot({
      ...longAxis,
      title: 'Changes in sunlight through the Holocene (W/m²)',
      values: [-1.5, -1, -0.5, 0, 0.5, 1],
      lines: [
        {
          label: `Difference from the 1986 solar minimum · ${String(ancient.window)}-year means`,
          points: solar,
        },
      ],
      caption:
        '[Steinhilber et al. (2012)](steinhilber2012) use isotopes in ice cores and tree rings to trace solar activity over 9,400 years. Shading shows one standard deviation. The reconstruction uses an older absolute scale, so its values are shown separately from CMIP6.',
    }),
    recordPlot({
      ...longAxis,
      title: 'Volcanic haze through the Holocene',
      values: [0, 0.25, 0.5, 0.75, 1],
      lines: [
        {
          label: `Global aerosol optical depth at ${String(veil.wavelength)} nm`,
          points: veil.global.map((v, i) => [veil.firstYear + i, v]),
        },
      ],
      caption:
        'Sulfur high in the atmosphere forms particles that reflect sunlight and briefly cool the surface. Peaks in [HolVol (Sigl et al. 2022)](holvol) show a thicker veil. These annual estimates model the haze from ice-core records through 1900. Optical depth has no units.',
    }),
    recordPlot({
      years: [-499, 1900],
      ticks: [
        [-499, '500 BCE'],
        [1, '1 CE'],
        [600, '600'],
        [1200, '1200'],
        [1900, '1900 CE'],
      ],
      title: 'Sulfur reaching the stratosphere (million tonnes)',
      values: [0, 20, 40, 60, 80],
      lines: [{ label: 'eVolv2k · individual eruptions', points: sulfur, events: true }],
      caption:
        'The [eVolv2k record (Sigl & Toohey 2024)](evolv2k) estimates sulfur released in each eruption, with one standard deviation marked at the tip. Samalas in 1257 released about 59 million tonnes and Tambora in 1815 about 28 million. These are separate events inferred from ice cores. Their dates and sizes can differ from the reconstruction used by HolVol.',
    }),
  ];
}
