import type { GeoPoint } from '../../core/geo';
import type { ScenarioId } from '../../data/warmingTypes';
import { element } from '../../ui/dom';
import { otherPaths, pathNames, type Replace } from './otherPaths';
import type { PlaceView } from './readings';

/** The paths the crop and catch models were run on. */
const COVERED: readonly ScenarioId[] = ['SSP1-2.6', 'SSP5-8.5'];
const periods = [2020, 2040, 2060, 2080];
type View = Pick<PlaceView, 'point' | 'scenario' | 'year' | 'crops' | 'fisheries'>;

interface Content {
  title: string;
  className: string;
  subject: string;
  controls: HTMLElement[];
  methods: HTMLElement;
}

interface Comparison<T> extends Content {
  source: (view: View) => ((point: GeoPoint) => Promise<T>) | undefined;
  results: (sample: T, start: number, paths: ScenarioId[]) => HTMLElement;
}

function layout(
  content: Content,
  jump: (year: number) => void,
  compare: () => void,
  gaps: HTMLElement,
) {
  const choices = periods.map((start) => {
    const button = element('button', { type: 'button' }, String(start + 10));
    button.onclick = () => {
      jump(start + 10);
    };
    return button;
  });
  const body = element('div', { 'aria-live': 'polite' });
  const switchPaths = element('button', { type: 'button' }, `Compare ${pathNames(COVERED)}`);
  switchPaths.onclick = compare;
  const root = element(
    'details',
    { class: 'period-comparison plan-metric food-plan ' + content.className },
    element('summary', {}, content.title),
    gaps,
    switchPaths,
    ...content.controls,
    element('div', { class: 'climate-row' }, ...choices),
    body,
    content.methods,
  );
  return { root, choices, switchPaths, body };
}

export function foodPlan<T>(
  config: Comparison<T>,
  jump: (year: number) => void,
  compare: () => void,
  replace: Replace,
): {
  root: HTMLDetailsElement;
  update: (view: View, second: ScenarioId | null) => void;
} {
  const gaps = otherPaths(COVERED, replace);
  const { root, choices, switchPaths, body } = layout(config, jump, compare, gaps.root);
  let view: View | undefined;
  let paths: ScenarioId[] = [];
  let active: View | undefined;
  let sample: T | undefined;
  let failed = false;
  function render() {
    if (!root.open || !view) return;
    const load = config.source(view);
    if (!load) return;
    const next = view;
    const start = periods.find((p) => next.year >= p && next.year < p + 20);
    choices.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(periods[i] === start));
    });
    // A path with no estimate is said first, and has no column of dashes.
    const shown = gaps.update(paths);
    switchPaths.hidden = shown.length === paths.length;
    if (start === undefined) {
      body.textContent = 'Choose a year from 2020 to 2099.';
      return;
    }
    if (
      !active ||
      config.source(active) !== load ||
      active.point.latitude !== view.point.latitude ||
      active.point.longitude !== view.point.longitude
    ) {
      active = next;
      sample = undefined;
      failed = false;
      void load(view.point).then(
        (data) => {
          if (active === next) {
            sample = data;
            render();
          }
        },
        () => {
          if (active === next) {
            failed = true;
            render();
          }
        },
      );
    }
    if (sample === undefined) {
      body.textContent = failed
        ? config.subject + ' data unavailable. Reopen to retry.'
        : 'Loading ' + config.title.toLowerCase() + '…';
      return;
    }
    body.replaceChildren(config.results(sample, start, shown));
  }
  root.addEventListener('change', render);
  root.addEventListener('toggle', () => {
    if (failed) active = undefined;
    render();
  });
  return {
    root,
    update(next, second) {
      view = next;
      paths = second ? [next.scenario, second] : [next.scenario];
      root.hidden = !config.source(next);
      render();
    },
  };
}
