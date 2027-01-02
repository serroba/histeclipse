// @vitest-environment happy-dom
import { expect, it, vi } from 'vitest';
import data from '../../../public/data/spacecraft.json';
import { gcatJd, loadSpacecraft } from '../../data/spacecraft';
import { defaultViewState, momentJulianDay, type ViewState } from '../../state/viewState';
import type { MarkerCardContent, RelatedStep } from '../../ui/markerCard';
import { thingStory } from '../../ui/told/thingStory';
import type { Timeline } from '../part';
import { moonInvestigations } from './moonInvestigations';
import { surveyorStory } from './surveyorStory';

const { craft } = await loadSpacecraft('spacecraft.json', () =>
  Promise.resolve(new Response(JSON.stringify(data))),
);

function visit(id: string, clock = true) {
  const selected = craft.find((entry) => entry.id === id);
  if (!selected) throw new Error(id);
  const back = vi.fn();
  const notify = vi.fn();
  const close = vi.fn();
  const moonAt = vi.fn(() => [385000, 0, 0] as number[] | null);
  let state = defaultViewState(new Date('2005-10-20T06:00Z'));
  const start = state;
  const spacecraftStory: NonNullable<Timeline['spacecraftStory']> = (dates, changed) => {
    if (!clock) return;
    expect(dates).toHaveLength(5);
    expect(dates[2]).toBe(gcatJd('1969-11-20'));
    let index = 0;
    return {
      seek(i) {
        expect(refresh()).toBe(true);
        index = i;
        changed(i, false);
      },
      play() {
        changed(index, true);
      },
      pause() {
        changed(index, false);
      },
      close,
    };
  };
  const moon = moonInvestigations({
    timeline: { spacecraftStory },
    notify,
    change(update: (s: ViewState) => ViewState) {
      state = update(state);
    },
    ephemerides: { moonAt },
  } as unknown as Parameters<typeof moonInvestigations>[0]);
  const refresh = () => moon.update(state, momentJulianDay(state.time) + 0.0007);
  refresh();
  let card: MarkerCardContent | undefined;
  const steps = moon.ways(
    selected,
    craft,
    (next) => {
      card = next;
    },
    back,
  );
  const go = (name: string) => {
    const step: RelatedStep | undefined = (card?.related ?? steps).find(
      (item) => item.label === name,
    );
    if (!step) throw new Error(name);
    step.run();
  };
  const guide = () => card?.guide?.[0];
  const click = (name: string) => {
    const button = Array.from(guide()?.querySelectorAll('button') ?? []).find(
      (item) => item.textContent === name,
    );
    if (!button) throw new Error(name);
    button.click();
  };
  return {
    go,
    back,
    guide,
    click,
    close,
    notify,
    moon,
    refresh,
    moonAt,
    card: () => card,
    start,
    current: () => state,
    advance: () => {
      state = defaultViewState(new Date('2005-10-21T06:00Z'));
      refresh();
    },
  };
}

it('keeps all three Eagle actions in sight and opens the independent observation', () => {
  const { go, guide, card } = visit('D00274');
  go('See landing evidence');
  const page = card();
  if (!page) throw new Error('Missing card');
  const { body } = thingStory(page, { inSight: 1, drawn: null, open: false });
  expect(
    body.flatMap((row) => Array.from(row.querySelectorAll('button'), (b) => b.textContent)),
  ).toEqual(['View orbital photo', 'Who tracked Eagle?', 'Try laser ranging']);
  go('Who tracked Eagle?');
  expect(guide()?.querySelector('summary')?.textContent).toContain('chart');
});

it.each(['D00150', 'D00293'])(
  'visits five chapters from %s and releases the clock on return',
  (id) => {
    const { go, click, card, refresh, close, back, current, start, moon } = visit(id);
    go('See landing evidence');
    go('Follow 1967–2009');
    expect(refresh()).toBe(true);
    const text = () => card()?.guide?.[1]?.textContent;
    expect(text()).toContain('1967');
    click('Next');
    click('Play');
    click('Pause');
    expect(text()).toContain('Intrepid');
    click('Previous');
    for (const chapter of ['Intrepid', 'On foot', 'Back on Earth', 'Published']) {
      click('Next');
      expect(text()).toContain(chapter);
    }
    click('Replay');
    go(id === 'D00150' ? 'Back to Surveyor 3' : 'Back to Intrepid');
    moon.leave();
    expect(back).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(current().time).toBe(start.time);
    expect(refresh()).toBe(false);
  },
);

it('leaves the dated records usable without a player or with an incomplete catalogue', () => {
  const { go, notify, card } = visit('D00293', false);
  go('See landing evidence');
  go('Follow 1967–2009');
  expect(notify).toHaveBeenCalledOnce();
  go('Two landers, one crater');
  expect(card()?.title).toContain('crater');
  expect(surveyorStory({} as Timeline, [])).toBeUndefined();
});

it('leaves an unrelated new date in place when another craft takes over', () => {
  const { go, moon, advance, current, start, close } = visit('D00293');
  go('See landing evidence');
  go('Follow 1967–2009');
  advance();
  moon.leave();
  expect(close).toHaveBeenCalledOnce();
  expect(current().time).not.toEqual(start.time);
});

it.each(['D00342', 'D00482', 'D00348'])(
  'updates the range on date changes for %s and retries a missing position',
  (id) => {
    const { go, guide, advance, moonAt, refresh } = visit(id);
    if (id === 'D00348') go('See landing evidence');
    go('Try laser ranging');
    expect(guide()?.textContent).toContain('20 October');
    refresh();
    expect(moonAt).toHaveBeenCalledOnce();
    moonAt.mockReturnValueOnce(null);
    advance();
    expect(guide()?.textContent).toContain('unavailable');
    refresh();
    expect(guide()?.textContent).toContain('21 October');
  },
);

it('opens the sample on Challenger and offers physics from other crewed sites', () => {
  const sample = visit('D00464');
  sample.go('See landing evidence');
  sample.go('Follow the orange soil');
  expect(sample.guide()?.textContent).toContain('74220');
  sample.go('Back to Challenger');
  expect(sample.back).toHaveBeenCalledOnce();
  const lab = visit('D00442');
  lab.go('Try Moon physics');
  expect(lab.guide()?.querySelectorAll('option')).toHaveLength(5);
});
