import { element } from '../../ui/dom';
import { insideWrapped } from '../../util/polygons';
import { once, type Area } from './regional';
import type { PlaceView } from './readings';

// IPCC AR6 WGI §12.4. Keep legacy RCP studies separate from the selected SSP.
function floodStudy(id: string, year: number) {
  if (id === 'WCE' || id === 'NEU') {
    const western = id === 'WCE';
    const change: [string, string] = western ? ['+10%', '+18%'] : ['−5%', '−11%'];
    const period = year >= 2041 && year <= 2060 ? 0 : year >= 2081 && year <= 2100 ? 1 : null;
    const result =
      period === null
        ? 'No estimate for this year.'
        : 'About ' +
          change[period] +
          ' in ' +
          (period === 0 ? '2041–2060' : '2081–2100') +
          ' compared with 1995–2014.';
    return element(
      'div',
      {},
      element('strong', {}, '100-year peak flow · RCP8.5'),
      element('p', {}, result),
      element(
        'p',
        { class: 'climate-fine' },
        'EURO-CORDEX · Regional peak discharge per unit catchment area. ' +
          (western ? 'High confidence in an increase.' : 'Medium confidence in a decrease.') +
          ' Confidence is low under RCP2.6.',
      ),
      element(
        'p',
        { class: 'climate-fine' },
        'A 100-year flow has a 1% chance of being exceeded in any year under that period’s conditions. The percentage change describes how much water flows at that threshold.',
      ),
    );
  }
  if (id === 'WSB' || id === 'ESB')
    return element(
      'p',
      {},
      'Mid-century under RCP8.5, annual peak discharge could nearly double in major Siberian rivers. The largest area flooded each year could grow by 2–5% across much of Siberia compared with 1990–1999 (medium confidence).',
    );
  const studies: Readonly<Record<string, string>> = {
    SAS: 'Stronger monsoon floods are projected in South Asia (medium confidence).',
    EAS: 'River floods are projected to increase in China (medium confidence). The size of the change depends on warming.',
    NZ: 'New Zealand faces increasing river flooding (medium confidence).',
    WAF: 'By 2050 under RCP8.5, larger 20-year floods are projected in the Niger basin (medium confidence).',
    CAR: 'Limited evidence leaves low confidence in the direction of change for river flooding on small islands.',
    SAM: 'River flooding is projected to increase (medium confidence). Studies disagree about changes in rare floods across South America.',
    SES: 'River flooding is projected to increase (medium confidence). Studies disagree about changes in rare floods across South America.',
  };
  return element('p', {}, studies[id] ?? 'Regional river flood study unavailable here.');
}

function periods(jump: (year: number) => void) {
  const actions = element(
    'div',
    { class: 'climate-row' },
    ...[2050, 2090].map((year) => {
      const button = element(
        'button',
        { type: 'button' },
        year === 2050 ? '2041–2060' : '2081–2100',
      );
      button.addEventListener('click', () => {
        jump(year);
      });
      return button;
    }),
  );

  return {
    root: actions,
    select(year: number) {
      for (const [i, b] of Array.from(actions.children).entries()) {
        const start = i === 0 ? 2041 : 2081;
        b.setAttribute('aria-pressed', String(year >= start && year < start + 20));
      }
    },
  };
}
export function riverEvidence(jump: (year: number) => void): {
  root: HTMLDetailsElement;
  update: (view: Pick<PlaceView, 'year' | 'point' | 'regions'>) => void;
} {
  const region = element('strong');
  const body = element('div');
  const actions = periods(jump);
  const root = element(
    'details',
    { class: 'river-evidence plan-metric' },
    element('summary', {}, 'River floods · regional studies'),
    region,
    element(
      'p',
      { class: 'climate-fine' },
      'These studies use their own scenarios. Estimates specific to your selected SSP and local inundation maps are unavailable here.',
    ),
    body,
    actions.root,
    element(
      'p',
      { class: 'climate-fine' },
      'Rainfall, snowmelt, soil wetness and upstream storage affect flood peaks. Flooded area also depends on terrain and defences. ',
      element(
        'a',
        {
          href: 'https://www.ipcc.ch/report/ar6/wg1/chapter/chapter-12/',
          target: '_blank',
          rel: 'noopener noreferrer',
        },
        'IPCC AR6 · §12.4',
      ),
    ),
  );
  let view: Pick<PlaceView, 'year' | 'point' | 'regions'> | undefined;
  const index = once<Area>(render);
  function render() {
    if (!root.open || !view?.regions) return;
    const areas = index(view.regions);
    const { latitude, longitude } = view.point;
    const match = areas?.find((a) => insideWrapped(a.rings, longitude, latitude));
    region.textContent = match?.name ?? '';
    actions.root.hidden = match?.id !== 'NEU' && match?.id !== 'WCE';
    if (!match) {
      body.textContent =
        areas === undefined
          ? 'Finding region…'
          : areas === null
            ? 'Regional data unavailable.'
            : 'No region covers this point.';
      return;
    }
    body.replaceChildren(floodStudy(match.id, view.year));
    actions.select(view.year);
  }
  root.addEventListener('toggle', render);
  return {
    root,
    update(next) {
      view = next;
      root.hidden = !next.regions;
      render();
    },
  };
}
