import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Earth } from './earth';
import { action, views, highlight } from './views';

import { element } from '../ui/dom';
import type { RecordPin } from './world';
import { EARTH_AGE_MA } from '../deepTime/scale';
import { surface } from './surface';
import './sheet.css';

export interface MapSheet {
  dialog: HTMLDialogElement;
  start: () => void;
  render(state: ViewState, records: RecordPin[], selected: string | null): void;
}

export interface Clock {
  held: { resume(): void };
  playing(): boolean;
  step(joined: boolean): void;
  stopPlay(): void;
}

function timeline(time: Clock, store: Store<ViewState>) {
  const age = element('output', { 'aria-label': 'Selected age' });
  const slider = element('input', {
    type: 'range',
    step: '0.1',
    max: '0',
    'aria-label': 'Millions of years ago',
  });
  const play = action('Play', () => {
    if (time.playing()) time.stopPlay();
    else time.held.resume();
    updatePlay();
  });
  function updatePlay(): void {
    const label = time.playing() ? 'Pause' : 'Play';
    play.textContent = label;
    play.setAttribute('aria-label', label);
  }
  slider.addEventListener('input', () => {
    time.stopPlay();
    time.step(true);
    store.set((state) => ({ ...state, ma: -slider.valueAsNumber }));
  });
  return {
    bar: element('footer', {}, play, slider, age),
    update(ma: number, oldest: number) {
      slider.min = String(-oldest);
      slider.value = String(-ma);
      age.textContent = String(ma) + ' Ma';
      slider.setAttribute('aria-valuetext', age.textContent);
      updatePlay();
    },
  };
}

function makePanel() {
  const filter = element('input', {
    type: 'search',
    placeholder: 'Search finds or sites',
    'aria-label': 'Search finds or sites',
  });
  const list = element('div', { class: 'atlas-records' });
  const count = element('strong', {});
  const toggle = action('Browse finds', () => {
    expand(toggle.getAttribute('aria-expanded') !== 'true');
  });
  const panel = element(
    'aside',
    {},
    toggle,
    element('div', { class: 'atlas-count' }, count),
    filter,
    list,
  );
  function expand(open: boolean): void {
    toggle.setAttribute('aria-expanded', String(open));
    panel.classList.toggle('is-open', open);
  }
  expand(false);
  return { panel, filter, toggle, list, count, expand };
}
function recordsPanel(inspect: (pin: RecordPin) => void) {
  const { panel, filter, toggle, list, count, expand } = makePanel();
  const all = action('All finds', reset);
  count.after(all);
  let pins: RecordPin[] = [];
  let chosen: RecordPin | undefined;
  let subset: RecordPin[] | null = null;
  function reset(): void {
    subset = null;
    filter.value = '';
    populate();
  }
  function populate(): void {
    const query = filter.value.trim().toLowerCase();
    const results = (subset ?? pins).filter((pin) =>
      (pin.name + ' ' + pin.detail).toLowerCase().includes(query),
    );
    toggle.textContent =
      chosen?.name ??
      (pins.length === 0 ? 'No finds at this age' : String(pins.length) + ' finds · Browse');
    toggle.setAttribute('aria-label', 'Browse finds · ' + toggle.textContent);
    all.hidden = subset === null;
    count.textContent = String(results.length) + (subset === null ? ' records' : ' here');
    if (!results.length) {
      list.textContent = pins.length
        ? 'No matching finds.'
        : 'No finds at this age. Try another time.';
      return;
    }
    const focused = document.activeElement;
    const id = focused instanceof HTMLElement ? focused.dataset['record'] : undefined;
    list.replaceChildren(
      ...results.map((pin) => {
        const row = action(pin.name, () => {
          inspect(pin);
        });
        row.setAttribute('aria-label', pin.name + ' ' + pin.detail);
        row.dataset['record'] = pin.id;
        row.setAttribute('aria-pressed', String(pin.id === chosen?.id));
        row.append(element('small', {}, pin.detail));
        return row;
      }),
    );
    if (id !== undefined)
      list
        .querySelector<HTMLElement>('[data-record="' + CSS.escape(id) + '"]')
        ?.focus({ preventScroll: true });
  }
  filter.addEventListener('input', populate);
  return {
    panel,
    reset() {
      reset();
      expand(false);
    },
    cluster(group: RecordPin[]) {
      expand(true);
      subset = group;
      filter.value = '';
      populate();
      list.querySelector('button')?.focus();
    },
    update(records: RecordPin[], selected: RecordPin | undefined, changed: boolean) {
      if (
        !changed &&
        pins.length === records.length &&
        pins.every((pin, i) => pin.id === records[i]?.id && pin.detail === records[i].detail) &&
        chosen?.id === selected?.id
      )
        return;
      if (changed) subset = null;
      pins = records;
      chosen = selected;
      populate();
    },
  };
}
export function createMapSheet(
  base: string,
  time: Clock,
  store: Store<ViewState>,
  globe: Earth,
  select: (id: string) => void,
): MapSheet {
  const dialog = element('dialog', { class: 'atlas-sheet', 'aria-label': 'Fossil explorer' });
  const caption = element('small', { class: 'atlas-caption' });
  const rows = recordsPanel(inspect);
  const clock = timeline(time, store);
  let pins: RecordPin[] = [];
  let chosen: RecordPin | undefined;

  let age = 0;

  const map = surface(base, caption, (group) => {
    time.stopPlay();
    if (group.length === 1 && group[0]) inspect(group[0]);
    else {
      rows.cluster(group);
    }
  });
  function inspect(pin: RecordPin): void {
    time.stopPlay();
    chosen = pin;
    select(pin.id);
    map.show(age, pins, pin.id);
    map.locate(pin);
    if (dialog.dataset['view'] === 'globe') globe.flyTo(pin.point);
    rows.update(pins, chosen, false);
    clock.update(age, store.get().deepScale === 'all' ? 540 : EARTH_AGE_MA);
    pin.inspect();
  }
  const controls = views(dialog, map, globe, store, time, () => chosen);
  dialog.addEventListener('close', () => {
    rows.reset();
    map.reset();
  });
  dialog.addEventListener('input', map.cancel);
  dialog.append(
    controls.toolbar,
    element('section', { class: 'atlas-world' }, map.stage, controls.tools, caption),
    rows.panel,
    clock.bar,
  );
  return {
    dialog,
    start: controls.reveal,
    render(state, records, selected) {
      controls.lineage.hidden = state.finds === null || state.ma === null;
      if (state.ma === null) return;
      const changed = age !== state.ma;
      age = state.ma;
      pins = records;
      chosen = pins.find((pin) => pin.id === selected);
      if (dialog.dataset['view'] === 'globe') highlight(chosen);
      map.show(age, pins, selected);

      clock.update(age, state.deepScale === 'all' ? 540 : EARTH_AGE_MA);
      rows.update(pins, chosen, changed);
    },
  };
}
