import { element } from '../../ui/dom';
import { LAST_YEAR } from '../../time/present';
import { RECORD_FROM } from '.';
import type { KeyView, KeyWords } from './aheadKey';
import { agreementKey, scale } from './panel';
import './curveMapKey.css';

function compactTitle(view: KeyView): string {
  if (view.curve === 'natural') return 'Natural Earth';
  if (view.year < RECORD_FROM) return 'Maps from 1851';
  if (view.year > LAST_YEAR) return 'Maps end in 2100';
  if (view.measured) return String(view.measured.from) + '–' + String(view.measured.to);
  const level = view.ahead?.passed?.level;
  if (level !== undefined) return '+' + String(level) + ' °C level';
  return view.failed === true ? 'Map unavailable' : 'Loading map…';
}

function withoutMap(enabled: boolean, outside: boolean): string {
  if (!enabled) return 'Turn on the switch to see regional warming on Earth.';
  if (outside)
    return 'Temperature maps cover 1851–2100. The globe shows natural Earth outside those years.';
  return 'The globe shows natural Earth until a temperature map is available.';
}

function mapSwitch() {
  return element(
    'button',
    {
      type: 'button',
      class: 'curve-map-switch',
      role: 'switch',
      'aria-label': 'Show warming on Earth',
    },
    element('span'),
  );
}

/** A toggle and the map's own scale, independent of the stack of charts. */
export function curveMapKey(
  container: HTMLElement,
  toggle: () => void,
  showSources: (why: 'temperature' | 'futures') => void,
  measuredScale: HTMLElement,
) {
  const title = element('span');
  const low = element('span');
  const ramp = element(
    'span',
    { class: 'curve-map-range' },
    low,
    element('span', { class: 'climate-ramp' }),
    '+10°',
  );
  const legend = element('button', { type: 'button', class: 'curve-map-legend' }, title, ramp);
  const switcher = mapSwitch();
  switcher.addEventListener('click', toggle);
  const root = element('div', { class: 'curve-map-key', hidden: '' }, legend, switcher);
  const heading = element('strong');
  const explanation = element('p');
  const sources = element('button', { type: 'button', class: 'climate-sources' });
  const projectedScale = element('div', {}, scale('temperature'), agreementKey());
  const detail = element(
    'section',
    { class: 'curve-map-detail', popover: 'auto', 'aria-label': 'Warming map legend' },
    heading,
    measuredScale,
    projectedScale,
    explanation,
    sources,
  );
  legend.popoverTargetElement = detail;
  let measured = false;
  sources.addEventListener('click', () => {
    detail.hidePopover();
    showSources(measured ? 'temperature' : 'futures');
  });
  container.append(root, detail);

  return (view: KeyView | null, words: KeyWords | null): void => {
    root.hidden = !view;
    if (!view || !words) {
      if (detail.isConnected && detail.matches(':popover-open')) detail.hidePopover();
      return;
    }
    const enabled = view.curve === 'temperature';
    const outside = view.year < RECORD_FROM || view.year > LAST_YEAR;
    measured = view.measured !== null;
    const projected = !measured && !!view.ahead?.passed;
    const mapped = measured || projected;
    title.textContent = compactTitle(view);
    low.textContent = measured ? '−4°' : '0°';
    ramp.classList.toggle('is-measured', measured);
    ramp.classList.toggle('is-temperature', projected);
    ramp.hidden = !mapped;
    switcher.setAttribute('aria-checked', String(enabled));
    switcher.title = enabled ? 'Show natural Earth' : 'Show warming on Earth';
    heading.textContent = mapped ? words.title : title.textContent;
    legend.setAttribute('aria-label', 'Warming map details, ' + heading.textContent);
    measuredScale.hidden = !measured;
    projectedScale.hidden = !projected;
    sources.hidden = !mapped;
    sources.textContent = measured ? 'Berkeley Earth and sources' : 'IPCC sources';
    explanation.textContent = mapped
      ? [words.said, words.timing].join(' ')
      : withoutMap(enabled, outside);
  };
}
