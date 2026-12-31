import { element as el } from '../src/ui/dom';
import { link, p, mapLink } from './helpers';
export function industryNotes(): HTMLElement {
  return el(
    'div',
    {},
    p(
      'Food and feed measure the energy going into people and draught animals. Adding their work would count some energy twice. Removing these inputs tests how the choice of fuels affects the comparison.',
    ),
    p(
      'The Swedish series omits a separate early water and wind estimate. For England and Wales the wood column reads zero in 1850, then goes blank. Water and wind coverage changes too. The lines also break when oil first appears and when Sweden starts reporting hydro. Missing entries cannot establish that a fuel disappeared.',
    ),
    p(
      'The lines follow annual reconstructions, which can include interpolation. They cannot establish precise yearly changes. Neither series is interchangeable with modern final use or the UK coal retention estimates including Ireland.',
    ),
    p(
      link(
        'https://histecon.fas.harvard.edu/energyhistory/energydata.html',
        'National accounts by Paul Warde and Astrid Kander',
      ),
      ', compiled by ',
      link('https://data.mendeley.com/datasets/dx7fwfj28g/2', 'Rubio-Varas and Muñoz-Delgado'),
      '. ',
      link('../downloads/comparison/industry.csv', 'Selected inputs (CSV)'),
      ' · ',
      link('../downloads/comparison/sources.txt', 'Method and CC BY 4.0 credits'),
      ' · ',
      link('?view=history', 'UK coal snapshots'),
      ' · ',
      link(mapLink(1915, 'SE').href, 'Sweden on the globe, 1915–1969'),
    ),
  );
}
