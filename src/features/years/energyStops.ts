import type { ViewState } from '../../state/viewState';
import type { YearsWindow } from '../../state/yearsWindow';
import { astronomicalYear, formatYear } from '../../time/year';
import { element } from '../../ui/dom';
import { energyDates, type EnergyDate } from './energyDates';
import './energyStops.css';

interface Cluster {
  centre: number;
  width: number;
  dates: EnergyDate[];
}
const size = 46;

// Divide the track into touch targets. A tick and its label always open the same list.
export function clusters(dates: EnergyDate[], range: YearsWindow, width: number): Cluster[] {
  const cells = Math.max(1, Math.floor(width / size));
  const step = width / cells;
  const result = new Map<number, Cluster>();
  for (const date of dates) {
    const offset = (date.year - range.first) / (range.last - range.first);
    const cell = Math.min(cells - 1, Math.floor(offset * cells));
    const group = result.get(cell);
    if (group) group.dates.push(date);
    else result.set(cell, { centre: (cell + 0.5) * step, width: step, dates: [date] });
  }
  return [...result.values()];
}

function yearText(year: number) {
  return year < 1000 ? formatYear(astronomicalYear(year)) : String(year);
}

function label({ year, end }: EnergyDate) {
  return end === undefined ? yearText(year) : String(year) + '–' + yearText(end);
}

function group(
  { centre, width, dates }: Cluster,
  range: YearsWindow,
  track: number,
  onYear: (year: number) => void,
) {
  const menu = element('div', {
    class: 'energy-date-list',
    popover: 'auto',
    role: 'group',
    'aria-label': 'Visit an energy date',
  });
  const trigger = element('button', { type: 'button', class: 'energy-date' });
  trigger.style.left = String(centre) + 'px';
  trigger.style.width = String(width) + 'px';
  trigger.popoverTargetElement = menu;
  trigger.onclick = () => {
    const { top, left, width } = trigger.getBoundingClientRect();
    menu.style.bottom = String(window.innerHeight - top + 8) + 'px';
    menu.style.left =
      String(Math.max(12, Math.min(left + width / 2 - 145, window.innerWidth - 302))) + 'px';
  };
  const text = dates.map((d) => label(d) + ' · ' + d.kind + ' · ' + d.detail).join('\n');
  trigger.setAttribute('aria-label', text);
  trigger.title = text;
  const items = dates.map((d) => {
    const item = element(
      'button',
      { type: 'button' },
      element('strong', {}, label(d) + ' · ' + d.kind),
      d.detail,
    );
    item.onclick = () => {
      menu.hidePopover();
      onYear(d.year);
      trigger.focus({ preventScroll: true });
    };
    menu.append(item);
    return { item, date: d };
  });
  function update(year: number) {
    const current = dates.find((d) => d.year === year);
    const show = current ?? dates.find((d) => d.year === 1914 || d.year === 100) ?? dates[0];
    if (!show) return;
    const x = (track * (show.year - range.first)) / (range.last - range.first);
    trigger.style.setProperty('--tick', String(x - centre + width / 2) + 'px');
    trigger.dataset['kind'] = show.kind;
    trigger.setAttribute('aria-current', String(!!current));
    trigger.textContent = yearText(show.year) + (dates.length > 1 ? '⁺' : '');
    for (const { item, date } of items) item.setAttribute('aria-current', String(date === current));
  }
  return { menu, trigger, update, dates };
}

export function createEnergyStops(onYear: (year: number) => void): {
  root: HTMLElement;
  render(state: ViewState, shown: YearsWindow): void;
} {
  const root = element('div', {
    class: 'map-stops energy-stops',
    role: 'group',
    'aria-label': 'Energy dates and coverage',
    'data-testid': 'energy-stops',
    hidden: '',
  });
  let dates: EnergyDate[] = [];
  let range: YearsWindow = { first: 0, last: 1 };
  let year = 0;
  let drawn: ReturnType<typeof group>[] = [];
  let key = '';
  function layout() {
    // The year readout can resize the row. Keep keyboard focus on the same date
    // even when the new width regroups its neighbours.
    const focus = drawn.find(
      (g) => g.trigger === document.activeElement || g.menu.contains(document.activeElement),
    );
    const selected = focus?.dates.find((d) => d.year === year) ?? focus?.dates[0];
    const width = root.clientWidth;
    drawn = clusters(dates, range, width).map((g) => group(g, range, width, onYear));
    root.replaceChildren(...drawn.flatMap(({ trigger, menu }) => [trigger, menu]));
    for (const g of drawn) g.update(year);
    if (selected)
      drawn
        .find((g) => g.dates.some((d) => d.year === selected.year))
        ?.trigger.focus({ preventScroll: true });
  }
  new ResizeObserver(layout).observe(root);
  function render(state: ViewState, shown: YearsWindow) {
    const next = energyDates(state, shown);
    if (!next.length && root.hidden === true) return;
    root.hidden = !next.length;

    const signature = [
      state.energyView,
      state.energyBasis,
      shown.first,
      shown.last,
      next.length,
    ].join('/');
    year = state.time.date.year;
    if (signature !== key) {
      key = signature;
      dates = next;
      range = shown;
      layout();
    } else for (const g of drawn) g.update(year);
  }
  return { root, render };
}
