import { stormFlood } from './stormFlood';
import { cycloneContext, globalCyclones } from './cyclones';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { pathNames } from './otherPaths';
import type { PlaceView } from './readings';
import { once, type Area } from './regional';
import { regionalWinds } from './winds';
import './stormPlan.css';

type Path = Pick<PlaceView, 'level' | 'scenario'>;
type View = Path &
  Pick<PlaceView, 'regions' | 'point' | 'year'> & {
    fields: Pick<PlaceView['fields'], 'sea' | 'seaFailed'>;
  };
function timing(view: View, second: ScenarioId | null, jump: (year: number) => void) {
  const box = element('div', { class: 'climate-fine' });
  const selected = second ? [view.scenario, second] : [view.scenario];
  const missing = selected.filter((id) => id === 'SSP1-1.9' || id === 'SSP1-2.6');
  if (view.year < 2041 || view.year > 2060) {
    const jumpTo = element('button', { type: 'button' }, 'Show 2050');
    jumpTo.addEventListener('click', () => {
      jump(2050);
    });
    box.append(String(view.year) + ' is outside this assessment. ', jumpTo);
  }
  if (missing.length) box.append(element('p', {}, `No assessment on ${pathNames(missing)}.`));
  return box;
}

function winds(area: Area) {
  const result = regionalWinds(area.id);
  if (!result)
    return element(
      'p',
      { class: 'climate-fine' },
      'Regional wind assessment unavailable over this ocean region.',
    );
  return element(
    'dl',
    {},
    element('dt', {}, 'Average wind'),
    element('dd', {}, result.typical),
    element('dt', {}, 'Severe windstorms'),
    element('dd', {}, result.severe),
  );
}

export function stormPlan(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: View, second: Path | null) => void;
} {
  const content = element('div');
  const world = globalCyclones();
  const flood = stormFlood(jump);
  const root = element(
    'details',
    { class: 'storm-plan plan-metric' },
    element('summary', {}, 'Winds, storms and tropical cyclones'),
    content,
    world.root,
    flood.root,
    element(
      'p',
      { class: 'climate-fine' },
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · Chapter 12',
      ),
      ' · Tables 12.3–12.11. Low confidence means the direction is uncertain. Local gust speeds and storm dates are unavailable.',
    ),
  );
  const index = once<Area>(render);
  let view: View | undefined;
  let second: Path | null = null;
  function render() {
    if (!root.open || !view?.regions) return;
    world.update(view, second);
    flood.update(view, second?.scenario ?? null);
    const areas = index(view.regions);
    if (!areas) {
      content.textContent = areas === null ? 'Regional data unavailable.' : 'Finding region…';
      return;
    }
    const { latitude, longitude } = view.point;
    const area = areas.find((a) => insideWrapped(a.rings, longitude, latitude));
    if (!area) {
      content.textContent = 'No IPCC region here.';
      return;
    }
    content.replaceChildren(
      element('strong', {}, area.name + ' · 2041–2060'),
      element(
        'p',
        { class: 'climate-fine' },
        'Compared with 1995–2014. One regional assessment for SSP2-4.5 and higher emissions.',
      ),
      timing(view, second?.scenario ?? null, jump),
      winds(area),
      cycloneContext(area.id),
    );
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next, other) {
      view = next;
      second = other;
      root.hidden = !next.regions;
      render();
    },
  };
}
