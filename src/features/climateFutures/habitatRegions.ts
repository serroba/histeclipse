import { element } from '../../ui/dom';
import { report } from './oceanChanges';
import type { Area } from './regional';

// The Atlas locates the pin. The cited WGII chapter describes the broader example.
const examples: [ids: string[], chapter: number, finding: string][] = [
  [
    ['NSA', 'NWS'],
    2,
    'Species in northern South America face some of the largest projected losses of suitable climate (medium confidence).',
  ],
  [
    ['ESAF', 'WSAF'],
    2,
    'Species in southern Africa face some of the largest projected losses of suitable climate (medium confidence).',
  ],
  [
    ['NAU', 'EAU', 'CAU', 'SAU'],
    2,
    'In much of Australia, species face some of the largest projected losses of suitable climate (medium confidence).',
  ],
  [
    ['RAR', 'NWN', 'NEN', 'GIC'],
    2,
    'At high northern latitudes, forests can spread into tundra, shrinking open habitat.',
  ],
  [
    ['WNA'],
    14,
    'In western North America, less snow storage and hotter droughts can reduce summer flows for aquatic species.',
  ],
  [
    ['CNA', 'ENA'],
    14,
    'In North America, shifts from forest to grassland can change which species find shelter and food.',
  ],
  [
    ['NCA', 'SCA', 'SAM', 'NES'],
    12,
    'In tropical forests of Central and South America, hotter droughts and fires can kill trees faster than forests recover.',
  ],
  [
    ['SWS', 'SES', 'SSA'],
    12,
    'South America’s tropical Andes illustrate a mountain risk. Species moving uphill can run out of cooler habitat.',
  ],
  [
    ['CAR'],
    15,
    'On small islands, rising seas and coastal development can squeeze nesting beaches for turtles and seabirds.',
  ],
  [
    ['NEU', 'WCE', 'EEU', 'MED'],
    13,
    'In Europe, warming pushes species north or uphill. Changes in land use can cut off routes to cooler habitat.',
  ],
  [
    ['SAH', 'WAF', 'CAF', 'NEAF', 'SEAF', 'MDG'],
    9,
    'Across Africa, species stand to lose more of their ranges as warming increases. The response varies by species.',
  ],
  [
    ['WSB', 'ESB', 'RFE', 'WCA', 'ECA', 'TIB', 'EAS', 'ARP', 'SAS', 'SEA'],
    10,
    'In Asian conservation areas, studies that assume species cannot move project more local losses at higher warming.',
  ],
  [
    ['NZ'],
    11,
    'Off southeast New Zealand, marine heatwaves and grazing by fish and urchins threaten kelp forests.',
  ],
  [
    ['EAN', 'WAN', 'SOO'],
    3,
    'Around Antarctica, changes in sea ice threaten emperor penguins that depend on it for breeding.',
  ],
  [
    ['ARO', 'NPO', 'EPO', 'SPO', 'NAO', 'EAO', 'SAO', 'ARS', 'BOB', 'EIO', 'SIO'],
    3,
    'Across the ocean, many species are moving towards the poles as water warms. Local communities can lose some species and gain others.',
  ],
];

export function localContext(area: Area | undefined): HTMLElement {
  const example = area && examples.find(([ids]) => ids.includes(area.id));
  if (!example)
    return element('p', {}, 'No regional example here. A gap tells us nothing about local risk.');
  const [, chapter, text] = example;
  return element(
    'div',
    {},
    element('b', {}, area.name + ' · Atlas region'),
    element(
      'p',
      {},
      'Broader example · ' + text + ' ',
      report(
        'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-' + String(chapter) + '/',
        'IPCC chapter ' + String(chapter),
      ),
    ),
  );
}
