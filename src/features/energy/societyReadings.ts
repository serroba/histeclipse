import { localLabel, overseas } from './territoryRates';
import { addNotes, credits, type Visit } from './balanceNotes';
import { isContext, isGroup } from './historicRates';
import { eurostat } from './earlyEurope';
import { annualEnergy } from './taiwan';
import { elementAt } from '../../util/arrays';
import { citedText } from '../../ui/citedText';
import { coverageDots, earlierScope, statusOf } from './coverageKey';
import { amount } from './estimatedRates';
import { fullHeight, reference } from './spikeAtlas';
import { fmt } from '../../data/energyTables';
import { decade, globalSupply, type Metric, type Point } from '../../data/societyRates';
import type { WorldEnergy } from '../../data/worldEnergy';
import type { Mark, Metabolism } from './societyLayer';
import type { GeoPoint, ViewState } from '../../state/viewState';
import { element as el } from '../../ui/dom';
import { colours } from './worldChart';
import type { Area, Evidence, Records } from './societyData';

const highlight = ['#66ffdf', '#ffbc63'];

export const link = (href: string, name: string): HTMLAnchorElement =>
  el('a', { href, target: '_blank', rel: 'noopener' }, name);
export const caption = (text: string): HTMLElement => el('div', { class: 'energy-caption' }, text);
export function button(text: string, press: () => void): HTMLButtonElement {
  const b = el('button', { type: 'button' }, text);
  b.onclick = press;
  return b;
}
type Fly = (point: GeoPoint) => void;
function change(series: Point[], year: number, m: Metric) {
  const delta = decade(series, year, m);
  if (delta === null) return 'No comparable decade';
  return (delta > 0 ? '+' : '') + fmt(delta, 1) + '% since ' + String(year - 10);
}
function describeGap(
  detail: HTMLDetailsElement,
  area: Area,
  row: Point | undefined,
  year: number,
  m: Metric,
) {
  detail.open = true;
  if (typeof row?.power === 'number') {
    detail.append(' Reporting boundaries differ. Total power is available in GW.');
    return;
  }
  if (area.code === 'MNE' && year > 1990 && year < 1997) {
    detail.append(
      ' Separate balances exist for 1990 and 1997–2004. This year has a combined account only.',
    );
    return;
  }
  const first = area.series.find((p) => p[m] !== null);
  if (first && first.year > year)
    detail.append(
      ' First separate reading here in ' + String(first.year) + '.' + earlierScope(area.code),
    );
}

function missingTitle(area: Area, row: Point | undefined, m: Metric) {
  if (area.code === 'LIE') return 'Why this estimate stays separate';
  if (isContext(area.code)) return 'Other evidence · no comparable total';
  return isGroup(area.code) || overseas(area.code) ? 'Outside period' : statusOf(row, m);
}

function entry(area: Area, year: number, m: Metric, colour: string, fly: Fly) {
  const { name, point, series } = area;
  const row = series.find((r) => r.year === year);
  const value = amount(row, m);
  const proxy = m === 'person' ? row?.proxy : undefined;
  const text = value === '—' ? 'Unavailable' : value + (m === 'person' ? ' W/person' : ' GW');
  const title =
    name +
    ' · ' +
    (area.code === 'LIE' ? localLabel(year, m) : isContext(area.code) ? 'Other evidence' : text);
  const focus = () => {
    if (point) fly(point);
  };
  const control = button(title, focus);
  control.disabled = !point;
  control.style.color = colour;
  const detail = el(
    'details',
    {},
    el(
      'summary',
      {},
      value === '—'
        ? missingTitle(area, row, m)
        : (proxy !== undefined ? 'Estimate · ' : '') + change(series, year, m),
    ),
    proxy ?? row?.flag ?? '',
    ' ',
    row?.note ?? '',
  );
  if (value === '—') describeGap(detail, area, row, year, m);
  return { title, text, control, detail, focus };
}

function evidence(item: Evidence, body: HTMLElement, marks: Mark[], fly: Fly, main: boolean) {
  const first = elementAt(item.rows, 0);
  const summary = item.id === 'rome' ? 'Fuel scenarios' : first.headline;
  const card = el(
    'details',
    { class: 'energy-source' },
    el('summary', {}, item.name + ' · ' + first.basis),
  );
  card.open = main;
  const focus = () => {
    card.open = true;
    fly(item.point);
    card.scrollIntoView({ block: 'nearest' });
  };
  if (main) body.append(button('Locate ' + item.name, focus));
  else card.append(button('Locate ' + item.name, focus));
  for (const row of item.rows) {
    const href = row.source.startsWith('../') ? row.source.slice(3) : row.source;
    card.append(
      el(
        'p',
        {},
        el('strong', {}, row.label + ' · ' + row.headline),
        ' ',
        row.detail,
        ' ',
        row.limit,
        ' ',
        link(href, 'Source ↗'),
      ),
    );
  }
  body.append(card);
  marks.push({
    point: item.point,
    colour: '#efc3ff',
    height: null,
    label: item.name + ' · ' + summary,
    focus,
  });
}

function columnHeight(value: number | null | undefined, m: Metric, spikes: boolean) {
  return value === null || value === undefined
    ? null
    : spikes
      ? fullHeight * Math.sqrt(value / reference[m])
      : 0.12 * Math.sqrt(value / (m === 'person' ? 2000 : 350));
}
function shortName(area: Area) {
  if (isGroup(area.code)) return area.name.replace(/ · .*/, '');
  if (area.code === 'US') return 'US primary';
  return area.code === 'SE' ? area.name : area.code === 'EW' ? 'Eng. & Wales' : area.code;
}
function accountingNote(state: ViewState, body: HTMLElement, atlas: boolean, marks: Mark[]) {
  if (
    marks.some(
      (mark) => mark.proxy === true || mark.status === 'Estimated' || mark.status === 'Derived',
    )
  )
    body.append(
      caption(
        state.energyBy === 'power'
          ? '≈ Derived power. We summed reported final-use products. Some quantities are estimates. These figures stay outside the UN balance totals.'
          : '≈ Estimated W/person. Population sources, dates or boundaries differ. Open a country’s estimate for details. Charts and matched totals exclude these estimates.',
      ),
    );
  body.append(
    caption(
      atlas && state.energyDisplay === 'coverage'
        ? 'Choose an area by coverage in either list. Combined accounts can overlap separate estimates. The violet local proxy uses sales and imports. Other evidence covers only part of use or overlaps another area. Blank rates do not mean zero.'
        : atlas
          ? 'One spike per mapped reporting area. Height follows the square root of the rate. Read the tip colour against the same scale each year. Areas without a matching value stay blank.'
          : 'Tap a rate to locate it. Height follows the square root of the rate. Missing values have no column.',
    ),
  );

  const year = state.time.date.year;
  if (state.energyView === 'accounts')
    body.append(
      caption(
        'US gross primary consumption and Swedish supply use different definitions. Compare changes within each series. The US population source changes in 1980. Sweden excludes international aviation from 1990.',
      ),
    );
  else {
    const old = year < 1990;
    body.append(
      caption(
        old
          ? 'Reconstructed inputs. Full estimates include food and draught feed. Coverage changes in 1851, 1856, 1864 and 1895. After 1914 only Sweden has a verified territory. Keep separate from modern final use.'
          : 'UN final use with Taiwan, Eurostat and IEA supplements. Combined readings can overlap individual areas. Do not sum the spikes. Tap land or a marker. Positions use 2024 outlines or representative points for small areas.',
      ),
    );
  }
}
function provenance(body: HTMLElement) {
  body.append(
    el(
      'details',
      { class: 'energy-source' },
      el('summary', {}, 'Population and map sources'),
      ...citedText(
        'Population from [World Bank](worldBankWdi) and [UN DESA World Population Prospects 2024](unWpp2024) for ten island areas, Taiwan, early European and IEA rates, the added UN commodity records, Montenegro and Liechtenstein. We converted population to person-days. UN estimates end in 2023. The 2024 values use the medium projection. Small-area points use [Natural Earth](naturalEarth) 1:10m map units.',
      ),
      ' ',
      link('https://creativecommons.org/licenses/by/3.0/igo/', 'UN licence · CC BY 3.0 IGO ↗'),
      ' We converted 19 earlier balances from ',
      link(eurostat, 'Eurostat, nrg_bal_s ↗'),
      ' (accessed 31 December 2026) to average power for 1990–91. Charts and UN totals exclude these and Taiwan. ',
      'Taiwan Ministry of Economic Affairs, Energy Administration, 2026. ',
      link(
        annualEnergy(2024),
        'Annual Domestic Energy Consumption Data, 11158, 24 December 2026 ↗',
      ),
      '. For 1990–2004 we use the same agency’s ',
      link(annualEnergy(1990), 'OECD-format Energy Balances, 2021 edition ↗'),
      ' under its ',
      link(
        'https://www.moeaea.gov.tw/ECW/populace/content/Content.aspx?menu_id=2900',
        'open data declaration ↗',
      ),
      '. Converted from tonnes or thousand tonnes of oil equivalent. The open data are available for reuse under the terms and conditions of the ',
      link('https://data.gov.tw/license', 'Open Government Data License 1.0 ↗'),
      '.',
    ),
  );
}
function spikeMap(records: Records, state: ViewState) {
  if (!records.shapes || state.energyDisplay === 'columns') return;
  return {
    shapes: state.layers.has('empires') ? noOutlines : records.shapes,
    selected: state.energyDisplay === 'clear' ? [] : records.selected,
  };
}
const noOutlines: NonNullable<Records['shapes']> = [];
function evidencePins(
  cases: Evidence[],
  body: HTMLElement,
  marks: Mark[],
  fly: Fly,
  main: boolean,
) {
  const romanMap = cases.some((c) => c.id === 'rome');
  if (cases.length) {
    body.append(
      caption(
        romanMap
          ? 'Violet pins locate evidence. The outline is the study map. The paper gives a different western limit for population. Neither boundary defines the empire.'
          : 'Violet pins locate evidence approximately. They do not measure an empire or follow its borders.',
      ),
    );
    for (const item of cases) evidence(item, body, marks, fly, main);
  }
  return romanMap;
}
function measure(area: Area, year: number, m: Metric, spikes: boolean) {
  const reading = area.series.find((r) => r.year === year);
  return {
    height: columnHeight(reading?.[m], m, spikes),
    proxy: reading?.derived === true || (m === 'person' && reading?.proxy !== undefined),
  };
}
function readings(
  state: ViewState,
  records: Records,
  body: HTMLElement,
  fly: Fly,
  atlas: boolean,
  m: Metric,
  visit: Visit,
) {
  const marks: Mark[] = [];
  const { areas, selected } = records;
  const year = state.time.date.year;
  for (const area of areas) {
    const index = selected.indexOf(area.code);
    const colour = highlight[index] ?? '#73caff';
    const { height, proxy } = measure(area, year, m, atlas);
    const point = area.point;
    if (index === -1) {
      if (state.energyDisplay !== 'pair' && point && height !== null)
        marks.push({ point, colour, height, proxy });
      continue;
    }
    const row = entry(area, year, m, colour, fly);
    addNotes(row.detail, area.code, year, index, visit);
    if (point && area.code === 'LIE' && state.energyDisplay !== 'clear')
      marks.push({
        point,
        colour: '#c2a5ff',
        height: null,
        status: 'Local proxy',
        label: 'LIE · ' + localLabel(year, m),
        focus: row.focus,
      });
    if (point && height !== null)
      marks.push({
        point,
        colour,
        height,
        proxy,
        ...(atlas && state.energyDisplay === 'clear'
          ? {}
          : { label: shortName(area) + ' · ' + row.text }),
        focus: row.focus,
      });
    const box = el('div', { class: 'metabolism-reading' }, row.control, row.detail);
    box.style.order = String(index);
    if (!point) box.append(caption('No matching outline'));
    body.append(box);
  }
  return marks;
}
export function compareRates(
  state: ViewState,
  records: Records,
  body: HTMLElement,
  fly: Fly,
  visit: Visit,
): Metabolism {
  const { areas, cases } = records;
  const atlas = spikeMap(records, state);
  const year = state.time.date.year;
  const m = state.energyBy === 'person' ? 'person' : 'power';
  const marks = readings(state, records, body, fly, atlas !== undefined, m, visit);
  if (records.shapes) {
    provenance(body);
    body.append(credits());
  }
  const displayed =
    atlas && state.energyDisplay === 'coverage' ? coverageDots(records, year, m, fly) : marks;
  if (areas.length) accountingNote(state, body, atlas !== undefined, displayed);
  const romanMap = evidencePins(cases, body, marks, fly, !areas.length);
  return { marks: displayed, sectors: [], romanMap, ...(atlas ? { atlas } : {}) };
}

export function planetSupply(
  world: WorldEnergy,
  people: number[],
  year: number,
  body: HTMLElement,
): Metabolism {
  const index = year - world.first;
  const series = globalSupply(world, people);
  const row = series[index];
  if (!row) return { marks: [], sectors: [] };
  const power = fmt(row.power / 1000, 2) + ' TW';
  body.append(
    el('strong', { class: 'metabolism-power' }, power + ' · ' + fmt(row.person) + ' W/person'),
    caption(change(series, year, 'power')),
    caption(
      'World primary supply before conversion. Excludes traditional biomass. The ring shows fuel shares by arc length.',
    ),
  );
  const fuels = Object.entries(world.fuels).map(([name, values]) => ({
    name,
    value: elementAt(values, index),
    colour: colours[name as keyof typeof colours],
  }));
  const total = fuels.reduce((sum, fuel) => sum + fuel.value, 0);
  const key = el('div', { class: 'metabolism-fuels' });
  const sectors = fuels.map(({ name, value, colour }) => {
    const fraction = value / total;
    const label = el('span', {}, name + ' ' + fmt(fraction * 100, 1) + '%');
    label.style.borderColor = colour;
    key.append(label);
    return { colour, fraction };
  });
  body.append(
    key,
    caption(
      'Energy Institute · Shares use the sum of the components, which can differ slightly from the published total.',
    ),
  );
  return { marks: [], sectors };
}
