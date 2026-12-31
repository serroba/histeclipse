import { element as el } from '../src/ui/dom';
import { elementAt } from '../src/util/arrays';
import { field, fmt, link, mapLink, num, p, params, save, select, table } from './helpers';
import { coalRange, seconds, woodEquivalent } from './model';

interface Snapshot {
  year: number;
  label: string;
  headline: string;
  basis: string;
  detail: string;
  limit: string;
  source: string;
}

function britain(row: string[]): Snapshot {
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

function rome(row: string[]): Snapshot {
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
      fmt(gw, 1) +
      ' GW across the study region at 19 MJ/kg.',
    limit:
      'The study region crosses imperial borders. Each population belongs to one fuel assumption. Treating wood, charcoal inputs and crop waste as oven-dry wood tests the conversion only. Food, feed and useful work remain separate.',
    source: '../accounts/#profiles/rome',
  };
}

function national(row: string[], sweden: boolean): Snapshot {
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

const western: Snapshot[] = [
  {
    year: -60,
    label: '61 BCE · Jincheng',
    headline: '27,363 hu/month',
    basis: 'Proposed garrison grain',
    detail:
      'The proposal covers 10,281 people. Giving every person 20 mu would require 205,620 mu. The memorial says at least 200,000 mu were available. The actual area could be larger.',
    limit:
      'The field command required 199,630 hu per month for a different mix of people and animals. Deliveries, grain weights and ration shares are unknown. The register around 2 CE cannot supply this denominator.',
    source: '../accounts/#evidence/western-han',
  },
];
const eastern: Snapshot[] = [
  {
    year: 31,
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
];
const tikal: Snapshot[] = [
  {
    year: 600,
    label: '600–850 CE · Late Classic',
    headline: 'Wood balance open',
    basis: 'Tikal · Modelled resource catchment',
    detail:
      'The model relates settlement demand to forest growth in a larger zone. The combined demand includes both construction timber and fuel. The scenarios depend on assumed population and access to woodland.',
    limit:
      'No common moisture basis, measured harvest, imports or stock changes. Numerical model inputs await reuse clearance. A settlement estimate cannot establish regional consumption or depletion.',
    source: '../accounts/#profiles/tikal',
  },
];

export async function cases(root: HTMLElement): Promise<void> {
  const [coal, roman, modern] = await Promise.all([
    table('accounts/coal'),
    table('energy-society/cases/roman-scenarios'),
    table('comparison/snapshots'),
  ]);
  const groups = new Map<string, [string, Snapshot[]]>([
    ['industrial-britain', ['Industrial Britain', coal.rows.map(britain)]],
    ['united-states', ['United States', modern.rows.map((r) => national(r, false))]],
    [
      'sweden',
      ['Sweden', modern.rows.filter((r) => num(r, 0) >= 1970).map((r) => national(r, true))],
    ],
    ['rome', ['Rome', roman.rows.map(rome)]],
    ['western-han', ['Western Han', western]],
    ['eastern-han', ['Eastern Han', eastern]],
    ['tikal', ['Tikal', tikal]],
  ]);
  const choices: [string, string][] = Array.from(groups, ([id, [label]]) => [id, label]);
  const a = select(choices, params.get('a'), 'industrial-britain');
  const b = select(
    choices,
    params.get('b'),
    a.value === 'united-states'
      ? 'industrial-britain'
      : a.value === 'rome'
        ? 'eastern-han'
        : 'united-states',
  );
  function side(area: HTMLSelectElement, id: string, which: string) {
    const date = el('select');
    const display = el('div', { 'aria-live': 'polite' });
    const card = el(
      'article',
      {},
      field(which + ' society', area),
      field(which + ' observation', date),
      display,
    );
    function update(initial: boolean) {
      const rows = groups.get(area.value)?.[1] ?? [];
      const request = initial ? params.get(id) : null;
      const year = Number(params.get('year') ?? 1850);
      const selected =
        rows.find((r) => r.label === request) ??
        rows.find((r) => r.year === year) ??
        rows.reduce((best, row) =>
          Math.abs(row.year - year) < Math.abs(best.year - year) ? row : best,
        );
      date.replaceChildren(...rows.map((r) => el('option', { value: r.label }, r.label)));
      date.value = selected.label;
      date.disabled = rows.length === 1;
      function render() {
        const row = elementAt(rows, date.selectedIndex);
        display.replaceChildren(
          el('h2', {}, row.basis),
          el('strong', {}, row.headline),
          p(row.detail),
          el('small', {}, row.limit),
          p(
            link(row.source, 'Evidence ↗'),
            ' · ',
            link(mapLink(row.year), 'Globe at start of period ↗'),
          ),
        );
      }
      date.onchange = () => {
        render();
        sync();
      };
      render();
    }
    area.onchange = () => {
      update(false);
      sync();
    };
    update(true);
    return { card, date };
  }
  const left = side(a, 'left', 'First');
  const right = side(b, 'right', 'Second');
  function sync() {
    save({
      view: 'history',
      a: a.value,
      b: b.value,
      left: left.date.value,
      right: right.date.value,
    });
  }
  root.replaceChildren(
    p(
      'Choose each date independently. These records cover different activities and territories. The figures cannot rank whole societies.',
    ),
    ...(params.has('year')
      ? [
          p(
            'Globe year ' +
              String(
                Math.abs(Number(params.get('year'))) + (Number(params.get('year')) <= 0 ? 1 : 0),
              ) +
              (Number(params.get('year')) <= 0 ? ' BCE' : ' CE') +
              '. Only the listed observations are available. Check the period on each card.',
          ),
        ]
      : []),
    p(link('?view=industry', 'Compare England and Wales with Sweden, 1800–1914 →')),
    el('section', { class: 'pair choices' }, left.card, right.card),
    el(
      'div',
      { class: 'notes' },
      p(
        link(
          '?view=history&a=industrial-britain&b=industrial-britain&left=1850&right=1900',
          'UK coal over 50 years',
        ),
        ' · ',
        link('?view=history&a=sweden&b=sweden&left=1989&right=1990', 'Sweden’s aviation change'),
        ' · ',
        link(
          '?view=history&a=rome&b=rome&left=100+CE+%C2%B7+low&right=100+CE+%C2%B7+high',
          'Roman fuel scenarios',
        ),
      ),
      p(
        'Ranges test assumptions. They are neither measured totals nor statistical confidence intervals. ',
        link('../downloads/comparison/sources.txt', 'Sources, calculations and licences'),
        ' · ',
        link('../downloads/comparison/snapshots.csv', 'US and Swedish snapshots (CSV)'),
        ' · ',
        link('../accounts/#records', 'Historical records'),
      ),
    ),
  );
  sync();
}
