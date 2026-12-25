import type { Investigation } from '../../state/viewState';
import { element } from '../../ui/dom';
import { action } from './guide';
import { schedule, shortDate, stages, type Schedule } from './passover';
import type { Change } from './studyCase';
import './dayTracks.css';

function days(n: number): string {
  return String(n) + (n === 1 ? ' day' : ' days');
}

function startDate(trial: Schedule): number {
  return trial.passover - trial.available;
}

function outcome({ remaining }: Schedule): string {
  if (remaining === 0) return 'Same day as Passover';
  return remaining > 0 ? days(remaining) + ' to spare' : days(-remaining) + ' too late';
}

// Both years use one sequence. A duration of zero puts two events on the same
// marker. Only Passover and the civil dates differ between lanes.
function sequence(input: Investigation) {
  const durations = input.durations ?? stages.map((s) => (input.short ? s.compressed : s.days));
  const trials = schedule(durations, input.shifts ?? [0, 0]);
  const first = trials[0];
  if (!first) throw new Error('No eclipse dates');
  const ends = first.dates.map((date) => date - startDate(first));
  const total = first.available - first.remaining;
  const horizon = Math.max(...trials.map((t) => t.available), input.day);
  const points = [...new Set(ends)].filter((n) => n <= horizon);
  const steps = [...new Set([...points, ...trials.map((t) => t.available)])].sort((a, b) => a - b);
  const events = stages.map((stage, i) => ({
    ...stage,
    start: ends[i] ?? 0,
    end: ends[i + 1] ?? 0,
  }));
  return { trials, events, steps, points, total, horizon };
}

type Sequence = ReturnType<typeof sequence>;

function lane(trial: Schedule, model: Sequence, change: Change) {
  const { year, available, remaining } = trial;
  const { total, points, events, horizon } = model;
  const position = (day: number) => String((100 * day) / horizon) + '%';
  const name = action(String(year) + ' BCE', () => {
    change({ candidate: year });
  });
  const rail = element('div', { class: 'day-rail' });
  rail.style.setProperty('--deadline', position(available));
  rail.style.setProperty('--end', position(Math.min(total, horizon)));
  rail.addEventListener('click', (event) => {
    if (event.target !== rail) return;
    const { left, width } = rail.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - left) / width));
    change({ candidate: year, day: Math.round(horizon * ratio) });
  });
  const festival = action('Passover · day ' + String(available), () => {
    change({ candidate: year, day: available });
  });
  festival.className = 'day-festival';
  festival.classList.toggle('day-last', available > horizon / 2);
  festival.title = shortDate(trial.passover) + ' ' + String(year) + ' BCE';
  rail.append(festival);
  for (const day of points) {
    const matching = events.filter((e) => e.end === day);
    const titles = matching.map((e) => e.title);
    if (day === 0) titles.unshift('Lunar eclipse');
    const dot = action('', () => {
      change({ candidate: year, day });
    });
    dot.className = 'day-point';
    // On a phone, consecutive days can be just two pixels apart. Stagger
    // neighbouring marks above and below the axis without changing the date.
    dot.classList.toggle(
      'day-near',
      points.some((n) => n !== day && Math.abs(n - day) <= 2),
    );
    dot.classList.toggle(
      'day-stated',
      matching.some((e) => e.stated === true),
    );
    dot.title = titles.join(' · ') + ' · Day ' + String(day);
    dot.setAttribute('aria-label', dot.title);
    dot.style.left = position(day);
    rail.append(dot);
  }
  const cursor = element('span', { class: 'day-cursor' });
  rail.append(cursor);
  const verdict = element('strong', { 'data-fit': String(remaining > 0) }, outcome(trial));
  const root = element(
    'div',
    { class: 'day-lane', role: 'group', 'aria-label': name.textContent },
    name,
    rail,
    verdict,
  );
  return {
    root,
    show({ day, candidate }: Investigation) {
      name.setAttribute('aria-pressed', String(year === candidate));
      cursor.style.left = position(day);
    },
  };
}

// A marker names the event at the *end* of the interval. Use the activity
// under way for days in between, especially before the death and burial.
function inProgress(title: string): string {
  switch (title) {
    case 'Mourning ends':
      return 'Mourning in progress';
    case 'Herod dies':
      return 'Herod revises his will';
    case 'Antipater executed':
      return 'News arrives from Rome';
    case 'Leaders summoned':
      return 'Leaders travel to Jericho';
    default:
      return title;
  }
}

function describeEvent(stage: Sequence['events'][number]): string {
  if (stage.title !== 'Memorial meal') return stage.detail;
  return stage.end === stage.start
    ? 'This schedule puts the memorial meal on the last day of mourning.'
    : 'Archelaus gives a meal for the people after the mourning period.';
}

function narration(model: Sequence, day: number) {
  const { events, trials, total } = model;
  const dates = trials.map((t) => shortDate(startDate(t) + day) + ' ' + String(t.year) + ' BCE');
  const stamp = element('small', {}, 'Day ' + String(day) + ' · ' + dates.join(' / '));
  const title = element('h3');
  const text = element('p');
  const note = element('small');
  const at = events.filter((event) => event.end === day);
  const current = events.find((event) => event.start < day && day < event.end);
  const passover = trials.find((t) => t.available === day);
  if (day === 0) {
    title.textContent = 'Lunar eclipse';
    text.textContent =
      'Josephus places a lunar eclipse before Herod’s death. Follow his account to see how much time each proposed calendar allows.';
    note.textContent = 'Antiquities 17.167 · Local Julian dates';
  } else if (current) {
    title.textContent = inProgress(current.title);
    text.textContent = describeEvent(current);
    note.textContent = interval(current);
  } else if (!at.length) {
    title.textContent = 'After the last event';
    text.textContent =
      'The sequence ends on day ' +
      String(total) +
      '. Spare days could fall anywhere in the sequence. A schedule that fits cannot establish the year of Herod’s death.';
    note.textContent = 'Both Passover dates are calendar estimates.';
  }
  if (at.length) {
    if (day === 0) title.append(' · ');
    title.append(at.map((s) => s.title).join(' · '));
    text.textContent = at.map(describeEvent).join(' ');
    note.textContent = at.map(interval).join(' / ');
  }
  if (passover) {
    const festival = 'Passover in ' + String(passover.year) + ' BCE';
    title.textContent = day <= total ? festival + ' · ' + title.textContent : festival;
    if (day <= total)
      text.prepend(
        'The schedule needs ' + days(total) + ' and this calendar allows ' + days(day) + '. ',
      );
  }
  return [stamp, title, text, note];
}

function interval(stage: Sequence['events'][number]): string {
  return (
    'Antiquities 17.' +
    stage.section +
    ' · ' +
    days(stage.end - stage.start) +
    (stage.stated === true ? ' reported by Josephus' : ' assumed')
  );
}

export function createDayTracks(change: Change): {
  root: HTMLElement;
  show: (input: Investigation) => void;
} {
  const lanes = element('div', { class: 'day-lanes' });
  const heading = element('h2', {}, 'Could the events fit before Passover?');
  const total = element('p');
  const story = element('div', { class: 'day-story' });
  let previous = 0;
  let next = 0;
  const back = action('‹', () => {
    change({ day: previous });
  });
  back.setAttribute('aria-label', 'Previous event');
  const forward = action('›', () => {
    change({ day: next });
  });
  forward.setAttribute('aria-label', 'Next event');
  function preset(short: boolean) {
    change({ short, durations: undefined, shifts: undefined });
  }
  const published = action('Published estimates', () => {
    preset(false);
  });
  const shorter = action('Shorter example', () => {
    preset(true);
  });
  const edit = action('Edit durations', () => {
    change({ view: 'guide' });
  });
  const root = element(
    'section',
    { class: 'day-tracks' },
    heading,
    total,
    lanes,
    element('div', { class: 'day-inspect' }, back, story, forward),
    element('div', { class: 'day-presets' }, published, shorter, edit),
  );
  let layout: ReturnType<typeof lane>[] = [];
  let last: Investigation | undefined;
  let horizon = 0;
  function show(input: Investigation): void {
    const model = sequence(input);
    // Keep the focused button and the scroll position as the clock advances.
    if (
      last?.short !== input.short ||
      last.durations !== input.durations ||
      last.shifts !== input.shifts ||
      horizon !== model.horizon
    ) {
      layout = model.trials.map((t) => lane(t, model, change));
      lanes.replaceChildren(...layout.map((row) => row.root));
      horizon = model.horizon;
      const custom = input.durations !== undefined || input.shifts !== undefined;
      published.setAttribute('aria-pressed', String(!custom && !input.short));
      shorter.setAttribute('aria-pressed', String(!custom && input.short));
      total.textContent =
        (custom ? 'Your estimates · ' : '') +
        days(model.total) +
        ' of events · Gold marks each proposed Passover.';
    } else if (last.day === input.day && last.candidate === input.candidate) return;
    for (const row of layout) row.show(input);
    previous = model.steps.findLast((n) => n < input.day) ?? input.day;
    next = model.steps.find((n) => n > input.day) ?? input.day;
    back.disabled = previous === input.day;
    forward.disabled = next === input.day;
    story.replaceChildren(...narration(model, input.day));
    last = input;
  }
  return { root, show };
}
