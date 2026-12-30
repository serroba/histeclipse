import { WOOD, NATIONAL_BIOMASS } from '../../data/energyDownloads';
import type { WoodRecord } from '../../data/woodFuel';
import { WOOD_YEARS } from '../../data/worldYears';
import { element } from '../../ui/dom';
import { productionChart } from './productionChart';

const link = (href: string, label: string) =>
  element('a', { href, target: '_blank', rel: 'noopener' }, label);
const number = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const volume = (amount: number) => number.format(amount / 1e9) + ' billion m³';
const mass = (amount: number) => number.format(amount / 1e6) + ' million t';

function sources() {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'What does FAO count?'),
    element(
      'p',
      {},
      'Wood fuel removals measure the solid volume taken for fuel, excluding bark. Some wood goes to power stations or pellet makers. Charcoal production measures the weight of the charcoal produced, including industrial uses.',
    ),
    element(
      'p',
      {},
      'All 65 years are estimates. FAO revised the definition of wood charcoal to exclude nut and shell charcoal in the 2024 questionnaire. Country figures do not sum to the published world totals in 2024 and 2025. We use the world totals.',
    ),
    element(
      'p',
      {},
      'FAO. 2026. FAOSTAT: Forestry Production and Trade. [Accessed on 30 December 2026]. ',
      link(WOOD.source, WOOD.source),
      ' Licence: ',
      link('https://creativecommons.org/licenses/by/4.0/', 'CC-BY-4.0'),
      '. We selected the world estimates and rounded them for display.',
    ),
  );
}

function regional() {
  const example = (heat: number) => {
    const annual = (kg: number) => ((kg * 365 * heat) / 1000).toFixed(1);
    return annual(2) + '–' + annual(2.5) + ' GJ';
  };
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'How much heat could firewood supply in 1500–1830?'),
    element(
      'p',
      {},
      'One estimate for northwestern and central Europe gives 2–2.5 kg of fuelwood per person per day over this period. Moisture was unspecified. A later model starting in 1600 gives a lower estimate.',
    ),
    element(
      'p',
      {},
      'For a 365-day year the same reported weight would contain ' +
        example(14.7) +
        ' per person if the logs were 20% water by mass, or ' +
        example(19) +
        ' if the weight referred to oven-dry wood. These scenarios measure energy before stove losses. They cannot establish a world total or an exact year.',
    ),
    element(
      'p',
      {},
      'Adapted from ',
      link('https://doi.org/10.5194/bg-12-4291-2015', 'McGrath and colleagues, table 3'),
      ', citing Warde. © 2015 the authors, ',
      link('https://creativecommons.org/licenses/by/3.0/', 'CC BY 3.0'),
      '. We applied ',
      link(
        'https://www.forestresearch.gov.uk/tools-and-resources/fthr/biomass-energy-resources/reference-biomass/facts-figures/typical-calorific-values-of-fuels/',
        'Forest Research net heat values',
      ),
      '. Crown Copyright, courtesy Forestry Commission (undated), licensed under the ',
      link(
        'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',
        'Open Government Licence',
      ),
      '.',
    ),
  );
}

function national() {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'National biomass · 1990–2024'),
    element(
      'p',
      {},
      'UNdata, United Nations Statistics Division. Six products in 212 reporting areas, in terajoules. Blanks mean missing reports. E means estimated. A can include indirect observations. Coverage and boundaries vary.',
    ),
    element(
      'p',
      {},
      'Household use is part of final use. Keep production, charcoal plant inputs and final use separate. Animal waste includes more than dung and plant fuels include more than crop residues. These categories cannot identify traditional use.',
    ),
    element(
      'p',
      {},
      'Provisional data. The UNdata XML is marked as a test. The CSV from the same service agrees, but provides no independent check.',
    ),
    link(NATIONAL_BIOMASS.csv, 'National biomass (CSV, 1 MB)'),
    ' · ',
    link(NATIONAL_BIOMASS.notes, 'Coverage, flags and terms'),
  );
}

function clearedWood(): HTMLDetailsElement {
  return element(
    'details',
    { class: 'energy-source' },
    element('summary', {}, 'How much cleared wood became fuel?'),
    element(
      'p',
      {},
      'A ',
      link(
        'https://documents1.worldbank.org/curated/en/908111468758753568/pdf/multi_page.pdf#page=45',
        '1987 report on Kenya',
      ),
      ' estimated that clearing for farming and grazing supplied about 60% of the charcoal sold. That tells us where marketed charcoal came from. It leaves open how much of the wood cleared became fuel.',
    ),
    element(
      'p',
      {},
      'A ',
      link('https://doi.org/10.2737/NE-RB-82', 'New York forest survey'),
      ' suggests about 42% of wood from all land clearing went to fuel. Farming took 13% of the cleared area in 1968–1980. Acres alone cannot tell us how much fuel came from farms.',
    ),
    element(
      'p',
      {},
      'In Zambia, a ',
      link('https://doi.org/10.1016/j.worlddev.2021.105600', 'field survey'),
      ' asked how often charcoal sites became farms. A ',
      link('https://doi.org/10.3390/rs14143352', 'Lusaka model'),
      ' needs the reverse share, how often new farms produced charcoal. We leave the historical share unknown.',
    ),
  );
}

function earlier() {
  return element(
    'p',
    { class: 'energy-source' },
    'Wood from clearing farmland could also be used as fuel. The ',
    link('https://doi.org/10.5194/gmd-13-5425-2020', 'historical land-use model'),
    ' counts some of that wood towards demand before recording additional harvest. We cannot tell how much people burned from harvest records alone. Reuse rights for a fuller reconstruction remain unresolved.',
  );
}

function chart(
  label: string,
  values: number[],
  format: (value: number) => string,
  go: (year: number) => void,
) {
  const series = productionChart({ ...WOOD_YEARS, output: values }, format, label + ' year', go);
  const reading = element('strong');
  series.root.prepend(
    element('div', { class: 'energy-reading' }, element('span', {}, label), reading),
  );
  return {
    root: series.root,
    show(year: number) {
      const value = series.show(year);
      reading.textContent = value;
      return value;
    },
  };
}

export function woodFuel(
  file: WoodRecord,
  go: (year: number) => void,
): { root: HTMLElement; show(year: number): string } {
  const wood = chart('Wood removed for fuel', file.removals, volume, go);
  const charcoal = chart('Charcoal produced', file.charcoal, mass, go);
  const note = element('p', { class: 'energy-caption' });
  const jump = element('button', { type: 'button' });
  const history = earlier();
  const example = regional();
  const download = element(
    'p',
    { class: 'energy-source' },
    link(WOOD.csv, 'Wood and charcoal (CSV)'),
    ' · ',
    link(WOOD.notes, 'Sources and terms'),
  );
  const root = element(
    'div',
    { class: 'world-readings wood-fuels' },
    note,
    wood.root,
    charcoal.root,
    jump,
    history,
    example,
    clearedWood(),
    sources(),
    national(),
    download,
  );
  return {
    root,
    show(year: number) {
      const removed = wood.show(year);
      const made = charcoal.show(year);
      const missing = removed === null || made === null;
      jump.hidden = !missing;
      history.hidden = year >= WOOD_YEARS.first;
      if (missing) {
        const target = year < WOOD_YEARS.first ? WOOD_YEARS.first : WOOD_YEARS.last;
        note.textContent =
          'No world figure for ' +
          String(year) +
          '. FAO estimates wood removals and charcoal production for 1961–2025.';
        jump.textContent = 'Go to ' + String(target);
        jump.onclick = () => {
          go(target);
        };
        return 'No figure for ' + String(year);
      }
      note.textContent =
        'FAO estimates include industry. Wood for charcoal is already in the first figure. Household use is unknown.';
      return 'Wood removed for fuel, ' + removed + ' · Charcoal produced, ' + made;
    },
  };
}
