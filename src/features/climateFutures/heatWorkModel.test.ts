import { expect, it } from 'vitest';
import {
  dayText,
  heatWorkColours,
  hoursText,
  levelName,
  mapFor,
  moneyText,
  shownText,
  wonText,
} from './heatWorkModel';

it('shows the study’s present until the path passes 2°C, as it has no map for 1.5°C', () => {
  expect(
    [null, 1.5, 2, 3, 4].map((level) => mapFor(level as Parameters<typeof mapFor>[0])),
  ).toEqual([0, 0, 1, 2, 3]);
  expect([0, 1, 2, 3].map(levelName)).toEqual(['2001–2020', '2°C', '3°C', '4°C']);
  expect(shownText(0, 2040)).toContain('has not passed by 2040');
  expect(shownText(2, 2090)).toContain('about 3°C warmer than 1850–1900');
});

it('says hours in a year and in a day', () => {
  expect([0.4, 1, 1079.3].map(hoursText)).toEqual(['0 hours', '1 hour', '1,079 hours']);
  expect([24, 365, 544].map(dayText)).toEqual(['4 min a day', '1 h a day', '1 h 29 min a day']);
  expect([670, 1070, 2360].map(moneyText)).toEqual([
    '$670 billion',
    '$1.1 trillion',
    '$2.4 trillion',
  ]);
});

it('says what an earlier start wins back only where enough is lost', () => {
  expect(wonText([])).toBe('');
  const mild = { lost: 3, won: 1 };
  const hot = { lost: 200, won: 50 };
  expect(wonText([mild, mild])).toBe('');
  expect(wonText([mild, mild, mild, hot])).toBe('Here it would win back 25% at 4°C.');
  expect(wonText([{ lost: 100, won: 30 }, mild, mild, hot])).toBe(
    'Here it would win back 30% in 2001–2020, and 25% at 4°C.',
  );
});

it('leaves the sea clear, and darkens with the hours lost', () => {
  const made = heatWorkColours(new Uint8ClampedArray([0, 9, 0, 255, 1, 9, 0, 255, 255, 9, 0, 255]));
  expect([...made]).toEqual([0, 0, 0, 0, 240, 237, 222, 255, 74, 16, 92, 255]);
});
