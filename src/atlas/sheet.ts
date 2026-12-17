import type { Store } from '../state/store';
import type { ViewState } from '../state/viewState';
import type { Globe } from '../globe/globe';

import { element } from '../ui/dom';
import type { RecordPin } from './world';
import { EARTH_AGE_MA } from '../deepTime/scale';
import { surface, type Surface } from './surface';
import './sheet.css';

export interface MapSheet {
  dialog: HTMLDialogElement;
  render(state: ViewState, records: RecordPin[], selected: string | null): void;
}

function action(label: string, run: () => void, text = label) {
  const button = element('button', { type: 'button', 'aria-label': label }, text);
  button.addEventListener('click', run);
  return button;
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

function toolbar(map: Surface, back: HTMLButtonElement) {
  return element(
    'header',
    {},
    element('strong', {}, 'Fossil map'),
    action(
      'Zoom out',
      () => {
        map.zoom(0.5);
      },
      '−',
    ),
    action(
      'Zoom in',
      () => {
        map.zoom(2);
      },
      '+',
    ),
    action('Fit world', map.reset, 'Fit'),
    back,
  );
}
function recordsPanel(inspect: (pin: RecordPin) => void) {
  const filter = element('input', {
    type: 'search',
    placeholder: 'Search finds or sites',
    'aria-label': 'Search finds or sites',
  });
  const list = element('div', { class: 'atlas-records' });
  const count = element('strong', {});
  const all = action('All finds', reset);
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
    all.hidden = subset === null;
    count.textContent = String(results.length) + (subset === null ? ' records' : ' here');
    if (!results.length) {
      list.textContent = pins.length
        ? 'No matching finds.'
        : 'No finds at this age. Try another time.';
      return;
    }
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
  }
  filter.addEventListener('input', populate);
  return {
    panel: element('aside', {}, element('div', {}, count, all), filter, list),
    reset,
    cluster(group: RecordPin[]) {
      subset = group;
      filter.value = '';
      populate();
      list.querySelector('button')?.focus();
    },
    update(records: RecordPin[], selected: RecordPin | undefined, changed: boolean) {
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
  globe: Pick<Globe, 'flyTo'>,
  select: (id: string) => void,
): MapSheet {
  const dialog = element('dialog', { class: 'atlas-sheet', 'aria-label': 'Fossil map' });
  const caption = element('small', { class: 'atlas-caption' });
  const rows = recordsPanel(inspect);
  const clock = timeline(time, store);
  let pins: RecordPin[] = [];
  let chosen: RecordPin | undefined;

  let age = 0;
  let entering = true;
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
    rows.update(pins, chosen, false);
    clock.update(age, store.get().deepScale === 'all' ? 540 : EARTH_AGE_MA);
    pin.inspect();
  }
  const back = action(
    'Return to globe',
    () => {
      if (time.playing()) dialog.close();
      else
        map.leave(() => {
          dialog.close();
        });
    },
    'Globe',
  );
  dialog.addEventListener('close', () => {
    for (const marker of document.querySelectorAll<HTMLElement>('[data-atlas-id]')) {
      marker.classList.toggle('atlas-selected', marker.dataset['atlasId'] === chosen?.id);
    }
    if (chosen) globe.flyTo(chosen.point);
    entering = true;
    rows.reset();
    map.reset();
  });
  dialog.addEventListener('input', map.cancel);
  dialog.append(
    toolbar(map, back),
    element('section', {}, map.stage, caption),
    rows.panel,
    clock.bar,
  );
  return {
    dialog,
    render(state, records, selected) {
      if (state.ma === null) return;
      const changed = age !== state.ma;
      age = state.ma;
      pins = records;
      chosen = pins.find((pin) => pin.id === selected);
      map.show(age, pins, selected);
      if (entering) {
        entering = false;
        map.enter(state.camera.target.longitude, !time.playing());
      }
      clock.update(age, state.deepScale === 'all' ? 540 : EARTH_AGE_MA);
      rows.update(pins, chosen, changed);
    },
  };
}
