import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import type { PlaceView } from './readings';
import { once, type Area } from './regional';
import { report } from './oceanChanges';

type StudyView = Pick<PlaceView, 'year' | 'regions'> & Partial<Pick<PlaceView, 'point'>>;

// The Atlas selects related studies only. Its polygons are not glacier boundaries.
const mountains: Readonly<Record<string, string>> = {
  WCE: 'European Alps',
  MED: 'Pyrenees',
  WCA: 'Caucasus',
  WSB: 'North Asia',
  ESB: 'North Asia',
  RFE: 'North Asia',
  NEU: 'Scandinavia',
  NWS: 'tropical Andes',
  SEA: 'Indonesia',
  NCA: 'Mexico',
  NEAF: 'eastern Africa',
  SEAF: 'eastern Africa',
  WNA: 'western Canada and the US',
  NZ: 'New Zealand',
};
const polar = new Set(['GIC', 'NEN', 'RAR', 'EAN', 'WAN']);

function glaciers(area: Area | undefined, year: number) {
  const name = area?.name ?? 'Outside the Atlas regions';
  const mountain = area ? mountains[area.id] : undefined;
  const group = area !== undefined && polar.has(area.id);
  if (!group && mountain === undefined) return name + ' · No related glacier study here.';
  if (year !== 2100) return name + ' · See 2100 for glacier mass loss relative to 2015.';
  if (group)
    return (
      name +
      ' · Polar glaciers together lose 16% (likely 9–23%) under RCP2.6 and 33% (22–44%) under RCP8.5 by 2100 vs 2015. This group covers Arctic Canada, the Russian Arctic, Iceland, Scandinavia, Svalbard and glaciers around both ice sheets. It excludes the ice sheets themselves.'
    );
  return (
    name +
    ' · Related glaciers in ' +
    String(mountain) +
    ' are projected to lose over 80% of their 2015 mass on average by 2100 under RCP8.5 (medium confidence). No RCP2.6 estimate shown for this group.'
  );
}

function snow(year: number) {
  if (year >= 2031 && year <= 2050)
    return '2031–2050 · Arctic spring and autumn snow cover is projected to shrink 5–10% vs 1986–2005 (high confidence).';
  if (year === 2100)
    return 'By century’s end, Arctic snow cover lasts 5–10% less time under RCP2.6 and RCP4.5, and 15–25% less under RCP8.5, compared with 1986–2005 (high confidence).';
  return 'Choose a study period for Arctic snow.';
}

function sensitivity() {
  return element(
    'details',
    {},
    element('summary', {}, 'What changes with each degree?'),
    element(
      'p',
      {},
      'Northern Hemisphere spring snow extent falls by about 8% per degree of global warming up to 4°C above pre-industrial levels (medium confidence).',
    ),
    element(
      'p',
      {},
      'One model study puts long-term permafrost area loss at about 4 million km² per additional degree once warming stabilises, for increases below about 3°C from present conditions. This is an equilibrium estimate with no specific arrival year.',
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Thaw can release carbon. Area lost cannot tell us the amount of carbon released. See “Permafrost and global warming” on the timeline for the carbon feedback.',
    ),
  );
}

export function frozenLand(jump: (year: number) => void): {
  root: HTMLElement;
  update: (view: StudyView) => void;
} {
  let view: StudyView | undefined;
  const index = once<Area>(render);
  const region = element('p');
  const season = element('p');
  const thaw = element('p');
  const dates = element(
    'div',
    { class: 'climate-row' },
    ...[2050, 2100].map((year) => {
      const b = element(
        'button',
        { type: 'button' },
        year === 2050 ? 'Snow · 2031–2050' : 'Ice and snow · 2100',
      );
      b.addEventListener('click', () => {
        jump(year);
      });
      return b;
    }),
  );
  const root = element(
    'section',
    { class: 'frozen-land', 'aria-label': 'Snow, glaciers and permafrost' },
    element('strong', {}, 'Snow, glaciers and permafrost'),
    element(
      'p',
      { class: 'climate-fine' },
      'These studies use older RCP pathways. Estimates for the selected SSPs and individual sites are unavailable. The Atlas region points to related studies only.',
    ),
    dates,
    season,
    region,
    thaw,
    sensitivity(),
    element(
      'p',
      { class: 'climate-fine' },
      'IPCC · ',
      report('https://www.ipcc.ch/srocc/chapter/chapter-3-2/', 'Polar regions'),
      ' · ',
      report('https://www.ipcc.ch/srocc/chapter/chapter-2/', 'Mountains'),
      ' · ',
      report('https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-9/', 'AR6 §9.5'),
    ),
  );
  function render() {
    if (!view) return;
    season.textContent = snow(view.year);
    thaw.hidden = view.year !== 2100;
    thaw.textContent = thaw.hidden
      ? ''
      : 'By 2100, near-surface permafrost area (upper 3–4 m) shrinks by 24 ± 16% under RCP2.6 and 69 ± 20% under RCP8.5 (likely ranges). Models differ widely on present-day area, the baseline. Carbon emissions from thaw remain a separate uncertainty.';
    const { point, regions, year } = view;
    const areas = regions ? index(regions) : null;
    if (!point || !areas) {
      region.textContent =
        areas === undefined ? 'Finding Atlas region…' : 'Glacier region unavailable.';
      return;
    }
    const match = areas.find((a) => insideWrapped(a.rings, point.longitude, point.latitude));
    region.textContent = glaciers(match, year);
  }
  return {
    root,
    update(next) {
      view = next;
      render();
    },
  };
}
