import { fmt } from './energyTables';
import type { Snapshot } from './societyCases';
import { coalRange } from './societyRates';

function register(
  year: number,
  people: number,
  households: number,
  qing: number,
  mu: number,
  bu: number,
  caveat: string,
): Snapshot {
  const area = qing * 100 + mu + bu / 240;
  return {
    year,
    label: String(year) + ' CE · ' + (year === 2 ? 'Chang’an' : 'Luoyang'),
    headline: fmt(area / people, 2) + ' mu/person',
    basis: 'Registered cultivation · Han',
    detail:
      fmt(qing) +
      ' qing plus ' +
      fmt(mu) +
      ' mu and ' +
      fmt(bu) +
      ' square bu, counting only reported units. Across ' +
      fmt(people) +
      ' registered people in ' +
      fmt(households) +
      ' households this gives ' +
      fmt(area / households, 2) +
      ' historical mu per household. ' +
      caveat,
    limit:
      'The capital locates the register. Its reporting area and completeness can change. Land per person gives neither harvest nor energy use.',
    source: 'https://zh.wikisource.org/w/index.php?oldid=' + (year === 2 ? '14154011' : '14157997'),
  };
}
export const earlyRegister = register(
  2,
  59594978,
  12233062,
  8270536,
  0,
  0,
  'Conventional date under Emperor Ping. Finer units are omitted.',
);
export const laterRegisters = [
  register(
    105,
    53256229,
    9237112,
    7320170,
    80,
    140,
    'The era name conflicts with this assigned year.',
  ),
  register(
    125,
    48690789,
    9647838,
    6942892,
    13,
    85,
    'Another transcription gives 23 extra mu in place of 13.',
  ),
  register(144, 49730550, 9946919, 6896271, 56, 194, ''),
  register(145, 49524183, 9937680, 6957676, 20, 108, ''),
  register(
    146,
    47566772,
    9348227,
    6930123,
    38,
    0,
    'Square bu omitted. Other compilations differ in population.',
  ),
];

function port(year: number, tons: number, flow: string): Snapshot {
  return {
    year,
    label: String(year),
    headline: fmt(tons) + ' tons',
    basis: flow,
    detail:
      'Equivalent to ' +
      coalRange(tons, year)
        .map((w) => fmt(w / 1e9, 2))
        .join('–') +
      ' GW averaged over the year, assuming long tons and house coal at 27–31 MJ/kg.',
    limit:
      'Grades and destinations vary. These port records can overlap. Never add them or infer national consumption or a rate per resident.',
    source: 'https://www.econlib.org/library/YPDBooks/Jevons/jvnCQ.html?chapter_num=14',
  };
}
export const newcastle = (
  [
    [1700, 650000],
    [1750, 1193467],
    [1800, 2520075],
    [1864, 18349867],
  ] as const
).map(([y, t]) => port(y, t, 'Coal shipped · Newcastle district and neighbouring ports'));
export const london = (
  [
    [1700, 428100],
    [1750, 688700],
    [1800, 1099000],
    [1850, 3638883],
    [1865, 5909940],
  ] as const
).map(([y, t]) => port(y, t, 'Coal entering London'));
export const sagalassos: Snapshot = {
  year: 101,
  end: 200,
  label: '101–200 CE · Sagalassos',
  headline: 'Baths and pottery',
  basis: 'Roman Anatolia · Urban fuel model',
  detail:
    'Researchers estimated wood demand from public bathing and pottery production in second-century Sagalassos. Furnaces served both local users and a trade in pottery.',
  limit:
    'The century marks the study period. This local model cannot validate a regional household fuel rate. No model quantities reproduced.',
  source: 'https://doi.org/10.1016/j.jasrep.2016.12.029',
};
