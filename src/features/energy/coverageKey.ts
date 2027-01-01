import { localLabel, overseas } from './territoryRates';
import { isGroup, isContext } from './historicRates';
import type { Metric, Point } from '../../data/societyRates';
import { element as el } from '../../ui/dom';
import type { Mark } from './societyLayer';
import type { Records } from './societyData';

const colours = {
  Matched: '#78efb4',
  Estimated: '#39ecff',
  'No population match': '#ffb449',
  'No balance': '#e392ff',
  Reported: '#78efb4',
  Derived: '#39ecff',
  Combined: '#ffd36d',
  'Local proxy': '#c2a5ff',
  'Other evidence': '#a9b6cc',
  'Outside period': '#a9b6cc',
};
type Status = keyof typeof colours;

export function statusOf(value: Point | undefined, metric: Metric): Status {
  if (typeof value?.power !== 'number') return 'No balance';
  if (metric === 'power') return value.derived === true ? 'Derived' : 'Reported';
  if (value.person === null) return 'No population match';
  return value.proxy === undefined ? 'Matched' : 'Estimated';
}

function category(area: Records['areas'][number], year: number, metric: Metric): Status {
  const row = area.series.find((p) => p.year === year);
  if (isGroup(area.code)) return row ? 'Combined' : 'Outside period';
  if (overseas(area.code) && !row) return 'Outside period';
  if (area.code === 'LIE') return 'Local proxy';
  return isContext(area.code) ? 'Other evidence' : statusOf(row, metric);
}

export function coverageDots(
  records: Records,
  year: number,
  metric: Metric,
  fly: (point: Mark['point']) => void,
): Mark[] {
  const dots: Mark[] = [];
  for (const area of records.areas) {
    const point = area.point;
    if (!point) continue;
    const status = category(area, year, metric);
    if (status === 'Outside period') continue;
    const dot: Mark = { point, colour: colours[status], height: null, status };
    if (records.selected.includes(area.code)) {
      dot.label =
        (isGroup(area.code) ? area.name.replace(/ · .*/, '') : area.code) + ' · ' + status;
      if (status === 'Local proxy') dot.label = 'LIE · ' + localLabel(year, metric);
      dot.focus = () => {
        fly(point);
      };
    }
    dots.push(dot);
  }
  return dots;
}

export function coverageKey(marks: Mark[]): HTMLElement {
  const key = el('div', { class: 'energy-coverage' });
  for (const [status, colour] of Object.entries(colours)) {
    const count = marks.filter((m) => m.status === status).length;
    if (!count) continue;
    const item = el('span', {}, String(count) + ' ' + status.toLowerCase());
    item.style.borderColor = colour;
    key.append(item);
  }
  return key;
}

// A predecessor's consumption cannot be divided among later territories
// without independent allocation evidence. See docs/energy-metabolism.md.
const earlier = [
  ['ARM AZE BLR EST GEO KAZ KGZ LVA LTU MDA RUS TJK TKM UKR UZB', 'Soviet Union'],
  ['BIH HRV MKD SVN', 'Yugoslavia'],
  ['CZE SVK', 'Czechoslovakia'],
  ['SRB MNE', 'Serbia and Montenegro'],
  ['SSD SDN', 'former Sudan'],
  ['CUW BES SXM', 'Netherlands Antilles'],
  ['BLM MAF', 'Guadeloupe'],
  ['TLS', 'Indonesia'],
] as const;

export function earlierScope(code: string): string {
  const match = earlier.find(([codes]) => codes.split(' ').includes(code));
  return match
    ? ' Earlier accounts for the wider area (' +
        match[1] +
        ') cannot be assigned to this territory.'
    : '';
}

// Keep the same controls as the clock runs, including the open comparison.
export function groupCoverage(
  controls: HTMLElement,
  records: Records,
  year: number,
  metric: Metric,
): void {
  const groups = new Map<string, HTMLOptGroupElement>();
  for (const area of records.areas) {
    const status = category(area, year, metric);
    const group = groups.get(status) ?? el('optgroup', { label: status });
    group.append(el('option', { value: area.code }, area.name));
    groups.set(status, group);
  }
  const ordered = [
    'No population match',
    'No balance',
    'Combined',
    'Local proxy',
    'Other evidence',
    'Estimated',
    'Matched',
    'Reported',
    'Derived',
    'Outside period',
  ];
  for (const menu of controls.querySelectorAll<HTMLSelectElement>('.coverage-area')) {
    const selected = menu.value;
    menu.replaceChildren(
      ...ordered.flatMap((label) => {
        const group = groups.get(label);
        return group ? [group.cloneNode(true)] : [];
      }),
    );
    menu.value = selected;
  }
}
