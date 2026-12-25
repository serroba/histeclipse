import { element } from '../../ui/dom';
import { action } from './guide';
import {
  candidates,
  MONTH,
  monthChoices,
  monthOf,
  schedule,
  shortDate,
  stages,
  type Schedule,
  type Stage,
} from './passover';
import './passover.css';

function days(n: number): string {
  return String(n) + (n === 1 ? ' day' : ' days');
}

function summary(trial: Schedule, scale: number): HTMLElement {
  const { year, dates, available, remaining, passover, firstLate } = trial;
  const result =
    remaining > 0
      ? days(remaining) + ' to spare'
      : remaining === 0
        ? 'Same day as Passover'
        : days(-remaining) + ' too late';
  const bar = element('div', { class: 'pass-bar', 'aria-hidden': 'true' });
  bar.style.setProperty('--used', String((100 * (available - remaining)) / scale) + '%');
  bar.style.setProperty('--deadline', String((100 * available) / scale) + '%');
  return element(
    'section',
    { 'data-fit': String(remaining > 0) },
    element('strong', {}, String(year) + ' BCE'),
    element('div', {}, shortDate(dates[0] ?? 0) + ' → ' + shortDate(passover)),
    element('div', {}, days(available) + ' available'),
    bar,
    element('b', {}, result),
    element(
      'div',
      {},
      firstLate ? 'First conflict · ' + firstLate.title : 'All stages fit before Passover',
    ),
  );
}

function editor(stage: Stage, refresh: () => void) {
  const input = element('input', {
    type: 'number',
    min: '0',
    max: '90',
    step: '1',
    'aria-label': stage.title + ' · added days',
  });
  input.value = String(stage.days);
  input.addEventListener('input', refresh);
  const detail = element(
    'details',
    {},
    element('summary', {}, stage.title),
    element('div', {}, stage.detail + ' (Antiquities 17.' + stage.section + ')'),
  );
  const centre = element(
    'div',
    { class: 'pass-event' },
    detail,
    stage.stated === true
      ? element('strong', {}, days(stage.days) + ' · Josephus')
      : element('span', {}, input, ' days'),
  );
  const left = element('span');
  const right = element('span');
  const row = element('div', { class: 'pass-row' }, left, centre, right);
  return { row, input, dates: [left, right] };
}

function calendar(year: number, refresh: () => void) {
  const select = element('select', { 'aria-label': 'Passover shift in ' + String(year) + ' BCE' });
  for (let i = -3; i <= 3; i++) {
    const label = i === 0 ? 'As published' : days(Math.abs(i)) + (i < 0 ? ' earlier' : ' later');
    select.append(element('option', { value: String(i) }, label));
  }
  select.value = '0';
  select.addEventListener('change', refresh);
  return select;
}

const MONTH_NAMES: Record<number, string> = {
  [-1]: 'earlier',
  0: 'published',
  1: 'later',
};

function monthSelect(year: number, index: number, refresh: () => void) {
  const select = element('select', { 'aria-label': 'Passover month in ' + String(year) + ' BCE' });
  for (const { month, sign } of monthChoices(index)) {
    const label = 'Sun in ' + sign + ' · ' + (MONTH_NAMES[month] ?? '');
    select.append(element('option', { value: String(month) }, label));
  }
  select.value = '0';
  select.addEventListener('change', refresh);
  return select;
}

/** The two choices for one year, read and written as one shift in days. */
function passoverDate(year: number, index: number, refresh: () => void) {
  const month = monthSelect(year, index, refresh);
  const day = calendar(year, refresh);
  return {
    fields: [month, day],
    get value() {
      return Number(month.value) * MONTH + Number(day.value);
    },
    set value(shift: number) {
      const months = monthOf(shift);
      month.value = String(months);
      day.value = String(shift - months * MONTH);
    },
  };
}

function notes(): HTMLElement {
  const link = (href: string, name: string) =>
    element('a', { href, target: '_blank', rel: 'noopener noreferrer' }, name + ' ↗');
  return element(
    'details',
    { class: 'case-sources' },
    element('summary', {}, 'How we count days and sources'),
    element(
      'p',
      {},
      'Day zero is the local Julian date of the eclipse. Each row gives the estimated date by which that stage ends. Zero adds no extra day. Dates are illustrative. Unused days could fall anywhere in the sequence.',
    ),
    element(
      'p',
      {},
      'Josephus puts Herod’s death five days after Antipater’s execution and mourning through the seventh day. We count five and seven elapsed days. The other durations are estimates. The shorter schedule tests rapid travel and a meal on the last day of mourning.',
    ),
    element(
      'p',
      {},
      'The published reconstruction gives 29 and 92 days to Passover. Its 41-day tally includes Passover itself, so 40 days of events precede the festival. We compare calendar dates, not hours. A finish on Passover needs a closer look at the time of day.',
    ),
    element(
      'p',
      {},
      'These are proposed festival dates, not a record of when the first crescent was observed. The day controls test small shifts within the assumed month.',
    ),
    element(
      'p',
      {},
      'The month controls add or remove a lunar month, counted here as 30 days. Priests could add a month to keep the festivals in season. A later rabbinic text asks for two of three signs, such as unripe grain, fruit still unripe on the trees or a late equinox. No record says what was decided in either year. Josephus writes that the Passover sacrifice falls when the Sun is in Aries, which it entered on 23 March and left on 23 April in both years. The other months break that rule. A month earlier in 4 BCE would put Passover on the eclipse itself, so it is left out.',
    ),
    link('https://greekdoc.com/DOCUMENTS/josephus/ant-17.html', 'Josephus, Antiquities 17.167–213'),
    link('https://lexundria.com/j_aj/3.248/wst', 'Josephus, Antiquities 3.248'),
    link('https://halakhah.com/sanhedrin/sanhedrin_11.html', 'Babylonian Talmud, Sanhedrin 11b'),
    link(
      'https://www.rcyoung.org/articles/When_Did_Herod_the_Great_Reign.pdf#page=12',
      'A. E. Steinmann, Novum Testamentum 51 (2009), tables 1 and 2',
    ),
  );
}

function explain(trials: Schedule[], used: number): string {
  const stated = stages.reduce((sum, stage) => sum + (stage.stated === true ? stage.days : 0), 0);
  const budget = trials
    .map((t) => days(t.available - stated) + ' in ' + String(t.year) + ' BCE')
    .join(' and ');
  return (
    'We count 5 days from Antipater’s execution to Herod’s death and 7 for mourning. That leaves ' +
    budget +
    ' for everything else. Your schedule uses ' +
    days(used - stated) +
    ' for those events.'
  );
}

interface EditorOptions {
  short: boolean;
  durations?: readonly number[] | undefined;
  shifts?: readonly number[] | undefined;
  update(days: number[], shifts: number[], preset?: boolean): void;
}
export function passoverPanel(options?: EditorOptions): HTMLElement {
  const cards = element('div', { class: 'pass-cards' });
  const total = element('strong', { 'aria-live': 'polite' });
  const ends = [element('span'), element('span')];
  const mode = element('span');
  const explanation = element('small');
  const rows = stages.map((stage) => editor(stage, edit));
  const shifts = candidates.map((c, i) => passoverDate(c.year, i, edit));
  function edit(): void {
    mode.textContent = 'Your estimates';
    draw(true);
  }
  function draw(send = false, preset?: boolean): void {
    const invalid = rows.some(
      ({ input }) => !Number.isInteger(input.valueAsNumber) || !input.validity.valid,
    );
    if (invalid) {
      total.textContent = 'Enter whole days from 0 to 90.';
      cards.replaceChildren();
      explanation.textContent = '';
      for (const node of [...ends, ...rows.flatMap((r) => r.dates)]) node.textContent = '—';
      return;
    }
    const durations = rows.map((r) => r.input.valueAsNumber);
    const adjustments = shifts.map((s) => s.value);
    const trials = schedule(durations, adjustments);
    if (send) options?.update(durations, adjustments, preset);
    const used = rows.reduce((sum, r) => sum + r.input.valueAsNumber, 0);
    const scale = Math.max(used, ...trials.map((t) => t.available));
    total.textContent = days(used) + ' for the sequence';
    cards.replaceChildren(...trials.map((t) => summary(t, scale)));
    explanation.textContent = explain(trials, used);
    trials.forEach((trial, j) => {
      rows.forEach(({ dates }, i) => {
        const node = dates[j];
        const date = trial.dates[i + 1];
        if (node && date !== undefined) {
          node.textContent = shortDate(date);
          node.dataset['late'] = String(date >= trial.passover);
        }
      });
      const end = ends[j];
      if (end) end.textContent = shortDate(trial.passover);
    });
  }
  function apply(key: 'days' | 'compressed', initial = false): void {
    stages.forEach((stage, i) => {
      const row = rows[i];
      const estimate = initial && stage.stated !== true ? options?.durations?.[i] : undefined;
      if (row) row.input.value = String(estimate ?? stage[key]);
    });
    shifts.forEach((shift, i) => {
      shift.value = initial ? (options?.shifts?.[i] ?? 0) : 0;
    });
    mode.textContent = key === 'days' ? 'Published estimates' : 'Shorter example';
    if (initial && options?.durations) mode.textContent = 'Your estimates';
    draw(!initial, key === 'compressed');
  }
  apply(options?.short === true ? 'compressed' : 'days', true);
  const controls = element(
    'div',
    { class: 'pass-choices' },
    action('Published estimates', () => {
      apply('days');
    }),
    action('Shorter example', () => {
      apply('compressed');
    }),
  );
  return layout(
    controls,
    element('div', { class: 'pass-total' }, mode, total),
    cards,
    explanation,
    rows.map((r) => r.row),
    ends,
    shifts,
  );
}

function layout(
  controls: HTMLElement,
  total: HTMLElement,
  cards: HTMLElement,
  explanation: HTMLElement,
  rows: HTMLElement[],
  ends: HTMLElement[],
  shifts: { fields: HTMLSelectElement[] }[],
): HTMLElement {
  return element(
    'div',
    { class: 'passover' },
    element(
      'p',
      {},
      'Could the events Josephus describes fit before the next Passover? Compare one published estimate with a faster journey and a shorter funeral. Edit the days to test both years together.',
    ),
    controls,
    total,
    cards,
    explanation,
    element(
      'small',
      {},
      'Gold marks Passover. Open a row to see what happened. Each date shows when that stage would end.',
    ),
    element(
      'div',
      { class: 'pass-row pass-anchor' },
      element('span', {}, '13 Mar'),
      element('b', {}, 'Lunar eclipse'),
      element('span', {}, '10 Jan'),
    ),
    ...rows,
    element(
      'div',
      { class: 'pass-row pass-anchor' },
      ends[0] ?? '',
      element('b', {}, 'Passover'),
      ends[1] ?? '',
    ),
    element(
      'p',
      {},
      'The crowd gathers for the festival. The ensuing violence belongs to Passover and adds no earlier days. A schedule that fits leaves that eclipse possible. It cannot establish the year of Herod’s death.',
    ),
    element(
      'p',
      {},
      'The answer also depends on the month. If an extra month was added in 4 BCE, the published 40 days fit there too. That Passover would fall in May, with the Sun past Aries, where Josephus places the festival. In 1 BCE the published estimate fits in any of the three months.',
    ),
    element(
      'div',
      { class: 'pass-shifts' },
      ...shifts.map((s, i) =>
        element('label', {}, String(candidates[i]?.year) + ' BCE · Passover', ...s.fields),
      ),
    ),
    notes(),
  );
}
