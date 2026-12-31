import { fmt, num } from './energyTables';
import { seconds, type Point } from './societyRates';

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
        breakBefore:
          basis !== 'coal' && (code === 'EW' ? [1851, 1856] : [1864, 1895]).includes(year),
      };
    });
  if (points.length !== (code === 'SE' ? 170 : 115)) throw new Error('Unexpected time span');
  return points;
}
