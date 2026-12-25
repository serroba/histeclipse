import { element } from '../../ui/dom';
import { report } from './oceanChanges';
import { openTo } from './planGroup';

// Extended Data Table 1. Net forcing over 70 years per square metre burned.
function row(region: string, value: string) {
  return element('tr', {}, element('th', { scope: 'row' }, region), element('td', {}, value));
}

function explore(label: string, target: HTMLDetailsElement) {
  const go = element('button', { type: 'button' }, label);
  const back = element(
    'button',
    { type: 'button', class: 'boreal-back' },
    'Back to boreal forests',
  );
  let wasOpen = false;
  go.addEventListener('click', () => {
    if (target.hasAttribute('hidden')) return;
    if (!back.isConnected) wasOpen = target.open;
    openTo(target);
    target.querySelector('summary')?.after(back);
    back.focus({ preventScroll: true });
    back.scrollIntoView({ block: 'center' });
  });
  back.addEventListener('click', () => {
    target.open = wasOpen;
    back.remove();
    const from = go.closest('details');
    if (from) openTo(from);
    go.focus({ preventScroll: true });
    go.scrollIntoView({ block: 'center' });
  });
  target.addEventListener('toggle', () => {
    if (!target.open) back.remove();
  });
  return go;
}

export function borealFire(fire: HTMLDetailsElement, ground: HTMLDetailsElement): HTMLElement {
  const include = element('button', { type: 'button', class: 'climate-pick' }, 'Include thaw');
  const exclude = element('button', { type: 'button', class: 'climate-pick' }, 'Exclude thaw');
  const body = element('tbody');
  const note = element('p');
  function show(thaw: boolean) {
    include.setAttribute('aria-pressed', String(thaw));
    exclude.setAttribute('aria-pressed', String(!thaw));
    body.replaceChildren(
      row('Alaska', thaw ? '+0.35 ± 4.66' : '−1.05 ± 4.60'),
      row('Western Canada', thaw ? '−2.88 ± 4.17' : '−3.25 ± 4.17'),
    );
    note.textContent = thaw
      ? 'Including emissions from thaw shifts the Alaska average towards warming. Longer snow exposure helps keep the western Canada average on the cooling side.'
      : 'Omitting emissions from thaw gives a cooling average in both regions. This leaves out part of the impact of fire.';
  }
  include.addEventListener('click', () => {
    show(true);
  });
  exclude.addEventListener('click', () => {
    show(false);
  });
  show(true);
  const weather = explore('Fire weather here', fire);
  weather.className = 'boreal-weather';
  return element(
    'section',
    { class: 'boreal-fire', 'aria-label': 'Wildfires and permafrost' },
    element('h3', {}, 'What changes after a fire?'),
    element(
      'p',
      {},
      'Fire can strip away insulating moss and soil. Permafrost can then thaw more deeply and release CO₂ and methane. Losing the canopy also exposes bright snow, which reflects sunlight and cools the climate.',
    ),
    element(
      'p',
      {},
      'One study estimated the net climate effect over 70 years for fires that burned in 2001–2019. Compare the same fires with and without emissions from thaw.',
    ),
    element(
      'div',
      { class: 'climate-row', role: 'group', 'aria-label': 'Emissions from fire-induced thaw' },
      include,
      exclude,
    ),
    element(
      'div',
      { 'aria-live': 'polite' },
      element('table', {}, element('caption', {}, 'Net heating per m² burned (W/m²)'), body),
      note,
    ),
    element(
      'p',
      { class: 'climate-fine' },
      'Positive values mean warming, negative values cooling. Each ± shows one standard deviation of prediction uncertainty. Every range spans both warming and cooling. These regional averages measure energy flow.',
    ),
    element(
      'p',
      {},
      'Adapted from ',
      report('https://doi.org/10.1038/s41561-026-01940-3', '2026 fire study'),
      ' · Extended Data Table 1 · ',
      report('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'),
    ),
    element(
      'p',
      {},
      'Warming can dry out fuels and help fires spread. If broadleaf trees replace conifers after a fire, they can slow the next one. In northwestern North America, deciduous stands lost less than half as much carbon per burned area as conifer stands on average. ',
      report('https://doi.org/10.1038/s41558-025-02539-z', '2026 field study'),
    ),
    element('div', { class: 'climate-row' }, weather, explore('Permafrost', ground)),
  );
}
