import { comparisonTable } from './compare';
/** The values beside the year slider follow the same discrete maps as the globe. */
import { element } from '../../ui/dom';
import type { WarmingVariable } from '../../data/warmingTypes';
import { mapReading, type PlaceView } from './readings';
import { atlanticOutlook } from './atlanticOutlook';
import { heatOutlook } from './heatOutlook';
import { seaHorizon } from './seaHorizon';
import { seaOutlook } from './seaOutlook';
import './placePlan.css';

/** Use the same coordinates everywhere, with finer precision for the actual pin. */
export function coordinates(lat: number, lon: number): string {
  const latitude = lat === 0 ? '0°' : `${String(Math.abs(lat))}°${lat < 0 ? 'S' : 'N'}`;
  const longitude = lon === 0 ? '0°' : `${String(Math.abs(lon))}°${lon < 0 ? 'W' : 'E'}`;
  return `${latitude} ${longitude}`;
}

function field(variable: WarmingVariable, select: (variable: WarmingVariable) => void) {
  const reading = element('strong');
  const agreement = element('small');
  const label = variable === 'temperature' ? 'Warming' : 'Rainfall';
  const root = element(
    'button',
    { type: 'button' },
    element('span', {}, label),
    reading,
    agreement,
  );
  root.addEventListener('click', () => {
    select(variable);
  });
  return {
    root,
    update(view: PlaceView) {
      root.setAttribute('aria-pressed', String(view.variable === variable));
      const sample = mapReading(view, variable);
      reading.textContent = sample.value;
      agreement.textContent = sample.note;
    },
  };
}

export function placePlan(
  select: (variable: WarmingVariable) => void,
  clear: () => void,
  jump: (year: number) => void,
  swap: () => void,
): {
  root: HTMLElement;
  update(view: PlaceView, other: PlaceView | null): void;
} {
  const amoc = atlanticOutlook();
  const heat = heatOutlook();
  const sea = seaOutlook(jump);
  const horizon = seaHorizon();
  const position = element('strong');
  const hint = element('span', {}, 'Tap globe to pin');
  const unpin = element('button', { type: 'button' }, 'Unpin');
  unpin.addEventListener('click', clear);
  const temp = field('temperature', select);
  const rain = field('precipitation', select);
  const note = element('p', { class: 'climate-fine' });
  const compare = comparisonTable(select, jump, swap);
  const single = element(
    'div',
    {},
    note,
    element('div', { class: 'climate-row plan-fields' }, temp.root, rain.root),
    heat.root,
    sea.root,
    amoc.root,
  );
  const root = element(
    'section',
    { class: 'place-plan', 'aria-label': 'Location outlook' },
    element('div', { class: 'plan-place' }, position, hint, unpin),
    single,
    compare.root,
    horizon.root,
  );
  return {
    root,
    update(view, other) {
      const { latitude, longitude } = view.point;
      const where = coordinates(Number(latitude.toFixed(1)), Number(longitude.toFixed(1)));
      position.textContent = (view.picked ? 'Pinned · ' : 'Centre · ') + where;
      hint.hidden = view.picked;
      unpin.hidden = !view.picked;
      horizon.update(view, other);
      single.hidden = other !== null;
      compare.root.hidden = !other;
      if (other) {
        compare.update(view, other);
        return;
      }
      note.textContent =
        view.level === null
          ? 'Local maps start at 1.5°C global warming.'
          : `${String(view.level)}°C global milestone · 1° grid vs 1850–1900`;
      temp.update(view);
      rain.update(view);
      amoc.update(view);
      heat.update(view);
      sea.update(view);
    },
  };
}
