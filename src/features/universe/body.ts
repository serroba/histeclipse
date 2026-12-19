import { citedParagraph } from '../../ui/citedText';
import { loadLandmarks } from '../../data/scientificSources';
import { element } from '../../ui/dom';
import type { Fetch } from '../../util/fetchJson';

type Landmark = Awaited<ReturnType<typeof loadLandmarks>>['records'][number];

function distance(label: string, gly: number, limit: number): HTMLElement {
  return element(
    'div',
    { class: 'galaxy-distance' },
    element('div', {}, label, element('strong', {}, gly.toFixed(1))),
    element('meter', { min: '0', max: String(limit), value: String(gly), 'aria-hidden': 'true' }),
  );
}

function describe(item: Landmark, limit: number): HTMLElement {
  const age =
    item.ageGyr < 1
      ? String(Math.round(item.ageGyr * 1000)) + ' million'
      : item.ageGyr.toFixed(2) + ' billion';
  return element(
    'article',
    {},
    element(
      'p',
      {},
      'Measured redshift ',
      element('strong', {}, 'z = ' + String(item.redshift)),
      ' · ',
      element(
        'a',
        { href: item.reference, target: '_blank', rel: 'noopener noreferrer' },
        'Observation ↗',
      ),
    ),
    element('h3', {}, 'What the model tells us'),
    element(
      'p',
      {},
      'The universe was about ',
      element('strong', {}, age + ' years old'),
      ' when this light left. It travelled for about ',
      item.lookbackGyr.toFixed(2),
      ' billion years to reach us.',
    ),
    element(
      'figure',
      {},
      element('figcaption', {}, 'Distance from us · billion light-years'),
      distance('When the light left', item.emissionGly, limit),
      distance('Same region today', item.comovingGly, limit),
    ),
    element(
      'p',
      {},
      'Space expanded while the light travelled. We can estimate how far away that region is today, but we can’t see how it looks now.',
    ),
  );
}

/** A single distance scale for every selection keeps the comparison meaningful. */
export async function galaxyBrowser(fetchJson: Fetch): Promise<HTMLElement> {
  const data = await loadLandmarks(fetchJson);
  const records = data.records.toSorted((a, b) => b.redshift - a.redshift);
  const limit = Math.max(...records.map((item) => item.comovingGly));
  const select = element(
    'select',
    { 'aria-label': 'Choose an object' },
    ...records.map((item) => element('option', { value: item.id }, item.name)),
  );
  const panel = element('div', { 'aria-live': 'polite' });
  function show(): void {
    const item = records[select.selectedIndex];
    if (item) panel.replaceChildren(describe(item, limit));
  }
  select.addEventListener('change', show);
  show();
  return element(
    'section',
    {},
    select,
    panel,
    element(
      'details',
      {},
      element('summary', {}, 'Model and credits'),
      element('p', {}, data.model),
      element('p', {}, data.changes),
      citedParagraph(data.credit),
      element('p', {}, 'Accessed ', data.accessed, ' · Licence · ', data.licence),
    ),
  );
}
