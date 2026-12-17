/**
 * Checking a Babylonian tablet against the sky: VAT 4956, Nebuchadnezzar's year 37, tested
 * against any candidate year, as a dialog (a bottom sheet on phones).
 */

import type { Verdict } from './check';
import type { TabletSky } from '../../tablets/tabletSky';
import { sensitivityPanel } from './sensitivityPanel';
import { lineThree, type TimeSample } from './lineThree';
import { investigation } from './investigation';
import { civilDateText, computedText, recordedText, reasonText } from './verdictText';
import { element } from '../../ui/dom';
import './tabletPanel.css';

export interface TabletHandlers {
  guide(): void;
  sky(): Promise<TabletSky>;
  /** Show the sky of one record. */
  go(verdict: Verdict, sample?: TimeSample): void;
}

export interface TabletPanel {
  readonly button: HTMLButtonElement;
  readonly dialog: HTMLDialogElement;
  /** Open the panel, checking the first candidate year if nothing has been checked yet. */
  open(): void;
  openStudy(may: boolean): void;
}

const SHIFTS = [
  ['0', 'where the calendar puts it'],
  ['1', 'a month later'],
  ['-1', 'a month earlier'],
] as const;

export function createTabletPanel(handlers: TabletHandlers): TabletPanel {
  const button = element(
    'button',
    { type: 'button', class: 'famous-open tablet-open', 'aria-haspopup': 'dialog' },
    'Check a tablet',
  );
  const close = element(
    'button',
    { type: 'button', class: 'famous-close', 'aria-label': 'Close' },
    '×',
  );
  const year = element('input', {
    class: 'tablet-year',
    type: 'number',
    inputmode: 'numeric',
    min: '540',
    max: '620',
    value: '568',
    'aria-label': 'Year 37 began in spring of (BCE)',
  });
  const shift = element(
    'select',
    { class: 'tablet-shift', 'aria-label': 'Nisannu begins' },
    ...SHIFTS.map(([value, label]) => element('option', { value }, label)),
  );
  const customYear = element('label', {}, 'Year 37 began in spring of ', year, ' BCE');
  const customShift = element('label', {}, 'Nisannu ', shift);
  const anchors = element('input', { type: 'checkbox' });
  const eighth = element('input', { type: 'checkbox' });
  const filter = element(
    'select',
    { class: 'tablet-shift', 'aria-label': 'Evidence' },
    ...(
      [
        ['all', 'All records'],
        ['moon', 'Lunar positions'],
        ['planet', 'Planetary positions'],
        ['lunar six', 'Lunar timings'],
        ['leap', 'Calendar'],
      ] as const
    ).map(([value, label]) => element('option', { value }, label)),
  );
  const dates = element('p', { class: 'famous-intro' });
  const presets = [568, 588].map((bce) => {
    const preset = element(
      'button',
      { type: 'button', class: 'tablet-preset' },
      `${String(bce)} BCE`,
    );
    preset.addEventListener('click', () => {
      anchors.checked = false;
      year.value = String(bce);
      shift.value = '0';
      run();
    });
    return preset;
  });
  const summary = element('p', {
    class: 'tablet-summary',
    'data-testid': 'tablet-summary',
    role: 'status',
  });
  const list = element('ul', { class: 'famous-list tablet-list' });
  const guideButton = element(
    'button',
    { type: 'button', class: 'tablet-preset' },
    'Start here · When was Jerusalem destroyed?',
  );
  guideButton.addEventListener('click', () => {
    dialog.close();
    handlers.guide();
  });
  const dialog = element(
    'dialog',
    { class: 'famous-dialog tablet-dialog', 'aria-labelledby': 'tablet-title' },
    element(
      'header',
      { class: 'famous-header' },
      element('h2', { id: 'tablet-title' }, 'VAT 4956: Nebuchadnezzar’s year 37'),
      close,
    ),
    element('div', { class: 'tablet-controls' }, guideButton),
    element(
      'p',
      { class: 'famous-intro' },
      'Which year fits the diary from Babylon? Choose a spring, then open a record to see the sky. Dates use the Julian calendar. Each night begins at the previous sunset.',
    ),
    element(
      'details',
      { class: 'tablet-notes' },
      element('summary', {}, 'How do these records compare with the 13 lunar sets?'),
      element(
        'p',
        {},
        element(
          'a',
          {
            href: 'https://wol.jw.org/en/wol/d/r1/lp-e/2011810',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'The Watchtower (2011), notes 17–21',
        ),
        ' reports 13 lunar matches for 588/587 BCE. It gives no complete scoring table. This checker tests six Moon positions separately from timings. Counts depend on the chosen rules and are not probabilities.',
      ),
      element(
        'p',
        {},
        element(
          'a',
          {
            href: 'https://www.caeno.org/pdf/F019_Translation.pdf',
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          'Sachs & Hunger, diary −567 (PDF)',
        ),
        ' prints night 9 on line 3 and suggests 8. Try both. On line 8 we test only direction, though the translation gives four cubits. On line 11 the linked translation places Venus below Regulus, while the baseline tests above. For reverse 7′ we take the closest result across nights 7–15.',
      ),
      element(
        'p',
        {},
        'Positions test the stated axis only. Positive values point the way the text says. Δ is computed minus recorded. A fit requires the right direction and a difference within one cubit (2.2°). Timings allow 2 UŠ (8 minutes) or 20%, whichever is larger. These are scoring limits, not measured errors.',
      ),
      element(
        'p',
        {},
        'We use 30 minutes after sunset at dusk, 90 minutes for evening and 30 minutes before sunrise for morning positions. Line 12 pairs Mars and Mercury against a partly restored star name. Line 17 calls the eclipse omitted. We do not count it as an observed position.',
      ),
      element(
        'p',
        {},
        'The diary dates year 37. Connecting it to Jerusalem’s destruction requires separate historical evidence.',
      ),
    ),
    element(
      'div',
      { class: 'tablet-controls' },
      customYear,
      customShift,
      element('span', { class: 'tablet-presets' }, ...presets),
    ),
    element(
      'div',
      { class: 'tablet-controls' },
      element('label', {}, anchors, ' Use the 588 BCE dates in note 17'),
      element('label', {}, eighth, ' Try night 8 instead of 9 on line 3'),
      element('label', {}, 'Evidence ', filter),
    ),
    dates,
    summary,
    list,
  );

  let asked = 0;
  function run(): void {
    const ask = ++asked;
    customYear.hidden = customShift.hidden = anchors.checked;
    const bce = anchors.checked ? 588 : Number(year.value);
    list.replaceChildren();
    dates.textContent = '';
    if (!Number.isInteger(bce) || bce < 540 || bce > 620) {
      summary.textContent = 'Enter a year from 620 to 540 BCE.';
      return;
    }
    const study = investigation(bce, Number(shift.value), {
      anchors: anchors.checked,
      eighth: eighth.checked,
      filter: filter.value,
    });
    const starts = study.candidate.months
      .filter((m) => m.name === 'Nisannu' || m.name === 'Simanu')
      .map((m) => m.name + ' ' + civilDateText(m.start - 1))
      .join(' · ');
    dates.textContent =
      'At sunset · ' +
      starts +
      (anchors.checked
        ? ' · Only these two months are dated in note 17. The leap month is assumed and excluded.'
        : '');
    summary.textContent = 'Computing the sky…';
    handlers
      .sky()
      .then((sky) => {
        if (ask !== asked) return;
        show(bce, study.check(sky), sky);
      })
      .catch((error: unknown) => {
        if (ask !== asked) return;
        summary.textContent = error instanceof Error ? error.message : String(error);
      });
  }

  function show(bce: number, verdicts: readonly Verdict[], sky: TabletSky): void {
    if (verdicts.length === 0) {
      summary.textContent = 'No records of this kind for these dates.';
      return;
    }
    const fitting = verdicts.filter(({ fits }) => fits).length;
    summary.textContent = `${String(fitting)} of ${String(verdicts.length)} records fit ${String(bce)}/${String(bce - 1)} BCE.`;
    list.replaceChildren(
      ...verdicts.map((verdict) => {
        const { observation } = verdict;
        const mark = element(
          'span',
          { class: `tablet-mark ${verdict.fits ? 'fits' : 'misses'}` },
          verdict.fits ? '✓ fits' : '✗ does not fit',
        );
        const when = verdict.date === null ? '' : `${civilDateText(verdict.date)} · `;
        const pick = element(
          'button',
          { type: 'button', class: 'famous-item tablet-item', 'data-record': observation.id },
          element(
            'span',
            { class: 'famous-text' },
            element('span', { class: 'famous-title' }, observation.text),
            element(
              'span',
              { class: 'famous-meta' },
              `${observation.line} · ${when}recorded ${recordedText(verdict)} · computed ${computedText(verdict)} · ${reasonText(verdict)} · `,
              mark,
            ),
          ),
        );
        pick.disabled = verdict.date === null || observation.kind === 'leap';
        pick.addEventListener('click', () => {
          dialog.close();
          handlers.go(verdict);
        });
        const row = element('li', {}, pick);
        if (
          observation.id === 'I-9-moon' &&
          observation.kind === 'position' &&
          verdict.date !== null
        ) {
          row.append(
            lineThree(sky, verdict.date, observation.reference, (sample) => {
              dialog.close();
              handlers.go(verdict, sample);
            }),
          );
        }
        if (
          observation.kind === 'position' &&
          verdict.date !== null &&
          observation.days[0] === observation.days[1]
        ) {
          const evening = verdict.date - (observation.watch === 'morning' ? 1 : 0);
          row.append(sensitivityPanel(sky, observation, evening));
        }
        return row;
      }),
    );
  }

  function open(): void {
    dialog.showModal();
    if (asked === 0) run();
  }
  button.addEventListener('click', open);
  anchors.addEventListener('change', run);
  eighth.addEventListener('change', run);
  filter.addEventListener('change', run);
  year.addEventListener('change', run);
  shift.addEventListener('change', run);
  close.addEventListener('click', () => {
    dialog.close();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  return {
    button,
    dialog,
    open,
    openStudy(may) {
      anchors.checked = may;
      year.value = may ? '588' : '568';
      shift.value = '0';
      eighth.checked = false;
      filter.value = may ? 'moon' : 'all';
      guideButton.hidden = true;
      dialog.addEventListener(
        'close',
        () => {
          guideButton.hidden = false;
        },
        { once: true },
      );
      dialog.showModal();
      dialog.scrollTop = 0;
      run();
    },
  };
}
