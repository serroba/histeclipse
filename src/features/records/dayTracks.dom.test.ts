// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import { initialInvestigation, type Investigation } from '../../state/viewState';
import { createDayTracks } from './dayTracks';
import { stages } from './passover';

function tracks(patch: Partial<Investigation> = {}) {
  let input: Investigation = { ...initialInvestigation('herod'), view: 'days', ...patch };
  const change = vi.fn((edit: Partial<Investigation>) => {
    input = { ...input, ...edit };
    show(input);
  });
  const { root, show } = createDayTracks(change);
  document.body.replaceChildren(root);
  show(input);
  function button(label: string) {
    const control = [...root.querySelectorAll('button')].find(
      (b) => (b.getAttribute('aria-label') ?? b.textContent) === label,
    );
    if (!control) throw new Error('No control named ' + label);
    return control;
  }
  const story = root.querySelector('.day-story');
  return { root, change, button, story };
}

it('marks the two eclipse dates, focus and event dates on the same elapsed-day scale', () => {
  const { root, change, button, story } = tracks();
  expect(root.textContent).toContain('40 days of events');
  expect(root.textContent).toContain('11 days too late');
  expect(root.textContent).toContain('52 days to spare');
  expect(story?.textContent).toContain('13 Mar 4 BCE / 10 Jan 1 BCE');
  expect(button('Previous event').disabled).toBe(true);
  button('1 BCE').click();
  expect(change).toHaveBeenLastCalledWith({ candidate: 1 });
  expect(button('1 BCE').getAttribute('aria-pressed')).toBe('true');
  const marker = button('Herod dies · Day 20');
  marker.focus();
  marker.click();
  expect(change).toHaveBeenLastCalledWith({ candidate: 4, day: 20 });
  expect(document.activeElement).toBe(marker);
  expect(story?.textContent).toContain('2 Apr 4 BCE / 30 Jan 1 BCE');
  expect(story?.textContent).toContain('5 days reported by Josephus');
  const cursors = [...root.querySelectorAll<HTMLElement>('.day-cursor')];
  expect(cursors.map((c) => c.style.left)).toEqual([marker.style.left, marker.style.left]);
  button('Next event').click();
  expect(story?.textContent).toContain('Funeral and burial');
  button('Next event').click();
  expect(story?.textContent).toContain('Passover in 4 BCE · Mourning in progress');
  button('Previous event').click();
  expect(change).toHaveBeenLastCalledWith({ day: 25 });
  button('Passover · day 92').click();
  expect(change).toHaveBeenLastCalledWith({ candidate: 1, day: 92 });
  expect(story?.textContent).toContain('Passover in 1 BCE');
  expect(button('Next event').disabled).toBe(true);
  button('Memorial meal · Day 33').click();
  expect(story?.textContent).toContain('a meal for the people after the mourning period');
});

it('tests rapid travel and lets the meal coincide with the last day of mourning', () => {
  const { root, change, button, story } = tracks({ day: 29 });
  button('Shorter example').click();
  expect(change).toHaveBeenLastCalledWith({ short: true, durations: undefined, shifts: undefined });
  expect(story?.textContent).toContain('The sequence ends on day 24');
  expect(root.textContent).toContain('5 days to spare');
  expect(root.textContent).toContain('68 days to spare');
  button('Mourning ends · Memorial meal · Day 22').click();
  expect(story?.textContent).toContain('7 days reported by Josephus');
  expect(story?.textContent).toContain('0 days assumed');
  expect(story?.textContent).toContain('memorial meal on the last day of mourning');
  button('Next event').click();
  expect(change).toHaveBeenLastCalledWith({ day: 24 });
  button('Edit durations').click();
  expect(change).toHaveBeenLastCalledWith({ view: 'guide' });
});

it('keeps the calendar shifts independent and distinguishes a finish on Passover', () => {
  const durations = stages.map((s) => s.compressed);
  durations[0] = 5;
  const { root, change, button, story } = tracks({ durations, shifts: [-1, 3] });
  expect(root.textContent).toContain('Same day as Passover');
  expect(root.textContent).toContain('67 days to spare');
  button('Passover · day 28').click();
  expect(story?.textContent).toContain('Passover in 4 BCE · Petitions and protests');
  change({ shifts: [0, 3] });
  expect(root.textContent).toContain('1 day to spare');
  change({ shifts: [-2, 3] });
  expect(root.textContent).toContain('1 day too late');
  button('Next event').click();
  expect(change).toHaveBeenLastCalledWith({ day: 95 });
  button('Published estimates').click();
  expect(change).toHaveBeenLastCalledWith({
    short: false,
    durations: undefined,
    shifts: undefined,
  });
  expect(button('Published estimates').getAttribute('aria-pressed')).toBe('true');
  expect(root.textContent).toContain('Passover · day 92');
  expect(story?.textContent).toContain('Day 95');
  expect(root.querySelector<HTMLElement>('.day-cursor')?.style.left).toBe('100%');
});

it('seeks from a click in a lane and clips long estimates at the last observable day', () => {
  const durations = stages.map(() => 90);
  durations[0] = 0;
  const { root, change, button, story } = tracks({ durations, shifts: [0, -2] });
  expect(story?.textContent).toContain('Lunar eclipse · Herod’s illness worsens');
  const lane = root.querySelector('.day-rail');
  if (!lane) throw new Error('Missing comparison lane');
  vi.spyOn(lane, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 0, 180, 20));
  lane.dispatchEvent(new MouseEvent('click', { clientX: 90 }));
  expect(change).toHaveBeenLastCalledWith({ candidate: 4, day: 40 });
  expect(story?.textContent).toContain('Journey to Callirrhoe');
  button('Next event').click();
  expect(change).toHaveBeenLastCalledWith({ day: 90 });
  expect(button('Next event').disabled).toBe(true);
  expect(lane.querySelectorAll('.day-point')).toHaveLength(2);
});

it('does not announce a death or execution before the assumed end of its interval', () => {
  const durations = stages.map((s) => s.days);
  durations[5] = 2;
  const { change, story } = tracks({ durations, day: 10 });
  expect(story?.textContent).toContain('Leaders travel to Jericho');
  change({ day: 15 });
  expect(story?.textContent).toContain('News arrives from Rome');
  change({ day: 18 });
  expect(story?.querySelector('h3')?.textContent).toBe('Herod revises his will');
  const heading = story?.querySelector('h3');
  change({ day: 18 });
  expect(story?.querySelector('h3')).toBe(heading);
  change({ day: 21 });
  expect(story?.querySelector('h3')?.textContent).toBe('Herod dies');
});
