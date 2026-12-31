import { earlyRegister, laterRegisters } from './societyHistory';
import { fmt, num } from './energyTables';
import { elementAt } from '../util/arrays';
import { coalRange, seconds, woodEquivalent } from './societyRates';

export interface Snapshot {
  year: number;
  end?: number;
  label: string;
  headline: string;
  basis: string;
  detail: string;
  limit: string;
  source: string;
}

export function britain(row: string[]): Snapshot {
  const year = num(row, 0);
  const retained = num(row, 4);
  const tons = num(row, 5);
  const range = (n: number, divisor: number) =>
    coalRange(n, year)
      .map((w) => fmt(w / divisor))
      .join('–');
  return {
    year,
    label: String(year),
    headline: range(tons, 1) + ' W/person',
    basis: 'Coal equivalent · UK including all Ireland',
    detail:
      fmt(num(row, 1), 1) +
      ' million tons mined less ' +
      fmt(num(row, 2), 1) +
      ' million exported including bunkers leaves ' +
      fmt(retained, 1) +
      ' million. The published ' +
      fmt(tons, 2) +
      ' tons per head and the retained total imply the range above and ' +
      range(retained, 1000) +
      ' GW overall.',
    limit:
      (row[6] === 'yes' ? 'Production estimated. ' : '') +
      (row[7] === 'yes' ? 'Bunkers estimated. ' : '') +
      'Assume long tons and 27–31 MJ/kg for house coal. Actual grades vary. Exports include coke and patent fuel. Retention omits changes in stocks, imports, other fuels and conversion losses. This cannot establish total use in England and Wales.',
    source: '../accounts/#coal',
  };
}

export function rome(row: string[]): Snapshot {
  const millions = num(row, 2),
    kg = num(row, 3);
  const { watts, gw } = woodEquivalent(kg, millions);
  return {
    year: 100,
    label: '100 CE · ' + elementAt(row, 0),
    headline: fmt(watts) + ' W/person',
    basis: 'Dry wood equivalent · Model scenario',
    detail:
      fmt(kg, 1) +
      ' kg of dry fuel per person per day for ' +
      fmt(millions) +
      ' million people gives ' +
      fmt((kg * millions * 365) / 1000, 1) +
      ' million tonnes in 365 days, equivalent to ' +
      fmt(gw, 1) +
      ' GW across the study region at 19 MJ/kg.',
    limit:
      'The study region crosses imperial borders. The map spans 10°W to 50°E but the HYDE11 population passage starts at 10°E. The outline shows the map only. Each population belongs to one fuel assumption. Treating wood, charcoal inputs and crop waste as oven-dry wood tests the conversion only. Food, feed and useful work remain separate.',
    source: '../accounts/#profiles/rome',
  };
}

export function national(row: string[], sweden: boolean): Snapshot {
  const year = num(row, 0);
  const base = { year, label: String(year), source: '../downloads/comparison/sources.txt' };
  if (year < 1850)
    return {
      ...base,
      headline: fmt(num(row, 3)) + ' PJ of coal',
      basis: 'US · Reconstructed annual inputs',
      detail:
        'Wind ' +
        fmt(num(row, 1), 2) +
        ' PJ and water ' +
        fmt(num(row, 2), 2) +
        ' PJ include sailing and milling. One petajoule is a million gigajoules.',
      limit:
        'These selected flows omit wood. The EIA wood estimates are decade averages. No matching national population or total is assumed.',
    };
  if (year < 1949) {
    const total = num(row, 6);
    return {
      ...base,
      headline: fmt((total * 1.05505585262e9) / seconds(year), 1) + ' GW',
      basis: 'US · EIA historical primary consumption',
      detail:
        'Coal ' +
        fmt((num(row, 4) / total) * 100, 1) +
        '% and fuelwood ' +
        fmt((num(row, 5) / total) * 100, 1) +
        '% of ' +
        fmt(total, 3) +
        ' quadrillion Btu.',
      limit:
        'Boundaries vary by fuel. No consistent earlier resident denominator. These are selected annual estimates.',
    };
  }
  const pop = num(row, sweden ? 9 : 7);
  const gw = (col: number) => (num(row, col) * 1000) / seconds(year);
  const rate = (col: number) => fmt((gw(col) * 1e9) / pop) + ' W/person';
  const col = sweden ? 10 : 8;
  return {
    ...base,
    headline: rate(col),
    basis: sweden ? 'Sweden · National supply' : 'US · EIA primary consumption',
    detail:
      fmt(gw(col), 1) +
      ' GW across ' +
      fmt(pop) +
      ' residents.' +
      (sweden ? ' Final consumption alone was ' + rate(11) + '.' : ''),
    limit: sweden
      ? (year < 1990
          ? 'Includes international aviation. Wind is grouped with hydro.'
          : 'Excludes international aviation from 1990.') +
        ' Both rates use World Bank population. Supply includes nuclear fuel and net electricity trade.'
      : 'Gross heat basis for 50 states and DC, including Alaska and Hawaii before statehood. July residents from US Census through 1979 and World Bank thereafter.',
  };
}

export const western: Snapshot[] = [
  {
    year: -60,
    label: '61 BCE · Jincheng',
    headline: '27,363 hu/month',
    basis: 'Proposed garrison grain',
    detail:
      'The plan lists 10,281 people and a separate 308 hu of salt per month. The grain provision averages 2.66 hu per listed person per month, before losses or other uses. Giving every person 20 mu would require 205,620 mu. The memorial says at least 200,000 mu were available. The actual area could be larger.',
    limit:
      'The field command required 199,630 hu per month for a different mix of people and animals. Deliveries, grain weights and ration shares are unknown. The register around 2 CE cannot supply this denominator.',
    source: '../accounts/#evidence/western-han',
  },
  {
    year: -1,
    label: '2 BCE · Juyan',
    headline: '3 grain entries',
    basis: 'Wansui · Fifth-month register',
    detail:
      'Three wooden slips list different recipients with the same grain allowance of 3 dan, 3 dou, 3 sheng and a fraction. Two carry the same fourth-month date. The museum dates the register to 2 BCE.',
    limit:
      'The pin locates the frontier region around the find, A8 Mu-durbeljin. These entries cannot show what was eaten, how many people depended on each ration or the total harvest. Do not apply them to the later land register.',
    source: 'https://museum.sinica.edu.tw/en/exhibition/93/item/1005/',
  },
  earlyRegister,
];
export const eastern: Snapshot[] = [
  {
    year: 31,
    end: 38,
    label: '31–38 CE · Nanyang',
    headline: 'Water power',
    basis: 'Bellows for casting tools',
    detail: 'Du Shi’s biography describes water driving bellows during his tenure.',
    limit:
      'Water flow, head, operating time and the output of the bellows are unrecorded. No useful power can be calculated.',
    source: '../accounts/#profiles/eastern-han',
  },
  {
    year: 113,
    label: '113 CE · Ao granary',
    headline: '900,000 hu',
    basis: 'Single grain transfer',
    detail: 'An annotation gives the volume sent to the granary. The chronicle records a transfer.',
    limit:
      'No matched record of receipt or stocks. A transfer cannot establish annual consumption.',
    source: '../accounts/#evidence/eastern-han',
  },
  {
    year: 138,
    label: '138 CE · Rinan plan',
    headline: '600,000 hu',
    basis: 'Proposed military grain',
    detail:
      '40,000 soldiers × 300 days × 5 sheng a day ÷ 100 sheng per hu reproduces Li Gu’s estimate.',
    limit:
      'The plan was rejected. Officers, animals and grain losses are outside this calculation. There is no observed energy flow.',
    source: 'https://zh.wikisource.org/w/index.php?oldid=14158290',
  },
  ...laterRegisters,
].sort((a, b) => a.year - b.year);
export const tikal: Snapshot[] = [
  {
    year: 600,
    end: 850,
    label: '600–850 CE · Late Classic',
    headline: 'Wood balance open',
    basis: 'Modelled resource catchment',
    detail:
      'The model relates settlement demand to forest growth in a larger zone. Separate fuel for cooking, ceramics and lime from construction timber. The Temple Reservoir sample WA09 contains evidence of ramón and other trees nearby. The scenarios depend on assumed population and access to woodland.',
    limit:
      'No common moisture basis, measured harvest, imports or stock changes. Numerical model inputs await reuse clearance. A settlement estimate cannot establish regional consumption or depletion.',
    source: '../accounts/#profiles/tikal',
  },
  {
    year: 850,
    end: 900,
    label: '850–900 CE · Terminal Classic',
    headline: 'Palace Reservoir',
    basis: 'Local tree evidence',
    detail:
      'Sediment sample WA01 contains DNA from the mahogany family, with tree size unresolved near the Palace Reservoir. The earlier Temple Reservoir sample came from a different location.',
    limit:
      'Plant DNA cannot establish annual growth or harvest. Comparing these two sites cannot show a decline in forest cover or a citywide fuel deficit.',
    source: 'https://www.nature.com/articles/s41598-021-91620-6',
  },
];
