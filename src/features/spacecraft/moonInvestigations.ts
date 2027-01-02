import type { Craft } from '../../data/spacecraft';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { julianDayNumber } from '../../time/julianDay';
import { element } from '../../ui/dom';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import type { FeatureContext } from '../feature';
import { apolloEvidence } from './apolloEvidence';
import { openApolloPhoto } from './apolloViewer';
import { lunarRanging } from './lunarRanging';
import { lunarSample } from './lunarSample';
import { moonPhysics } from './moonPhysics';
import { surveyorStory } from './surveyorStory';
import type { SpacecraftNeeds } from './views';
import './moonInvestigations.css';

interface Moment {
  state: ViewState;
  jdTT: number;
}
type Show = (card: MarkerCardContent) => void;
type Context = FeatureContext<SpacecraftNeeds>;

type Activities = Record<'range' | 'story' | 'soil' | 'physics' | 'telescope', RelatedStep>;
interface Investigations {
  activities(id: string, catalogue: readonly Craft[], show: Show, back: RelatedStep): Activities;
  ways(craft: Craft, catalogue: readonly Craft[], show: Show, back: () => void): RelatedStep[];
  leave(restore?: boolean): void;
  update(state: ViewState, jdTT: number): boolean;
}
interface Reading {
  start?: () => void;
  update?: (moment: Moment) => void;
  close?: (restore: boolean) => void;
}
type Guide = (title: string, content: HTMLElement[]) => void;

function rangeGuide(context: Context, id: string, now: Moment, guide: Guide): Reading {
  const host = element('div', {});
  let measured: number | undefined;
  const update = ({ state, jdTT }: Moment) => {
    if (measured === jdTT) return;
    const moon = context.ephemerides.moonAt(julianDayNumber(jdTT));
    if (moon) measured = jdTT;
    host.replaceChildren(
      moon
        ? lunarRanging(id, momentJulianDay(state.time), { jdTT, moon })
        : 'The Moon’s position is unavailable at this date.',
    );
  };
  update(now);
  guide('Lunar laser ranging', [host]);
  return { update };
}

function follow(
  context: Context,
  catalogue: readonly Craft[],
  now: Moment,
  guide: Guide,
): Reading | undefined {
  const { time, mission, selection } = now.state;
  const story = surveyorStory(context.timeline, catalogue);
  if (!story) {
    context.notify('The spacecraft clock is unavailable. Read the dated records instead.');
    return;
  }
  return {
    start() {
      context.change((state) => ({ ...state, mission: null, selection: null }));
      story.clock.seek(0);
      guide('Surveyor 3 · 1967–2009', story.guide);
    },
    close(restore) {
      if (restore) context.change((state) => ({ ...state, time, mission, selection }));
      story.clock.close(restore);
    },
  };
}

function physics(guide: Guide, first: 'exposure' | 'telescope' = 'exposure'): RelatedStep {
  return {
    label: 'Try Moon physics',
    explain: '',
    run() {
      guide('Moon physics · Simulation', [moonPhysics(first)]);
    },
  };
}

function markerWays(
  context: Context,
  activities: Investigations['activities'],
  craft: Craft,
  catalogue: readonly Craft[],
  show: Show,
  back: () => void,
): RelatedStep[] {
  const { id, name } = craft;
  if (craft.landing?.world !== 'Luna') return [];
  const actions = activities(id, catalogue, show, {
    label: 'Back to ' + name,
    explain: '',
    back: true,
    run: back,
  });
  if (id === 'D00342' || id === 'D00482') return [actions.range];
  const extra: RelatedStep[] = [];
  if (id === 'D00274' || id === 'D00348' || id === 'D00385') extra.push(actions.range);
  if (id === 'D00464') extra.push(actions.soil);
  if (id === 'D00150' || id === 'D00293') extra.push(actions.story);
  const steps = apolloEvidence(craft, show, back, {
    extra,
    photo: (site) => {
      openApolloPhoto(site, context.fetchJson);
    },
  });
  if (steps.length && id !== 'D00150') steps.push(actions.physics);
  return steps;
}

/** Date-sensitive guides belong to one picked craft. Release the player on every exit. */
export function moonInvestigations(context: Context): Investigations {
  let now: Moment | undefined;
  let reading: Reading | undefined;
  function leave(restore = false) {
    const before = reading;
    reading = undefined;
    before?.close?.(restore);
  }

  function activities(
    id: string,
    catalogue: readonly Craft[],
    show: Show,
    back: RelatedStep,
  ): Activities {
    function guide(title: string, content: HTMLElement[]) {
      show({
        title,
        guide: content,
        facts: [],
        links: [],
        related: [
          {
            ...back,
            run() {
              leave(true);
              back.run();
            },
          },
        ],
      });
    }
    return {
      range: {
        label: 'Try laser ranging',
        explain: '',
        run() {
          if (now) reading = rangeGuide(context, id, now, guide);
        },
      },
      story: {
        label: 'Follow 1967–2009',
        explain: '',
        run() {
          if (!now) return;
          // Seeking can redraw the layer immediately, before Intrepid existed.
          reading = follow(context, catalogue, now, guide);
          reading?.start?.();
        },
      },
      soil: {
        label: 'Follow the orange soil',
        explain: '',
        run() {
          guide('Apollo 17 · Orange soil 74220', [lunarSample()]);
        },
      },
      physics: physics(guide),
      telescope: physics(guide, 'telescope'),
    };
  }

  return {
    activities,
    ways(craft, catalogue, show, back) {
      return markerWays(context, activities, craft, catalogue, show, back);
    },
    leave,
    update(state: ViewState, jdTT: number) {
      now = { state, jdTT };
      reading?.update?.(now);
      return reading !== undefined;
    },
  };
}
