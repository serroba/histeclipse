/** The values beside the year slider follow the same discrete maps as the globe. */
import type { AmocProjections } from '../../data/amocProjections';
import { atlanticOutlook } from './atlanticOutlook';
import type { HottestDays } from './hottestDays';
import { heatOutlook } from './heatOutlook';
import type { GeoPoint } from '../../core/geo';
import { formatWarming, sampleWarming, type WarmingMap } from '../../data/warmingLevels';
import type { ScenarioId, WarmingLevel, WarmingVariable } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import type { SeaLevels } from './seaLevel';
import { seaOutlook } from './seaOutlook';
import './placePlan.css';

export interface LocalFields {
  readonly amoc: AmocProjections | null;
  readonly amocFailed: boolean;
  readonly heat: HottestDays | null;
  readonly heatFailed: boolean;
  readonly sea: SeaLevels | null;
  readonly seaFailed: boolean;
  readonly temperature: readonly WarmingMap[] | null;
  readonly precipitation: readonly WarmingMap[] | null;
}

/** Use the same coordinates everywhere, with finer precision for the actual pin. */
export function coordinates(lat: number, lon: number): string {
  const latitude = lat === 0 ? '0°' : `${String(Math.abs(lat))}°${lat < 0 ? 'S' : 'N'}`;
  const longitude = lon === 0 ? '0°' : `${String(Math.abs(lon))}°${lon < 0 ? 'W' : 'E'}`;
  return `${latitude} ${longitude}`;
}

const SIGNAL = {
  robust: 'Models agree',
  conflicting: 'Models disagree',
  notRobust: 'Weak signal',
};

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
      const map = view.fields[variable]?.find((item) => item.level === view.level);
      if (!map) {
        reading.textContent = '—';
        agreement.textContent =
          view.level === null ? 'Before first level' : view.failed ? 'Unavailable' : 'Loading…';
        return;
      }
      const sample = sampleWarming(map, view.point.latitude, view.point.longitude);
      reading.textContent = formatWarming(variable, sample.value);
      agreement.textContent = SIGNAL[sample.agreement];
    },
  };
}

export interface PlaceView {
  readonly year: number;
  readonly scenario: ScenarioId;
  readonly level: WarmingLevel | null;
  readonly variable: WarmingVariable;
  readonly fields: LocalFields;
  readonly point: GeoPoint;
  readonly picked: boolean;
  readonly failed: boolean;
}

export function placePlan(
  select: (variable: WarmingVariable) => void,
  clear: () => void,
  jump: (year: number) => void,
): {
  root: HTMLElement;
  update(view: PlaceView): void;
} {
  const amoc = atlanticOutlook();
  const heat = heatOutlook();
  const sea = seaOutlook(jump);
  const position = element('strong');
  const hint = element('span', {}, 'Tap globe to pin');
  const unpin = element('button', { type: 'button' }, 'Unpin');
  unpin.addEventListener('click', clear);
  const temp = field('temperature', select);
  const rain = field('precipitation', select);
  const note = element('p', { class: 'climate-fine' });
  const root = element(
    'section',
    { class: 'place-plan', 'aria-label': 'Location outlook' },
    element('div', { class: 'plan-place' }, position, hint, unpin),
    note,
    element('div', { class: 'climate-row plan-fields' }, temp.root, rain.root),
    heat.root,
    sea.root,
    amoc.root,
  );
  return {
    root,
    update(view) {
      const { latitude, longitude } = view.point;
      const where = coordinates(Number(latitude.toFixed(1)), Number(longitude.toFixed(1)));
      position.textContent = (view.picked ? 'Pinned · ' : 'Centre · ') + where;
      hint.hidden = view.picked;
      unpin.hidden = !view.picked;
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
