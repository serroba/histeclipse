import { element as el } from '../src/ui/dom';
import { fmt, link, num, p } from './helpers';
import { seconds, type Point } from './model';

export function industrial(rows: string[][], code: string, basis: string): Point[] {
  const points = rows
    .filter((row) => row[0] === code)
    .map((row, i) => {
      const year = num(row, 1),
        population = num(row, 2),
        total = num(row, 3),
        food = num(row, 4),
        feed = num(row, 5),
        coal = num(row, 7);
      if (
        year !== 1800 + i ||
        population <= 0 ||
        total <= 0 ||
        food + feed + coal > total + 0.00001
      )
        throw new Error('Invalid historical estimate');
      const pj = basis === 'coal' ? coal : basis === 'fuels' ? total - food - feed : total;
      const power = (pj * 1e6) / seconds(year);
      const share = (amount: number) => fmt((amount / total) * 100, 1) + '%';
      const wood = row[6] === '' ? 'unreported' : share(num(row, 6));
      return {
        year,
        power,
        person: (power * 1e9) / population,
        population,
        flag:
          'Historical reconstruction. Shares of the full estimate include coal ' +
          share(coal) +
          ', food ' +
          share(food) +
          ' and draught feed ' +
          share(feed) +
          '.',
        note: 'Fuelwood and waste · ' + wood + '.',
        breakBefore: code === 'EW' && year === 1851 && basis !== 'coal',
      };
    });
  if (points.length !== 115) throw new Error('Unexpected time span');
  return points;
}

export function industryNotes(): HTMLElement {
  return el(
    'div',
    {},
    p(
      'Food and feed measure the energy going into people and draught animals. Adding their work would count some energy twice. Removing these inputs tests how the choice of fuels affects the comparison.',
    ),
    p(
      'The Swedish series omits a separate early water and wind estimate. For England and Wales the wood column reads zero in 1850, then goes blank. Water and wind coverage changes too. The break in the totals marks that change. Missing entries cannot establish that a fuel disappeared.',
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
    ),
  );
}
