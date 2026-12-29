import { WARMING_LEVELS } from '../../data/warmingTypes';
import { COAST_YEARS } from '../../state/slices/climate';
import { element } from '../../ui/dom';
import type { Change, ClimateShown } from './shown';

/** Keep the same buttons focused while changing the shore under them. */
function row<T extends number | string>(
  name: string,
  options: readonly T[],
  choose: (item: T) => void,
  label: (item: T) => string = String,
) {
  const buttons = options.map((item) => {
    const button = element('button', { type: 'button', class: 'climate-pick' }, label(item));
    button.addEventListener('click', () => {
      choose(item);
    });
    return { item, button };
  });
  return {
    root: element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': name },
      ...buttons.map(({ button }) => button),
    ),
    select(value: T) {
      for (const { item, button } of buttons)
        button.setAttribute('aria-pressed', String(item === value));
    },
  };
}

/** Mount the slider only when a height is driving the map. */
function heights(change: Change) {
  let current: number | undefined;
  const slider = element('input', {
    type: 'range',
    min: '0',
    max: '500',
    step: '1',
    'aria-label': 'Global sea-level rise',
  });
  const amount = element('strong');
  const hint = element('span');
  const quick = row<number>('Quick rises in centimetres', [0, 20, 50, 100, 200, 500], pickHeight);
  const track = element('div', { class: 'coast-track' });
  const root = element(
    'div',
    { class: 'coast-controls', hidden: '' },
    element('p', {}, amount, ' · ', hint),
    track,
    quick.root,
  );

  // Tracing and uploading a whole globe for each pointer move interrupts the drag. Show the
  // height immediately and move the shore on release, or on each keyboard change.
  function pickHeight(cm: number) {
    if (current !== undefined && cm !== current) change({ coast: { kind: 'height', cm } });
    else restore();
  }
  function restore() {
    if (current === undefined) return;
    slider.value = String(current);
    display(current);
  }
  function display(cm: number) {
    amount.textContent = `${String(cm)} cm`;
    hint.textContent = cm === current ? 'Hypothetical global rise' : 'Release to update the map';
    slider.setAttribute('aria-valuetext', amount.textContent);
    quick.select(cm);
  }
  slider.addEventListener('input', () => {
    display(Number(slider.value));
  });
  slider.addEventListener('change', () => {
    pickHeight(Number(slider.value));
  });
  slider.addEventListener('pointercancel', restore);

  return {
    root,
    update(cm?: number) {
      if (cm === current) return;
      if (cm === undefined) slider.remove();
      else if (current === undefined) track.append(slider);
      current = cm;
      root.hidden = cm === undefined;
      restore();
    },
  };
}

/** A hypothetical rise and the warming assessment both leave the bar's year and path intact. */
export function coastChoices(change: Change): {
  modes: HTMLElement;
  dates: HTMLElement;
  height: HTMLElement;
  warming: HTMLElement;
  update(selection: ClimateShown | null): void;
} {
  let current: ClimateShown | null = null;
  const modes = row(
    'Coastline view',
    ['Projection', 'Try a rise', 'By warming'] as const,
    (mode) => {
      if (!current) return;
      if (mode === 'Projection') change({ coast: null });
      else if (mode === 'Try a rise') {
        if (current.coast?.kind !== 'height') change({ coast: { kind: 'height', cm: 50 } });
      } else if (current.coast?.kind !== 'warming') {
        const year = current.year === 2050 ? 2050 : 2100;
        change({ coast: { kind: 'warming', degrees: current.level, year } });
      }
    },
  );
  const dates = row('Years with a regional map', COAST_YEARS, (year) => {
    change({ year });
  });
  const degrees = row(
    'Warming in 2081–2100',
    WARMING_LEVELS,
    (degrees) => {
      if (current?.coast?.kind === 'warming') change({ coast: { ...current.coast, degrees } });
    },
    (value) => `${String(value)}°C`,
  );
  const years = row('Sea level in', [2050, 2100] as const, (year) => {
    if (current?.coast?.kind === 'warming') change({ coast: { ...current.coast, year } });
  });
  const warming = element(
    'div',
    { class: 'coast-controls' },
    element('p', {}, 'Global warming in 2081–2100 vs 1850–1900'),
    degrees.root,
    years.root,
  );

  const height = heights(change);
  return {
    modes: modes.root,
    dates: dates.root,
    height: height.root,
    warming,
    update(selection) {
      const coast = selection?.coast;
      height.update(coast?.kind === 'height' ? coast.cm : undefined);
      current = selection;
      if (!selection) return;
      warming.hidden = coast?.kind !== 'warming';
      dates.root.hidden = !!coast;
      if (coast?.kind === 'height') {
        modes.select('Try a rise');
      } else if (coast?.kind === 'warming') {
        modes.select('By warming');
        degrees.select(coast.degrees);
        years.select(coast.year);
      } else {
        modes.select('Projection');
        dates.select(selection.year);
      }
    },
  };
}
