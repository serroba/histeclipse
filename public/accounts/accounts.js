// The controlled CSV extracts have a single header and no quoted or multiline fields.
// Read only the selected account. A second selection cancels the previous request.
/** @typedef {Record<string,string>} Row */
/** @typedef {{title:string, scope:string, limit:string, label?:string, options?:string[], file?:string}} Intro */
/** @typedef {Intro & {start:number,end:number,step?:number,initial?:number,metric:string,series:(row:Row,index:number)=>number,format:(value:number,index:number)=>string,facts:(row:Row,index:number)=>[string,string][],reading:(row:Row,index:number,base:Row)=>string}} Chart */
/** @param {string} id */
function byId(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error('Missing control');
  return el;
}
/** @param {string} id */
function slider(id) {
  const el = byId(id);
  if (!(el instanceof HTMLInputElement)) throw new Error('Missing slider');
  return el;
}
/** @param {Row} row @param {string} field */
function cell(row, field) {
  const value = row[field];
  if (value === undefined) throw new Error('Missing field');
  return value;
}
/** @param {Row} row @param {string} field */
function amount(row, field) {
  const raw = cell(row, field);
  const value = Number(raw);
  if (!raw.trim() || !Number.isFinite(value)) throw new Error('Invalid amount');
  return value;
}
/** @param {string} id @param {string|number} value */
const show = (id, value) => {
  byId(id).textContent = String(value);
};
/** @param {number} value @param {number} [digits] */
const number = (value, digits = 2) =>
  value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const tableRoot = '../downloads/accounts/';
/** @param {number} x @param {number} i */
function energyFormat(x, i) {
  return i ? number(x, 0) + ' W per resident' : number(x) + ' EJ';
}
/** @param {Row} r @param {number} i */
function supply(r, i) {
  const area = primaryAreas[i];
  if (area === undefined) throw new Error('Missing reporting area');
  return amount(r, area);
}
/** @param {Row} r */
function seconds(r) {
  const year = amount(r, 'year');
  return (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 1000;
}
/** @param {number} x @param {number} i */
function powerFormat(x, i) {
  if (i === 0) return number(x) + ' GW';
  if (i === 1) return number(x, 0) + ' W per resident';
  return number(x / 1e6) + ' million people';
}
/** @param {Row} r @param {string} field @param {number} i */
function powerSeries(r, field, i) {
  return amount(r, i === 0 ? field : i === 1 ? 'watts_per_resident' : 'residents');
}
// Compare average power so a leap day cannot create growth by itself.
/** @param {number} now @param {number} base */
function relativeChange(now, base) {
  if (base <= 0) throw new Error('Missing baseline');
  const delta = 100 * (now / base - 1);
  return (delta > 0 ? '+' : '') + number(delta) + '%';
}
/** @param {Row} r @param {Row} base @param {string} power */
function powerChanges(r, base, power) {
  if (r === base) return '';
  /** @param {string} field */
  const change = (field) => relativeChange(amount(r, field), amount(base, field));
  return (
    'Since ' +
    cell(base, 'year') +
    ', average power changed by ' +
    change(power) +
    ', population by ' +
    change('residents') +
    ' and power per resident by ' +
    change('watts_per_resident') +
    '. '
  );
}
const powerOptions = ['Average power', 'Watts per resident', 'Population'];
/** @type {string[]} */
const primaryAreas = [];
/** @type {Record<string, Chart | Intro>} */
const panels = {
  primary: {
    title: 'How much of world supply does each area use?',
    scope:
      'Choose one of 79 areas or seven regions from the Energy Institute Statistical Review of World Energy 2026. Each share uses the same commercial primary energy measure for the area and the world. The total excludes traditional biomass.',
    label: 'Area or region',
    options: primaryAreas,
    start: 2015,
    end: 2025,
    series: (r, i) => (100 * supply(r, i)) / amount(r, 'world_ej'),
    metric: 'Share of world primary supply',
    format: (x) => number(x, 3) + '%',
    facts: (r, i) => [
      [number((supply(r, i) * 1e9) / seconds(r)) + ' GW', 'Average primary power'],
      [number(supply(r, i)) + ' EJ', 'Annual primary supply'],
      [number((amount(r, 'world_ej') * 1e6) / seconds(r)) + ' TW', 'World average power'],
    ],
    reading: (r, i, base) =>
      (r === base
        ? ''
        : 'Since 2015, average primary power in ' +
          (primaryAreas[i] ?? '') +
          ' changed by ' +
          relativeChange(supply(r, i) / seconds(r), supply(base, i) / seconds(base)) +
          '. ') +
      'World supply was ' +
      number(amount(r, 'world_ej')) +
      ' EJ. Subtracting the seven regions leaves ' +
      number(amount(r, 'region_gap_ej'), 6) +
      ' EJ. Twelve groups account for ' +
      number(amount(r, 'groups_ej')) +
      ' EJ outside the 79 named areas. Subtracting those groups and the named areas from the world leaves ' +
      number(amount(r, 'area_gap_ej'), 4) +
      ' EJ after rounding.',
    limit:
      'The regions include the areas. Choose one level at a time. We leave grouped amounts and rounding differences unassigned. The UN map measures final energy after conversion and cannot supply missing shares.',
  },
  reconciliation: {
    title: 'Why do the totals differ?',
    scope:
      'Subtract the sum of UN domestic energy supplies from the Energy Institute world total. A negative gap means the domestic sum is larger. The two sources treat fuels, international transport and reporting boundaries differently.',
    start: 1990,
    end: 2024,
    label: 'International transport',
    options: ['As reported', 'Add ship and aircraft fuels'],
    series: (r, i) => amount(r, i ? 'difference_after_reported_bunkers_ej' : 'raw_difference_ej'),
    metric: 'World less domestic supply',
    format: (x) => number(x, 3) + ' EJ',
    facts: (r) => [
      [number(amount(r, 'ei_world_ej'), 3) + ' EJ', 'World commercial primary supply'],
      [number(amount(r, 'un_supply_ej'), 3) + ' EJ', 'UN domestic sum before adjustment'],
      [
        cell(r, 'complete_supply_terms') + ' of ' + cell(r, 'areas'),
        'Areas reporting all six supply inputs',
      ],
    ],
    reading: (r) =>
      'The UN flags ' +
      cell(r, 'estimated_supply') +
      ' supply estimates. Ships account for ' +
      number(amount(r, 'reported_shipping_ej')) +
      ' EJ across ' +
      cell(r, 'shipping_records') +
      ' reports and aircraft for ' +
      number(amount(r, 'reported_aviation_ej')) +
      ' EJ across ' +
      cell(r, 'aviation_records') +
      '. Imports and exports have ' +
      cell(r, 'imports_records') +
      ' and ' +
      cell(r, 'exports_records') +
      ' reports respectively.',
    limit:
      'The second view adds recorded international fuels to domestic supply. Missing terms stay unknown. Fuel coverage, conversion methods, trade and reporting years still differ. The gap cannot measure losses or support country shares.',
  },
  borders: {
    title: 'What changes when the reporting area splits?',
    scope:
      'Follow Indonesia and Timor-Leste together from 1990. Through 2001 the UN included both in one balance. From 2002 we add their separate final energy totals and populations before calculating watts per resident.',
    start: 1990,
    end: 2024,
    initial: 2002,
    options: powerOptions,
    label: 'Measure',
    series: (r, i) => powerSeries(r, 'final_gw', i),
    metric: 'Indonesia and Timor-Leste combined',
    format: powerFormat,
    facts: (r) => [
      [powerFormat(amount(r, 'final_gw'), 0), 'Average final power'],
      [powerFormat(amount(r, 'watts_per_resident'), 1), 'Final power per person'],
      [number(amount(r, 'residents'), 0), 'Estimated midyear residents'],
    ],
    reading: (r, _i, base) =>
      powerChanges(r, base, 'final_gw') +
      (cell(r, 'tls_separate_tj')
        ? 'The UN gives Indonesia ' +
          number(amount(r, 'idn_reported_tj'), 0) +
          ' TJ and Timor-Leste ' +
          number(amount(r, 'tls_separate_tj'), 0) +
          ' TJ.'
        : 'The single balance covers both territories. There is no separate figure for Timor-Leste.') +
      (cell(r, 'estimate')
        ? ' The UN flags the ' +
          (cell(r, 'estimate') === 'TLS' ? 'Timor-Leste' : 'Indonesia') +
          ' balance as estimated.'
        : ''),
    limit:
      'This comparison holds the combined area fixed. The two reporting systems may differ in coverage. It cannot separate their earlier histories or isolate the effect of independence.',
  },
  trade: {
    title: 'How much wheat comes from abroad?',
    scope:
      'Compare US wheat imports with the harvest plus imports, before exports and stock changes. Switch to average end-use power or population for the same years. The power account covers the 50 states and DC.',
    start: 2010,
    end: 2024,
    label: 'Measure',
    options: ['Import share', ...powerOptions],
    series: (r, i) => (i === 0 ? amount(r, 'import_pct') : powerSeries(r, 'us_end_use_gw', i - 1)),
    metric: 'United States',
    format: (x, i) => (i === 0 ? number(x) + '% of incoming wheat' : powerFormat(x, i - 1)),
    facts: (r) => [
      [number(amount(r, 'wheat_imports_kt') / 1000, 3) + ' Mt', 'Wheat imported'],
      [number(amount(r, 'wheat_exports_kt') / 1000, 3) + ' Mt', 'Wheat exported'],
      [
        number(amount(r, 'wheat_stock_build_kt') / 1000, 3) + ' Mt',
        'Change in stocks · negative means a draw',
      ],
    ],
    reading: (r, _i, base) =>
      powerChanges(r, base, 'us_end_use_gw') +
      'The harvest supplied ' +
      number(amount(r, 'wheat_production_kt') / 1000, 3) +
      ' million tonnes (Mt). Net exports were ' +
      number(amount(r, 'wheat_net_exports_kt') / 1000, 3) +
      ' Mt. Economy-wide end use averaged ' +
      powerFormat(amount(r, 'us_end_use_gw'), 0) +
      ', or ' +
      powerFormat(amount(r, 'watts_per_resident'), 1) +
      '.',
    limit:
      'FAO estimates domestic supply and imputes trade and harvest amounts. Imports show exposure to trade. They cannot tell us which imports could be replaced. National power covers all uses, so we cannot assign it to wheat production.',
  },
  timber: {
    title: 'Did timber growth keep up with removals?',
    scope:
      'Compare annual net growth and removals of growing stock on US timberland. The figures cover all owners within each selected region. A negative balance means removals exceeded net growth.',
    label: 'Forest Service region',
    options: ['United States', 'North', 'South', 'Rocky Mountain', 'Pacific Coast'],
    limit:
      'US Forest Service inventory dates represent survey periods. Growth already accounts for mortality and trees losing commercial quality. Removals include harvest, land clearing and management. Sampling and rounding affect the estimates. These volumes alone cannot establish forest depletion, sustainability or fuel use.',
  },
  energy: {
    title: 'Where does US energy go?',
    start: 1949,
    end: 2025,
    scope:
      'The electricity system takes in primary energy and sells electricity to end users. The gap includes generation, plant use and network losses.',
    limit:
      'End use measures energy delivered to equipment. Useful heat and motion depend on the equipment. Earlier US totals start in 1900, with different coverage. Only the years shown here have matching resident counts.',
    options: ['Exajoules per year', 'Watts per resident'],
    label: 'Units',
    series: (r, i) => amount(r, i ? 'end_use_w_resident' : 'end_use_ej'),
    metric: 'Energy reaching end users',
    format: energyFormat,
    facts: (r, i) => {
      /** @param {string} key */
      const f = (key) =>
        energyFormat(
          amount(r, key + '_ej') *
            (i ? 1e18 / (amount(r, 'days') * amount(r, 'residents') * 86400) : 1),
          i,
        );
      return [
        [f('direct'), 'Direct use'],
        [f('electricity_sales'), 'Electricity sold'],
        [f('electric_losses'), 'Power system losses'],
      ];
    },
    reading: (r, i) =>
      'Direct use and electricity sold make up end use. Primary consumption was ' +
      energyFormat(i ? amount(r, 'primary_w_resident') : amount(r, 'primary_ej'), i) +
      '. The national primary total less the sum of the sectors was ' +
      number(amount(r, 'primary_minus_sector_ej') * 1000, 3) +
      ' petajoules. The US energy agency uses different heat factors for coal and gas across sectors.',
  },
  wheat: {
    title: 'How much wheat came from storage?',
    start: 2010,
    end: 2024,
    initial: 2021,
    scope:
      'US wheat and products in million metric tonnes. Compare the harvest left after domestic supply with exports after imports. A stock drawdown can bridge the gap.',
    limit:
      'FAO estimates include imputed quantities. A positive balance cannot establish household food security. Losses are blank for 2010–2013. The supply calculation cannot recover them. The 1961–2013 edition uses different methods and the opposite stock sign.',
    metric: 'Production less domestic supply',
    series: (r) => amount(r, 'production_less_domestic_kt') / 1000,
    format: (x) => number(x, 3) + ' million tonnes',
    facts: (r) => [
      [number(amount(r, 'production_kt') / 1000, 3), 'Production'],
      [number(amount(r, 'domestic_supply_kt') / 1000, 3), 'Domestic supply'],
      [number(amount(r, 'net_exports_kt') / 1000, 3), 'Net exports'],
    ],
    reading: (r) =>
      'Inventories ' +
      (amount(r, 'stock_build_kt') < 0 ? 'fell' : 'rose') +
      ' by ' +
      number(Math.abs(amount(r, 'stock_build_kt')) / 1000, 3) +
      ' million tonnes. ' +
      (amount(r, 'stock_build_kt') < 0
        ? 'Using stored wheat allowed net exports to exceed the harvest margin.'
        : 'Some of the harvest went into storage.') +
      ' The remaining supply difference is ' +
      number(amount(r, 'supply_gap_kt'), 0) +
      ' thousand tonnes.',
  },
  coal: {
    title: 'Coal retained in the historical UK',
    start: 1850,
    end: 1900,
    step: 10,
    scope:
      'The UK included all Ireland. Each point is a historical snapshot in tons per person. Production less exports, including fuel for ships, gives coal retained.',
    limit:
      'The line connects six observations. Early production and bunker amounts include estimates. The inland download uses ten-year means in metric tonnes. Neither series measures the useful heat delivered to homes.',
    metric: 'Retained coal per person',
    series: (r) => amount(r, 'retained_tons_per_head'),
    format: (x) => number(x) + ' tons',
    facts: (r) => [
      [number(amount(r, 'production_million_tons'), 1), 'Million tons produced'],
      [
        number(amount(r, 'exports_with_bunkers_million_tons'), 1),
        'Million tons exported or bunkered',
      ],
      [number(amount(r, 'retained_million_tons'), 1), 'Million tons retained'],
    ],
    reading: (r) =>
      'Exports and bunkers accounted for ' +
      number(amount(r, 'export_share_pct'), 1) +
      '% of production.' +
      (cell(r, 'production_estimate_flag') ? ' Production was estimated.' : '') +
      (cell(r, 'bunker_estimate_flag') ? ' Bunker quantities were estimated.' : ''),
  },
  materials: {
    title: 'How much material stays in use?',
    start: 1900,
    end: 2016,
    scope:
      'The world stock model covers 177 countries. It tracks material in buildings, infrastructure, machines and goods. Each year adds new material and retires some already in use.',
    limit:
      'The estimates depend on assumptions about asset lifetimes. Retirements alone cannot tell us how much was recycled or replaced. Fuel burned and food eaten do not enter this stock.',
    metric: 'Material in use worldwide',
    series: (r) => amount(r, 'stock_gt'),
    format: (x) => number(x) + ' Gt',
    facts: (r) => [
      [number(amount(r, 'additions_gt'), 2) + ' Gt', 'Added this year'],
      [number(amount(r, 'retirements_gt'), 2) + ' Gt', 'Retired this year'],
      [number(amount(r, 'additions_gt') - amount(r, 'retirements_gt'), 2) + ' Gt', 'Net additions'],
    ],
    reading: (r) =>
      cell(r, 'status') === 'no_base'
        ? 'No previous stock is available for the first year.'
        : 'Stock change minus net additions was ' +
          number(amount(r, 'change_less_net_additions_gt'), 4) +
          ' Gt. The rounding allowance for the published figures is ±' +
          number(amount(r, 'rounding_bound_gt'), 4) +
          ' Gt.',
  },
  diet: {
    file: 'dietary',
    title: 'Food supply and dietary needs',
    start: 2000,
    end: 2024,
    scope:
      'How much would the world mean change if less food were available? Adjust the reduction and compare with the FAO requirement for the population mix.',
    limit:
      'The reduction is hypothetical. It does not measure observed waste. World means cannot show how food is distributed or who is undernourished.',
    label: 'Requirement',
    options: ['Average', 'Minimum'],
    metric: 'Supply after reduction less requirement',
    series: (r) =>
      (amount(r, 'supply_kcal_day') * (100 - Number(slider('loss').value))) / 100 -
      amount(r, 'requirement_kcal_day'),
    format: (x) => number(x, 1) + ' kcal per person per day',
    facts: (r) => [
      [number(amount(r, 'supply_kcal_day'), 0), 'Starting kcal per person per day'],
      [number(amount(r, 'requirement_kcal_day'), 0), 'Required kcal per person per day'],
      [
        number(amount(r, 'break_even_reduction_pct')) + '%',
        'Reduction that brings the two into balance',
      ],
    ],
    reading: () =>
      'Positive values mean the adjusted mean supply exceeds the selected requirement. The dashed line marks zero.',
  },
  evidence: {
    title: 'What can the records tell us?',
    label: 'Source review',
    options: [
      'Modern wheat',
      'Legacy wheat',
      'England and Wales',
      'Rome',
      'Western Han',
      'Eastern Han',
    ],
    scope:
      'Six questions account for 62 incomplete calculations. The two US wheat editions account for 57 because one missing measurement can affect many years. Choose a case to see what survives and what is missing.',
    limit:
      'A blank means we found no matching figure in the sources checked. Only an explicit zero counts as zero. These gaps cannot measure a shortage or establish why a society declined.',
  },
  records: {
    title: 'What did it take to sustain a society?',
    label: 'Question',
    options: [
      'Food',
      'Maintenance',
      'Institutions',
      'Population',
      'Energy',
      'Labour',
      'Materials',
      'Outcomes',
    ],
    scope:
      'Choose a topic to compare what the sources record. The examples differ in date, place and unit. A missing quantity is unknown, never zero.',
    limit:
      'Some entries describe the same people or project under different topics. Keep each number with its qualifier. These examples cannot be added together or used to rank societies.',
  },
  profiles: {
    title: 'What can we compare?',
    label: 'Society',
    options: ['United States', 'Industrial Britain', 'Rome', 'Western Han', 'Eastern Han', 'Tikal'],
    scope:
      'Western and Eastern Han have separate profiles. Each card gives one piece of evidence. Most cover a single place, activity or event. Together they cannot tell us the annual cost of sustaining a society.',
    limit:
      'Matched means the observations share a time and territory. Estimates depend on reconstruction. Scenarios test assumptions. Limited evidence covers only part of the question. These labels describe the evidence and cannot rank societies.',
  },
};
/** @type {Map<string,string>} */
const years = new Map();
/** @type {Map<string,string>} */
const choices = new Map([['primary', 'China']]);
/** @type {AbortController|undefined} */
let pending;
/** @param {string} value @param {string} label */
function tile(value, label) {
  const card = document.createElement('div');
  card.className = 'tile';
  const top = document.createElement('b'),
    sub = document.createElement('span');
  top.textContent = value;
  sub.textContent = label;
  card.append(top, sub);
  return card;
}
/** @param {Row} r @param {string} label */
function sourceLink(r, label) {
  const source = cell(r, 'source');
  if (!source) throw new Error('Missing source');
  const dest = new URL(source.startsWith('https://') ? source : tableRoot + source, location.href);
  if (
    !source.startsWith('https://') &&
    (dest.origin !== location.origin || !dest.pathname.includes('/downloads/'))
  )
    throw new Error('Unexpected source');
  const link = document.createElement('a');
  link.href = dest.href;
  link.textContent = label;
  return link;
}
/** @param {Row[]} rows @param {string} name */
function profiles(rows, name) {
  const records = rows.filter((r) => cell(r, 'society') === name);
  if (records.length !== 8) throw new Error('Incomplete profile');
  byId('profiles-grid').replaceChildren(
    ...records.map((r) => {
      const item = tile(
        cell(r, 'dimension') + ' · ' + cell(r, 'evidence'),
        [cell(r, 'period'), cell(r, 'geography')].filter(Boolean).join(' · '),
      );
      const detail = document.createElement('p');
      detail.textContent = cell(r, 'limit');
      item.append(detail);
      const source = cell(r, 'source');
      if (source)
        item.append(
          sourceLink(
            r,
            source.startsWith('https://')
              ? 'Source'
              : 'Data (' + (source.split('.').at(-1) ?? '').toUpperCase() + ')',
          ),
        );
      const compare = document.createElement('a');
      const topic = cell(r, 'dimension');
      compare.href = '#records/' + topic.toLowerCase();
      compare.textContent = 'Compare ' + topic.toLowerCase();
      item.append(' · ', compare);
      return item;
    }),
  );
}
const questions = new Map([
  [
    'Population',
    'A register counts people within an administrative system. A model starts from an assumed population. Check the boundary and year before dividing resources by either figure.',
  ],
  [
    'Energy',
    'Human effort and water power tell us how work was done. A fuel mass needs a heating value to yield an energy estimate. Neither tells us how much useful work was delivered.',
  ],
  [
    'Labour',
    'A task, a headcount and paid hours describe different aspects of work. To estimate total labour we need attendance and time for the same people and task.',
  ],
  [
    'Materials',
    'An ingot is a surviving object. Iron output is a flow. A road area or basket length needs more measurements before it can tell us the mass of material used.',
  ],
  [
    'Outcomes',
    'Deaths, evacuations, relief and sediment measurements answer different questions. A relief count cannot tell us how many lives were saved. Mercury in sediment cannot establish what people drank.',
  ],
  [
    'Food',
    'A crop find shows presence. A shipment shows movement. To measure a surplus we also need harvests, uses, trade and stock changes for the same period and place.',
  ],
  [
    'Maintenance',
    'A crew list gives people, a project gives elapsed time and a structure shows what was built. To measure recurring costs we need work logs and materials tied to the same asset.',
  ],
  [
    'Institutions',
    'A named office shows who was responsible. A roster counts people. To measure what an institution consumed we need actual inputs for the same service and period.',
  ],
]);
/** @param {Row[]} rows @param {string} question */
function compareRecords(rows, question) {
  const list = byId('records');
  const note = document.createElement('p');
  note.textContent = questions.get(question) ?? '';
  list.replaceChildren(note);
  for (const name of panels['profiles']?.options ?? []) {
    const selected = rows.filter(
      (r) => cell(r, 'dimension') === question && cell(r, 'society') === name,
    );
    const heading = document.createElement('h3');
    heading.textContent = name;
    list.append(heading);
    if (!selected.length) {
      const gap = document.createElement('p');
      gap.textContent = 'No matching record in this collection.';
      list.append(gap);
    }
    for (const r of selected) {
      const row = document.createElement('div');
      row.className = 'record';
      const subject = document.createElement('div'),
        measure = document.createElement('div'),
        detail = document.createElement('div');
      const indicator = document.createElement('b'),
        location = document.createElement('small');
      indicator.textContent = cell(r, 'indicator');
      location.textContent = cell(r, 'geography') + ' · ' + cell(r, 'period');
      subject.append(indicator, location);
      const value = document.createElement('b'),
        kind = document.createElement('small');
      kind.textContent = cell(r, 'kind');
      value.textContent = cell(r, 'value')
        ? amount(r, 'value').toLocaleString('en-US', { maximumFractionDigits: 5 }) +
          ' ' +
          cell(r, 'unit')
        : 'No quantity';
      measure.append(kind, value);
      detail.append(cell(r, 'limit'), sourceLink(r, cell(r, 'locator')));
      row.append(subject, measure, detail);
      list.append(row);
    }
  }
}
// Source rows keep the comparison blank whenever no independent measurement survives.
/** @param {Row[]} rows @param {string} topic */
function evidence(rows, topic) {
  const list = byId('evidence-list');
  const selected = rows.filter((r) => cell(r, 'topic') === topic);
  if (!selected.length) throw new Error('Missing evidence');
  list.replaceChildren();
  for (const r of selected) {
    const section = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = cell(r, 'subject') + ' · ' + cell(r, 'period');
    const details = document.createElement('div');
    details.className = 'measurements';
    const count = amount(r, 'checks');
    details.append(
      tile(number(amount(r, 'known'), 0) + ' ' + cell(r, 'unit'), cell(r, 'kind')),
      tile('Missing', cell(r, 'missing')),
    );
    const result = document.createElement('p');
    result.textContent = cell(r, 'finding') + ' ' + cell(r, 'limit');
    const label = document.createElement('small');
    label.textContent =
      String(count) + (count === 1 ? ' incomplete calculation' : ' incomplete calculations');
    section.append(
      title,
      label,
      details,
      result,
      sourceLink(r, cell(r, 'locator')),
      ' · ',
      sourceLink({ source: cell(r, 'comparison') }, cell(r, 'reference')),
    );
    if (topic === 'Modern wheat' || topic === 'Legacy wheat') {
      section.append(' · ', sourceLink({ source: 'wheat-uses.csv' }, 'Annual checks (CSV)'));
    }
    list.append(section);
  }
}
/** @param {Row[]} rows @param {string} region */
function timber(rows, region) {
  const list = byId('records');
  list.replaceChildren();
  for (const r of rows.filter((row) => cell(row, 'region') === region)) {
    const row = document.createElement('div');
    row.className = 'record';
    /** @param {string} key */
    const volume = (key) => number(amount(r, key) / 1e6, 3) + ' billion ft³';
    row.append(
      tile(cell(r, 'year'), 'Inventory reference year'),
      tile(volume('balance_kcf'), 'Net growth less removals per year'),
      tile(volume('net_growth_kcf') + ' grown', volume('removals_kcf') + ' removed per year'),
    );
    list.append(row);
  }
}
/** @param {number[]} values @param {number} index */
function draw(values, index) {
  const low = Math.min(0, ...values),
    high = Math.max(0, ...values);
  /** @param {number} value */
  const y = (value) => 174 - (162 * (value - low)) / (high - low || 1);
  /** @param {number} i */
  const x = (i) => 10 + (i * 820) / (values.length - 1);
  const current = values[index];
  if (current === undefined) throw new Error('Missing year');
  const trace = values.map((v, i) => (i ? 'L' : 'M') + String(x(i)) + ' ' + String(y(v))).join(' ');
  const zero = y(0);
  byId('trace').setAttribute('d', trace);
  byId('fill').setAttribute('d', trace + ' L830 ' + String(zero) + ' H10 Z');
  byId('zero').setAttribute('d', 'M10 ' + String(zero) + ' H830');
  byId('guide').setAttribute('d', 'M' + String(x(index)) + ' 10 V174');
  byId('point').setAttribute('cx', String(x(index)));
  byId('point').setAttribute('cy', String(y(current)));
}
/** @param {string} key @param {Chart | Intro} p @param {Row[]} rows */
function mount(key, p, rows) {
  const options = byId('options'),
    time = slider('time'),
    loss = slider('loss');
  if (!(options instanceof HTMLSelectElement)) throw new Error('Missing options');
  const profile = !('start' in p);
  byId('records').hidden = key !== 'records' && key !== 'timber';
  byId('evidence-list').hidden = key !== 'evidence';
  byId('gaps-link').hidden = key !== 'wheat' && key !== 'records' && key !== 'trade';
  byId('gaps-link').setAttribute(
    'href',
    key === 'records' ? '#evidence' : '#evidence/modern-wheat',
  );
  byId('chart').hidden = profile;
  byId('profiles-grid').hidden = key !== 'profiles';
  byId('choice').hidden = !p.options;
  byId('reduction').hidden = key !== 'diet';
  show('choice-label', p.label ?? '');
  options.replaceChildren(...(p.options ?? []).map((s) => new Option(s, s)));
  if (p.options) options.value = choices.get(key) ?? options.value;
  show('title', p.title);
  show('scope', p.scope);
  show('limit', p.limit);
  const update = () => {
    if (p.options) choices.set(key, options.value);
    if (profile) {
      if (key === 'evidence') evidence(rows, options.value);
      else if (key === 'timber') timber(rows, options.value);
      else if (key === 'records') compareRecords(rows, options.value);
      else profiles(rows, options.value);
      return;
    }
    const records =
      key === 'diet'
        ? rows.filter((r) => cell(r, 'requirement_basis') === options.value.toLowerCase())
        : rows;
    const step = p.step ?? 1;
    if (
      records.length !== (p.end - p.start) / step + 1 ||
      records.some((r, i) => amount(r, 'year') !== p.start + step * i)
    )
      throw new Error('Unexpected years');
    const i = options.selectedIndex,
      values = records.map((r) => p.series(r, i));
    if (!values.every(Number.isFinite)) throw new Error('Unexpected series');
    const current = (Number(time.value) - p.start) / step;
    const r = records[current],
      v = values[current];
    if (!r || v === undefined) throw new Error('Unexpected year');
    const label = p.format(v, i);
    years.set(key, time.value);
    show('year', amount(r, 'year'));
    show('metric', p.metric);
    show('value', label);
    show('percent', loss.value + '%');
    show(
      'graph-title',
      p.metric +
        ' from ' +
        String(p.start) +
        ' to ' +
        String(p.end) +
        '. ' +
        cell(r, 'year') +
        ' · ' +
        label,
    );
    time.setAttribute('aria-valuetext', cell(r, 'year') + ' · ' + label);
    byId('facts').replaceChildren(...p.facts(r, i).map((pair) => tile(...pair)));
    show('reading', p.reading(r, i, records[0] ?? r));
    draw(values, current);
  };
  if (!profile) {
    time.min = String(p.start);
    time.max = String(p.end);
    time.step = String(p.step ?? 1);
    time.value = years.get(key) ?? String(p.initial ?? p.end);
    show('first', p.start);
    show('last', p.end);
  }
  time.oninput = loss.oninput = update;
  options.onchange = () => {
    if (profile || key === 'primary')
      history.replaceState(
        null,
        '',
        '#' + key + '/' + options.value.toLowerCase().replaceAll(' ', '-'),
      );
    update();
  };
  update();
}
async function select() {
  const [hash = '', topic] = location.hash.slice(1).split('/'),
    key = Object.hasOwn(panels, hash) ? hash : 'energy',
    p = panels[key];
  if (!p) return;

  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === '#' + key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  const article = byId('content');
  article.hidden = true;
  byId('retry').hidden = true;
  const file = tableRoot + (p.file ?? key) + '.csv';
  byId('csv').setAttribute('href', file);
  show('status', 'Loading the account…');
  try {
    const response = await fetch(file, { signal: controller.signal });
    if (!response.ok) throw new Error('Table unavailable');
    const content = await response.text();
    if (controller.signal.aborted) return;
    const [first = '', ...lines] = content.trimEnd().split(/\r?\n/),
      fields = first.split(',');
    const rows = lines.map((l) => {
      const parts = l.split(',');
      if (parts.length !== fields.length || l.includes('"')) throw new Error('Unexpected record');
      return Object.fromEntries(fields.map((k, i) => [k, parts[i] ?? '']));
    });
    if (key === 'primary') {
      const areas = fields.slice(5).filter((name) => !name.startsWith('Group - '));
      if (areas.length !== 86 || !areas.includes('China')) throw new Error('Unexpected coverage');
      primaryAreas.splice(0, primaryAreas.length, ...areas);
    }
    const selected = p.options?.find((opt) => opt.toLowerCase().replaceAll(' ', '-') === topic);
    if (selected !== undefined) choices.set(key, selected);
    mount(key, p, rows);
    article.hidden = false;
    if (
      selected !== undefined ||
      (hash === key && p.options && window.matchMedia('(max-width: 570px)').matches)
    ) {
      byId('options').focus({ preventScroll: true });
      byId('title').scrollIntoView({ block: 'start' });
    }
    show('status', '');
  } catch {
    if (controller.signal.aborted) return;
    show('status', 'This table could not be loaded. The individual downloads are available below.');
    byId('retry').hidden = false;
  }
}
const refresh = () => {
  void select();
};
window.addEventListener('hashchange', refresh);
byId('retry').onclick = refresh;
refresh();
