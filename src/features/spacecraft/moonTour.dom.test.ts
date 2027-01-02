// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import data from '../../../public/data/spacecraft.json';
import { gcatJd, loadSpacecraft } from '../../data/spacecraft';
import { missions, missionNamed } from '../../data/spacecraftMission';
import { momentAt } from '../../eclipses/describe';
import { parseViewState } from '../../state/url';
import { momentJulianDay, type ViewState } from '../../state/viewState';
import { julianDayNumber } from '../../time/julianDay';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import type { Timeline } from '../part';
import { withMoonTour } from './moonTour';

const { craft } = await loadSpacecraft('spacecraft.json', () =>
  Promise.resolve(new Response(JSON.stringify(data))),
);
const all = missions(craft, gcatJd('2026'));
const record = { craft, missions: all, wheres: { approximate: () => false } };
const photo = vi.hoisted(() => vi.fn<(id: string, request: unknown) => void>());
vi.mock('./apolloViewer', () => ({ openApolloPhoto: photo }));

afterEach(() => {
  history.replaceState(null, '');
  photo.mockClear();
  vi.restoreAllMocks();
});

function setup(mission = 'd00273', catalogue = record) {
  let state = parseViewState(
    'focus=moon&layers=spacecraft&t=1969-07-20T20:17Z&explore=moon-evidence&mission=' + mission,
    new Date(),
  ).state;
  const ordinary = { pick: vi.fn(), show: vi.fn() };
  let card: MarkerCardContent | undefined;
  const setCamera = vi.fn();
  const notify = vi.fn();
  const close = vi.fn();
  const spacecraftStory: NonNullable<Timeline['spacecraftStory']> = (dates, changed) => ({
    seek(i) {
      change((s) => ({ ...s, time: momentAt(julianDayNumber(dates[i] ?? 0)) }));
      changed(i, false);
    },
    play: vi.fn(),
    pause: vi.fn(),
    close,
  });
  const tour = withMoonTour(
    {
      cards: {
        tell(_by: string, thing: Thing | null) {
          card = thing && 'card' in thing ? thing.card : undefined;
        },
      },
      notify,
      change,
      camera: { setCamera },
      timeline: { spacecraftStory },
      ephemerides: { moonAt: () => [385000, 0, 0] },
    } as unknown as Parameters<typeof withMoonTour>[0],
    ordinary,
  );
  function change(update: (s: ViewState) => ViewState) {
    state = update(state);
    tour.show(state, {
      record: catalogue,
      craft: [],
      on: null,
      jdTT: momentJulianDay(state.time) + 0.0007,
      followed: missionNamed(all, state.mission ?? '')?.id ?? null,
    });
  }
  change((s) => s);
  const go = (label: string) => {
    const action = card?.related?.find((item) => item.label === label);
    if (!action) throw new Error('Missing ' + label);
    action.run();
  };
  return {
    go,
    change,
    tour,
    ordinary,
    setCamera,
    notify,
    close,
    card: () => card,
    view: () => state,
  };
}

it('visits all six landings without picking a marker, using the catalogue dates and cameras', () => {
  const { go, card, view, setCamera } = setup();
  const ids = ['D00274', 'D00293', 'D00348', 'D00385', 'D00442', 'D00464'];
  for (const [index, id] of ids.entries()) {
    const lander = craft.find((c) => c.id === id);
    const site = lander?.landing;
    if (lander?.mission === undefined || typeof site?.date !== 'string') throw new Error(id);
    if (index > 0) go('Next · ' + lander.mission);
    expect(card()?.title).toBe(
      String(index + 1) + ' of 6 · ' + lander.mission + ' · ' + lander.name,
    );
    expect(momentJulianDay(view().time)).toBeCloseTo(gcatJd(site.date), 7);
    if (index > 0)
      expect(setCamera).toHaveBeenLastCalledWith({
        target: { latitude: site.lat, longitude: site.lon },
        distance: 1.8,
      });
    expect(photo).not.toHaveBeenCalled();
  }
  go('How it fits');
  expect(card()?.facts[0]?.[1]).toContain('Robots');
  go('Start again');
  expect(card()?.title).toContain('1 of 6');
  go('Leave tour');
  expect(card()).toBeUndefined();
  expect(view().explore).toBe('moon-landings');
});

it('compares both photos on request and restores the Apollo 12 stop after borrowing the player', () => {
  const { go, view, card, close } = setup();
  go('Next · Apollo 12');
  const before = view();
  go('Compare photos');
  go('Surface photo');
  go('Orbital photo');
  expect(photo.mock.calls.map((call) => call[0])).toEqual(['surveyor', 'apollo-12']);
  go('Back to stop 2');
  go('Follow 1967–2009');
  expect(view().mission).toBeNull();
  expect(card()?.guide?.[1]?.textContent).toContain('1967');
  go('Back to stop 2');
  expect(view()).toEqual(before);
  expect(close).toHaveBeenCalledWith(true);
  go('Previous · Apollo 11');
  expect(card()?.title).toContain('Eagle');
});

it.each([
  ['D00274', 1, 'Who tracked Eagle?', 'chart'],
  ['D00348', 3, 'Try laser ranging', 'Apollo 14'],
  ['D00385', 4, 'Compare skylines', 'skyline'],
  ['D00442', 5, 'Try Moon physics', 'Aperture'],
  ['D00464', 6, 'Follow the orange soil', '74220'],
] as const)('opens the activity on a shared link to %s', (id, no, label, words) => {
  const { go, card, change } = setup(id.toLowerCase());
  const stop = card();
  go(label);
  const detail = card();
  change((s) => ({ ...s }));
  expect(card()).toBe(detail);
  expect(detail?.guide?.[0]?.textContent).toContain(words);
  go('Back to stop ' + String(no));
  expect(card()?.title).toEqual(stop?.title);
});

it('uses browser Back only for a visit with a known return, and hands later picks to the ordinary teller', () => {
  history.replaceState({ moonTourReturn: true }, '');
  const back = vi.spyOn(history, 'back').mockImplementation(() => undefined);
  const { tour, ordinary, card, go, change } = setup();
  tour.pick('D00274');
  expect(card()?.title).toContain('from orbit');
  go('Back to Eagle');
  go('Back to starting view');
  expect(back).toHaveBeenCalledOnce();
  change((s) => ({ ...s, explore: null }));
  expect(card()).toBeUndefined();
  tour.pick('D00274');
  expect(ordinary.pick).toHaveBeenCalledWith('D00274');
});

it('keeps the current stop if the next landing is missing', () => {
  const { card, go, notify } = setup('d00273', {
    ...record,
    craft: craft.filter((c) => c.id !== 'D00293'),
  });
  go('Next · Apollo 12');
  expect(card()?.title).toContain('Eagle');
  expect(notify).toHaveBeenCalledOnce();
});
