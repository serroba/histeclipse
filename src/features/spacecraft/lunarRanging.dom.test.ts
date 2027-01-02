// @vitest-environment happy-dom
import data from 'astronomia/data/elpMppDe';
import { Moon } from 'astronomia/elp';
import { expect, it } from 'vitest';

import { createMoonEphemeris } from '../../astro/moon';
import { gcatJd } from '../../data/spacecraft';
import { julianDayNumber } from '../../time/julianDay';
import { lunarRanging } from './lunarRanging';

const theory = createMoonEphemeris(data, Moon);

function experiment(id: string, when = '2005-10-20T06:00') {
  const ut = gcatJd(when);
  const jdTT = julianDayNumber(ut + 65 / 86400);
  const guide = lunarRanging(id, ut, { jdTT, moon: theory.position(jdTT) });
  const [station, target] = guide.querySelectorAll('select');
  const send = guide.querySelector('button');
  const result = guide.querySelector('output');
  if (!station || !target || !send || !result) throw new Error('Missing ranging controls');
  return { guide, station, target, send, result };
}

function choose(select: HTMLSelectElement, name: string) {
  select.value = name;
  select.dispatchEvent(new Event('change'));
}

it('steps through a pulse and back at Apache Point, close to the October 2005 observed travel time', () => {
  const { guide, station, target, send, result } = experiment('D00385');
  expect(guide.textContent).toContain('20 October 2005');
  expect(guide.textContent).toContain('06:00 UT');
  expect(guide.querySelectorAll('a')).toHaveLength(4);
  expect(target.value).toBe('Apollo 15');
  choose(station, 'Apache Point');
  expect(send.disabled).toBe(false);
  send.click();
  expect(result.textContent).toContain('Pulse at the Moon');
  const outward = Number(/[\d.]+/.exec(result.textContent)?.[0]);
  send.click();
  expect(result.textContent).toContain('round trip');
  const roundTrip = parseFloat(result.textContent);
  expect(roundTrip).toBeCloseTo(2.52, 1);
  expect(roundTrip).toBeCloseTo(2 * outward, 3);
  const distance = Number(/([\d,]+) km/.exec(result.textContent)?.[1]?.replace(',', ''));
  expect(Math.abs(distance - (roundTrip * 299_792.458) / 2)).toBeLessThan(13);
  send.click();
  expect(result.textContent).toContain('above the horizon');
});

it('picks the matching target from either a crewed lander or a robotic carrier', () => {
  for (const [id, name] of [
    ['D00274', 'Apollo 11'],
    ['D00348', 'Apollo 14'],
    ['D00385', 'Apollo 15'],
    ['D00342', 'Lunokhod 1'],
    ['D00482', 'Lunokhod 2'],
  ] as const) {
    const { target, send } = experiment(id);
    expect(target.value).toBe(name);
    expect(send.disabled).toBe(false);
  }
});

it('resets the pulse when a site changes and blocks a path through Earth', () => {
  const { station, target, send, result } = experiment('D00274');
  choose(station, 'Apache Point');
  send.click();
  const first = result.textContent;
  choose(target, 'Lunokhod 2');
  expect(send.textContent).toBe('Send pulse');
  send.click();
  expect(result.textContent).not.toEqual(first);
  choose(station, 'Kunming');
  expect(send.disabled).toBe(true);
  expect(result.textContent).toContain('Below the horizon. Try');
  choose(station, 'Apache Point');
  expect(send.disabled).toBe(false);
});

it('recomputes a range for another day and declines dates past the orientation model', () => {
  const range = (when: string) => {
    const { send, result } = experiment('D00274', when);
    send.click();
    send.click();
    return result.textContent;
  };
  expect(range('1969-07-20T20:17')).not.toEqual(range('1969-07-28T20:17'));
  const far = lunarRanging('D00274', 7e6, { jdTT: 7e6, moon: [380000, 0, 0] });
  expect(far.textContent).toContain('Choose a date');
});
