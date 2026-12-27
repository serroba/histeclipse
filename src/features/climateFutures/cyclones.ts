import { element } from '../../ui/dom';
import type { PlaceView } from './readings';
import { pathName } from './pathName';

/** AR6 WGI 12.4.1–7. Keep coastal findings narrower than the Atlas polygons. */
const coasts: Readonly<Record<string, string>> = {
  CAR: 'Fewer cyclones overall, but stronger winds and more rain per storm (medium confidence).',
  NCA: 'Mexico and the US Gulf and Atlantic coasts face stronger storms with more rain (medium confidence).',
  ENA: 'Stronger storms with more rain on the US Gulf and Atlantic coasts (medium confidence).',
  CNA: 'Stronger, wetter storms along the US Gulf Coast (medium confidence).',
  SCA: 'Fewer cyclones on both Central American coasts, but more intense ones (medium confidence).',
  NSA: 'Fewer but stronger cyclones (medium confidence).',
  EAS: 'Fewer but stronger typhoons (medium confidence).',
  SEA: 'Fewer but stronger typhoons (medium confidence).',
  NAU: 'Fewer landfalls on the northern and northeastern coasts (high confidence). Stronger winds are less certain (low confidence).',
};

function regional(id: string) {
  if (['MDG', 'ESAF', 'SEAF'].includes(id))
    return 'Fewer landfalls but stronger cyclones on southeast African coasts and Madagascar (medium confidence).';
  if (['SAS', 'ARP'].includes(id)) return 'Low confidence in the regional direction of change.';
  return coasts[id] ?? 'Regional cyclone projection unavailable here.';
}

// Nearby basin evidence is context only. Atlas polygons are not cyclone track boundaries.
const atlantic =
  'North Atlantic · Low confidence in whether total cyclone numbers will rise or fall.';
const pacific =
  'Western North Pacific · Fewer cyclones but higher peak winds (medium confidence). Peak intensity may shift poleward.';
const late = 'Late-century studies suggest fewer cyclones, with uncertainty in basin counts.';
function basin(id: string) {
  if (['NAO', 'EAO', 'CAR', 'CNA', 'ENA', 'NCA', 'SCA', 'NSA'].includes(id)) return atlantic;
  if (['EAS', 'SEA'].includes(id)) return pacific;
  if (['NPO', 'EPO'].includes(id))
    return 'North Pacific · Late-century studies suggest fewer storms in the west and east but more in the subtropical central Pacific.';
  if (['ARS', 'EIO', 'ARP'].includes(id))
    return 'Indian Ocean · Heavier cyclone rain rates are expected across basins (medium confidence). Local changes in storm counts remain uncertain.';
  if (['SAS', 'BOB'].includes(id)) return 'Bay of Bengal · ' + late;
  if (id === 'SPO')
    return 'Pacific islands · Stronger cyclones and heavier rain, generally fewer storms (medium confidence).';
  if (['NAU', 'MDG', 'ESAF', 'SEAF', 'SIO'].includes(id)) return 'Southern Hemisphere · ' + late;
  return null;
}

export function cycloneContext(id: string): HTMLElement {
  const wider = basin(id);
  const root = element(
    'div',
    { class: 'cyclone-context' },
    element('strong', {}, 'Tropical cyclones'),
    element('p', {}, regional(id)),
  );
  if (wider !== null) root.append(element('p', { class: 'climate-fine' }, wider));
  root.append(
    element(
      'p',
      { class: 'climate-fine' },
      'Local landfall odds and rainfall totals are unavailable.',
    ),
  );
  return root;
}

type Path = Pick<PlaceView, 'scenario' | 'level'>;
function benchmark({ scenario, level }: Path) {
  const name = pathName(scenario);
  if (level === null) return element('p', {}, ...name, ' · No warming milestone reached yet.');
  if (level === 3) return element('p', {}, ...name, ' · No 3°C estimate in this table.');
  // Table 11.2 gives relative changes, not percentage points or storm counts.
  const values = { 1.5: [11, 10], 2: [14, 13], 4: [28, 20] } as const;
  const [rain, share] = values[level];
  return element(
    'p',
    {},
    element('strong', {}, ...name, ' · ' + String(level) + '°C'),
    element('br'),
    'Rain rate +' + String(rain) + '% · Category 4–5 share +' + String(share) + '%',
  );
}

export function globalCyclones(): {
  root: HTMLDetailsElement;
  update: (first: Path, other: Path | null) => void;
} {
  const rows = element('div');
  const root = element(
    'details',
    { class: 'global-cyclones' },
    element('summary', {}, 'Global cyclones at warming milestones'),
    element(
      'p',
      { class: 'climate-fine' },
      'Global median changes from 1850–1900 at the highest milestone crossed so far. These figures describe storms worldwide.',
    ),
    rows,
    element(
      'p',
      { class: 'climate-fine' },
      'Peak winds and rain rates are projected to rise globally. A larger share of storms reaches Category 4 or 5 even as total storm numbers may fall or stay similar. A 10% relative increase would take a 20% share to 22%.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'The IPCC has medium confidence that rain rates increase in every basin. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-11/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'AR6 · Table 11.2 and §11.7.1',
      ),
    ),
  );
  return {
    root,
    update(first, other) {
      rows.replaceChildren(benchmark(first));
      if (other) rows.append(benchmark(other));
    },
  };
}
