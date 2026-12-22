import { element } from '../../ui/dom';
import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { seaReading } from './readings';
import { seaLevelAt, type SeaLevels } from './seaLevel';
import './seaOutlook.css';

interface SeaView {
  point: GeoPoint;
  year: number;
  scenario: ScenarioId;
  fields: { sea: SeaLevels | null; seaFailed: boolean };
}

type Projection = ReturnType<typeof seaLevelAt>;
const REASONS = {
  scenario: 'Regional maps cover low, intermediate and very high emissions only.',
  year: 'Regional maps cover 2050 and 2100.',
  unavailable: 'Map unavailable',
  inland: 'No sea-level grid point within 125 km.',
  clipped: 'Beyond map range',
};

function height(range: Projection['global'], estimated = false): string {
  const { value, note } = seaReading(range, estimated);
  return value + ' (' + note + ')';
}

function snapshot(year: number, jump: (year: number) => void) {
  const value = element('strong');
  const distance = element('small');
  const root = element('button', { type: 'button' }, String(year), value, distance);
  root.addEventListener('click', () => {
    jump(year);
  });
  return {
    root,
    update({ regional, reason }: Projection, selected: number) {
      root.classList.toggle('is-latest', year === selected);
      value.textContent = regional ? height(regional) : REASONS[reason];
      distance.textContent = regional ? String(Math.round(regional.distanceKm)) + ' km away' : '';
    },
  };
}

export function seaOutlook(jump: (year: number) => void): {
  root: HTMLElement;
  update(view: SeaView): void;
} {
  const value = element('strong');
  const status = element('p', { class: 'climate-fine' });
  const first = snapshot(2050, jump);
  const last = snapshot(2100, jump);
  const maps = element(
    'div',
    { class: 'sea-snapshots', role: 'group', 'aria-label': 'Nearby sea level' },
    first.root,
    last.root,
  );
  const root = element(
    'div',
    { class: 'sea-outlook plan-metric' },
    element('p', {}, element('span', {}, 'Global sea level'), value),
    status,
    maps,
    element(
      'details',
      {},
      element('summary', {}, 'Sea level · relative to 1995–2014'),
      element(
        'p',
        { class: 'climate-fine' },
        'Median change in cm with the likely range in brackets. The global line joins decade estimates. Nearby snapshots use the nearest covered 1° ocean point within 125 km, with about 2 cm rounding uncertainty. The ETOPO1 elevation check can miss shallow water and narrow straits. Distance to an ocean sample cannot establish flood exposure. ',
        element(
          'a',
          {
            href: 'https://doi.org/10.5281/zenodo.5914709',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'IPCC AR6 sea level',
        ),
      ),
    ),
  );
  return {
    root,
    update({ fields, scenario, year, point }) {
      const data = fields.sea;
      if (!data) {
        value.textContent = fields.seaFailed ? 'Unavailable' : 'Loading…';
        maps.hidden = true;
        status.textContent = '';
        return;
      }
      const { global, estimated } = seaLevelAt(data, scenario, year, point);
      value.textContent = height(global, estimated);
      const mid = seaLevelAt(data, scenario, 2050, point);
      const end = seaLevelAt(data, scenario, 2100, point);
      maps.hidden = mid.reason !== null && mid.reason === end.reason;
      status.textContent =
        maps.hidden && mid.reason ? REASONS[mid.reason] : 'Nearby sea level · jump to a snapshot';
      first.update(mid, year);
      last.update(end, year);
    },
  };
}
