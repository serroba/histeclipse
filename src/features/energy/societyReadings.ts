import { elementAt } from '../../util/arrays';
import { fmt } from '../../data/energyTables';
import { decade, globalSupply, type Metric, type Point } from '../../data/societyRates';
import type { WorldEnergy } from '../../data/worldEnergy';
import type { Mark, Metabolism } from './societyLayer';
import type { GeoPoint, ViewState } from '../../state/viewState';
import { element as el } from '../../ui/dom';
import { colours } from './worldChart';
import type { Area, Evidence, Records } from './societyData';

const highlight = ['#66ffdf', '#ffbc63'];
const compact = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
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
function entry(area: Area, year: number, m: Metric, colour: string, fly: Fly) {
  const { name, point, series } = area;
  const row = series.find((r) => r.year === year);
  const n = row?.[m] ?? null;
  const text =
    n === null ? 'Unavailable' : compact.format(n) + (m === 'person' ? ' W/person' : ' GW');
  const title = name + ' · ' + text;
  const focus = () => {
    if (point) fly(point);
  };
  const control = button(title, focus);
  control.disabled = !point;
  control.style.color = colour;
  const detail = el(
    'details',
    {},
    el('summary', {}, change(series, year, m)),
    row?.flag ?? '',
    ' ',
    row?.note ?? '',
  );
  return { title, text, control, detail, focus };
}

function evidence(item: Evidence, body: HTMLElement, marks: Mark[], fly: Fly, main: boolean) {
  const card = el(
    'details',
    { class: 'energy-source' },
    el('summary', {}, item.name + ' · ' + elementAt(item.rows, 0).basis),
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
    label: item.name + ' · Evidence',
    focus,
  });
}

function columnHeight(area: Area, year: number, m: Metric) {
  const value = area.series.find((r) => r.year === year)?.[m];
  return value === null || value === undefined
    ? null
    : 0.12 * Math.sqrt(value / (m === 'person' ? 2000 : 350));
}
function shortName(area: Area) {
  return area.code === 'SE' ? area.name : area.code === 'EW' ? 'Eng. & Wales' : area.code;
}
export function compareRates(
  state: ViewState,
  records: Records,
  body: HTMLElement,
  fly: Fly,
): Metabolism {
  const marks: Mark[] = [];
  const { areas, cases, selected } = records;
  const year = state.time.date.year;
  const m = state.energyBy === 'person' ? 'person' : 'power';
  for (const area of areas) {
    const index = selected.indexOf(area.code);
    const colour = highlight[index] ?? '#73caff';
    const height = columnHeight(area, year, m);
    const point = area.point;
    if (index === -1) {
      if (point && height !== null) marks.push({ point, colour, height });
      continue;
    }
    const row = entry(area, year, m, colour, fly);
    if (point && height !== null)
      marks.push({
        point,
        colour,
        height,
        label: shortName(area) + ' · ' + row.text,
        focus: row.focus,
      });
    const box = el('div', { class: 'metabolism-reading' }, row.control, row.detail);
    box.style.order = String(index);
    if (!point) box.append(caption('No matching outline'));
    body.append(box);
  }
  if (areas.length) {
    body.append(
      caption(
        'Tap a rate to locate it. Height follows the square root of the rate. Missing values have no column.',
      ),
    );
    const old = year < 1990;
    body.append(
      caption(
        old
          ? 'Reconstructed inputs. Full estimates include food and draught feed. Coverage differs and changes in 1851. Keep separate from modern final use.'
          : 'UN final use. Tap land to select a reporting area. Positions follow 2024 outlines.',
      ),
    );
  }
  if (cases.length) {
    body.append(
      caption(
        'Violet pins locate evidence approximately. They do not measure an empire or follow its borders.',
      ),
    );
    for (const item of cases) evidence(item, body, marks, fly, !areas.length);
  }
  return { marks, sectors: [] };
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
