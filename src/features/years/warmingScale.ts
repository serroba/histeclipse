/**
 * The row under the temperature strip (#2183): the warming levels behind us, how warm it is now,
 * and those ahead, on one scale. A tap on a level shows its map; on now, the latest year measured.
 */

import type { HoloceneTemperature } from '../../data/holoceneTemperature';
import type { WarmingLevels } from '../../data/warmingLevels';
import type { ScenarioId, WarmingLevel } from '../../data/warmingTypes';
import { WARMING_LEVELS } from '../../data/warmingTypes';
import type { LoadOnce } from '../../state/loadOnce';
import type { ViewState } from '../../state/viewState';
import { isAhead } from '../../time/present';
import { element } from '../../ui/dom';
import { celsiusText } from './temperatureStrip';
import {
  aheadLevelText,
  behindText,
  levelsAhead,
  levelsBehind,
  warmthNow,
  type LevelAhead,
} from './warmingMarks';
import './warmingScale.css';

export interface WarmingScaleView {
  readonly data: HoloceneTemperature;
  /** When the paths pass the levels ahead; null until it has loaded. */
  readonly index: WarmingLevels | null;
  readonly picked: ScenarioId;
  /** The level whose map shows, if one does. */
  readonly shown: WarmingLevel | null;
}

export interface WarmingScale {
  readonly root: HTMLElement;
  render(view: WarmingScaleView | null): void;
}

export interface WarmingScaleActions {
  /** Show a measured year. */
  readonly onMeasured: (year: number) => void;
  /** Show a level's map; `year` is when the path picked passes it, null if not by 2100. */
  readonly onLevel: (level: WarmingLevel, year: number | null) => void;
}

/**
 * What the row shows for the view: with Temperature on over the years, where the years shown run
 * on past today, the scale's whole length being what it is for.
 */
export function levelsShown(
  state: Pick<ViewState, 'layers' | 'mode' | 'ma' | 'climate'>,
  records: Pick<LoadOnce<HoloceneTemperature>, 'value'>,
  shown: { readonly last: number },
  crossings: Pick<LoadOnce<WarmingLevels>, 'want' | 'value'>,
): WarmingScaleView | null {
  if (!state.layers.has('temperature') || state.mode !== 'globe' || state.ma !== null) return null;
  const data = records.value();
  if (data === null || !isAhead(shown.last)) return null;
  crossings.want();
  const { scenario: picked, page, level } = state.climate;
  const shownLevel = state.layers.has('futures') && page === 'map' ? level : null;
  return { data, index: crossings.value(), picked, shown: shownLevel };
}

function mark(kind: 'behind' | 'now' | 'ahead', run: () => void) {
  const level = element('strong');
  const when = element('small');
  const root = element('button', { type: 'button', class: `warming-mark is-${kind}` }, level, when);
  root.addEventListener('click', run);
  return {
    root,
    say(name: string, year: string, full: string) {
      level.textContent = name;
      when.textContent = year;
      root.title = full;
      root.setAttribute('aria-label', full);
    },
  };
}

/** The measured side: the levels behind us, and how warm it is now. */
function measuredMarks(onMeasured: (year: number) => void) {
  let from: HoloceneTemperature | null = null;
  let latest: number | null = null;
  const now = mark('now', () => {
    if (latest !== null) onMeasured(latest);
  });
  const root = element('span', { class: 'warming-marks' }, now.root);
  return {
    root,
    draw(data: HoloceneTemperature): void {
      if (data === from) return;
      from = data;
      root.replaceChildren(
        ...levelsBehind(data).map((each) => {
          const made = mark('behind', () => {
            onMeasured(each.since);
          });
          made.say(`${String(each.level)}°`, String(each.since), behindText(each));
          return made.root;
        }),
        now.root,
      );
      const warmth = warmthNow(data);
      latest = warmth?.year ?? null;
      now.root.hidden = warmth === null;
      if (warmth === null) return;
      const celsius = celsiusText(warmth.celsius);
      now.say(
        celsius.replace(' °C', '°'),
        'now',
        `Now: ${celsius} in ${String(warmth.year)}, the latest full year measured (HadCRUT5). One year can run warmer or cooler than the 20-year average the levels ahead are of. Show it on the globe.`,
      );
    },
  };
}

/** The levels ahead, with when the path picked passes each. */
function aheadMarks(onLevel: WarmingScaleActions['onLevel']) {
  let ahead: readonly LevelAhead[] = [];
  let drawn: { index: WarmingLevels | null; picked: ScenarioId } | null = null;
  const yearOf = (level: WarmingLevel): number | null => {
    const years = ahead.find((each) => each.level === level)?.years;
    return (drawn && years?.get(drawn.picked)) ?? null;
  };
  const marks = WARMING_LEVELS.map((level) => ({
    level,
    button: mark('ahead', () => {
      onLevel(level, yearOf(level));
    }),
  }));
  return {
    root: element(
      'span',
      { class: 'warming-marks is-ahead' },
      ...marks.map(({ button }) => button.root),
    ),
    draw({ index, picked, shown }: WarmingScaleView): void {
      for (const { level, button } of marks)
        button.root.setAttribute('aria-pressed', String(level === shown));
      if (drawn?.index === index && drawn.picked === picked) return;
      drawn = { index, picked };
      ahead = index === null ? [] : levelsAhead(index);
      for (const { level, button } of marks) {
        const row = ahead.find((each) => each.level === level);
        const year = yearOf(level);
        const name = `${String(level)}°`;
        if (row === undefined) button.say(name, '', `${name}C. See what it could mean here.`);
        else
          button.say(name, year === null ? '—' : `~${String(year)}`, aheadLevelText(row, picked));
      }
    },
  };
}

export function createWarmingScale({ onMeasured, onLevel }: WarmingScaleActions): WarmingScale {
  const measured = measuredMarks(onMeasured);
  const ahead = aheadMarks(onLevel);
  const root = element(
    'div',
    {
      class: 'warming-scale',
      role: 'group',
      'aria-label': 'Warming above 1850–1900: behind us, now and ahead',
      'data-testid': 'warming-scale',
      hidden: '',
    },
    measured.root,
    ahead.root,
  );
  return {
    root,
    render(view) {
      root.hidden = view === null;
      if (view === null) return;
      measured.draw(view.data);
      ahead.draw(view);
    },
  };
}
