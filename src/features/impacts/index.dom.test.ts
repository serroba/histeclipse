// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';

import impactsFile from '../../../public/data/impacts.json';
import impactPictures from '../../../public/data/impact-pictures.json';
import { loadPictures } from '../../data/pictures';
import { defaultViewState, withLayer, type ViewState } from '../../state/viewState';
import type { DeepChipView } from '../../ui/deepChips';
import type { MarkerCardContent } from '../../ui/markerCard';
import type { Thing } from '../../ui/told/things';
import { RESTING, type Capability, type FeatureContext, type FeatureInstance } from '../feature';
import { createOwnTime } from '../ownTime';
import { impactsFeature } from '.';

const off = defaultViewState(new Date('2026-01-01T00:00:00Z'));
const on: ViewState = { ...off, layers: withLayer(off.layers, 'impacts', true) };
/** Just after Chicxulub (66.04 Ma), on the span of the elevation maps. */
const cretaceous: ViewState = { ...on, ma: 66, deepScale: 'all' };
const JD = 2451545;

// Whatever a test laid over the page, the clock or the offer, goes with it. A clock still playing
// is closed first, so no wait of its asks for a frame once the page has gone (#1762).
afterEach(() => {
  for (const close of document.querySelectorAll<HTMLButtonElement>('.strike-clock-close'))
    close.click();
  document.body.replaceChildren();
});
const CHICXULUB = '26';

/** A context that records what the feature asks of the app (#380): no globe, no page. */
/** The craters' photos (#1088): Chicxulub's, by its id. */
const PICTURES = {
  schemaVersion: 1,
  credit: 'Wikipedia and Wikimedia Commons',
  made: '2026-11-22',
  pictures: {
    [CHICXULUB]: {
      page: 'https://en.wikipedia.org/wiki/Chicxulub_crater',
      image: {
        src: 'https://upload.wikimedia.org/thumb/320px-Chicxulub.jpg',
        width: 320,
        height: 240,
        artist: 'NASA',
        licence: 'Public domain',
        licenceUrl: null,
        filePage: 'https://commons.wikimedia.org/wiki/File:Chicxulub.jpg',
      },
    },
  },
};

function fakeContext(
  options: {
    readonly failing?: boolean;
    readonly noPictures?: boolean;
    readonly pace?: 'slow' | 'normal' | 'fast';
  } = {},
) {
  const refresh = vi.fn();
  const notify = vi.fn();
  const update = vi.fn();
  // What the corner of the view tells of, and whether it does now.
  const show = vi.fn();
  let told = false;
  const tell = (_by: string, thing: Thing | null): void => {
    told = thing !== null;
    if (thing !== null && 'card' in thing) show(thing.card);
  };
  const setCamera = vi.fn();
  const goTo = vi.fn();
  const hold = vi.fn(() => true);
  const resume = vi.fn();
  const pace = options.pace ?? 'normal';
  const playing = {
    moveTo: vi.fn(),
    held: () => false,
    hold: vi.fn(),
    step: vi.fn(),
    playing: () => true,
    at: vi.fn(),
    end: vi.fn(),
  };
  const strikes = {
    playImpact: vi.fn(() => playing),
    flyTo: vi.fn(),
    setInsets: vi.fn(),
    zoomTo: vi.fn(),
    on: document.createElement('div'),
  };
  const timeline = {
    travelling: vi.fn(() => false),
    playing: vi.fn(() => false),
    paused: vi.fn(() => false),
    oldest: () => 540,
  };
  let view: ViewState = on;
  const change = vi.fn((next: (state: ViewState) => ViewState) => {
    view = next(view);
  });
  const fetchJson = vi.fn((url: string) => {
    const photos = url.endsWith('impact-pictures.json');
    if (options.failing === true || (photos && options.noPictures === true))
      return Promise.reject(new Error('offline'));
    return Promise.resolve(new Response(JSON.stringify(photos ? PICTURES : impactsFile)));
  });
  const lent = {
    base: '/',
    fetchJson,
    notify,
    refresh,
    change,
    globe: { addLayer: () => ({ update }) },
    cards: { tell },
    camera: { setCamera },
    timeline,
    deepTime: { goTo, hold, resume, pace: () => pace },
    strikes,
    overPage: {
      add: (element: HTMLElement) => {
        document.body.append(element);
      },
    },
  } as unknown as FeatureContext<Capability>;
  // The clock is the shared one, as `mountFeatures` makes it (#1191).
  const context = { ...lent, ownTime: createOwnTime(lent, lent) };
  return {
    context,
    refresh,
    notify,
    fetchJson,
    update,
    show,
    told: () => told,
    setCamera,
    goTo,
    hold,
    resume,
    strikes,
    playing,
    timeline,
    change,
    view: () => view,
    setView: (next: ViewState) => {
      view = next;
    },
  };
}

/** The feature mounted and shown `state`, the craters in. */
async function loaded(state: ViewState, options: Parameters<typeof fakeContext>[0] = {}) {
  const fake = fakeContext(options);
  const shown = impactsFeature.mount(fake.context, fake.context);
  shown.show?.(state, JD);
  await vi.waitFor(() => {
    expect(fake.refresh).toHaveBeenCalledTimes(1);
  });
  shown.show?.(state, JD);
  return { ...fake, shown };
}

const moment = (state: ViewState) => ({ ma: state.ma ?? 0, scale: state.deepScale });

/** The feature's chip in deep time's bar at `state`. */
function chipOf(shown: FeatureInstance, state: ViewState): DeepChipView {
  const chip = shown.deep?.(state, moment(state)) ?? null;
  if (chip === null) throw new Error('no chip');
  return chip;
}

describe('the impact craters as a feature', () => {
  it('names what it asks for, picks craters, and puts its chip after the others', () => {
    expect(impactsFeature.needs).toEqual([
      'cards',
      'camera',
      'timeline',
      'deepTime',
      'strikes',
      'ownTime',
    ]);
    expect(impactsFeature.picks).toBe('impact');
    expect(impactsFeature.deepChip).toMatchObject({ label: 'Impacts', why: 'impacts' });
    expect(impactsFeature.deepChipOrder).toBe(1);
    // While on, where the view is too: close to the ground, its every move.
    const near = { ...on, camera: { ...on.camera, distance: 1.1 } };
    expect(impactsFeature.watches(near)).toEqual([
      on.layers,
      on.mode,
      on.ma,
      on.deepScale,
      on.focus,
      on.dated,
      near.camera,
    ]);
    expect(impactsFeature.watches({ ...near, layers: off.layers }).at(-1)).toBeNull();
  });

  it('draws nothing again as the view alone moves over what is marked', async () => {
    const { shown, update } = await loaded(on);
    const drawn = update.mock.calls.length;
    const over = { ...on, camera: { ...on.camera, distance: 2 } };
    shown.show?.(over, JD);
    expect(update).toHaveBeenCalledTimes(drawn);
    // The years moved on with it: drawn.
    shown.show?.({ ...over, ma: 66, deepScale: 'all', camera: on.camera }, JD);
    expect(update).toHaveBeenCalledTimes(drawn + 1);
  });

  it('draws and says nothing while its layer is off, and rests while travelling through the years', () => {
    const { context, update, fetchJson, timeline } = fakeContext();
    const shown = impactsFeature.mount(context, context);
    shown.show?.(off, JD);
    expect(shown.said?.()).toBeNull();
    timeline.travelling.mockReturnValue(true);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe(RESTING);
    expect(update).toHaveBeenLastCalledWith(null);
    expect(fetchJson).not.toHaveBeenCalled();
  });

  it('says it is loading, once, then marks the craters there are today', async () => {
    const { context, refresh, fetchJson, update } = fakeContext();
    const shown = impactsFeature.mount(context, context);
    shown.show?.(on, JD);
    shown.show?.(on, JD);
    expect(shown.said?.()).toBe('Loading the impact craters…');
    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(fetchJson).toHaveBeenCalledWith('/data/impacts.json');
    await vi.waitFor(() => {
      expect(refresh).toHaveBeenCalledTimes(1);
    });
    shown.show?.(on, JD);
    expect((update.mock.lastCall?.[0] as readonly unknown[]).length).toBeGreaterThan(100);
    expect(shown.said?.()).toMatch(/\d+/);
  });

  it('gives its chip in deep time, with the choice of which impacts to show', async () => {
    const { shown, refresh } = await loaded(cretaceous);
    expect(shown.deep?.(cretaceous, null)).toBeNull();
    const chip = chipOf(shown, cretaceous);
    expect(chip).toMatchObject({ offered: true, on: true });
    // In deep time the Layers panel says nothing: the chip does.
    expect(shown.said?.()).toBeNull();
    const [choice] = chip.note ?? [];
    if (typeof choice !== 'object' || !('choose' in choice)) throw new Error('no choice');
    expect(choice.choose.value).toBe('around');
    choice.choose.pick('struck');
    expect(refresh).toHaveBeenCalledTimes(2);
    const again = chipOf(shown, cretaceous);
    const [next] = again.note ?? [];
    if (typeof next !== 'object' || !('choose' in next)) throw new Error('no choice');
    expect(next.choose.value).toBe('struck');
  });

  it('says its chip is loading until the craters are in, and is not offered on the eons', () => {
    const { context } = fakeContext();
    const shown = impactsFeature.mount(context, context);
    const chip = chipOf(shown, cretaceous);
    expect(JSON.stringify(chip.note)).toContain('Impacts: loading…');
    const eons: ViewState = { ...on, ma: 3000, deepScale: 'eons' };
    expect(shown.deep?.(eons, moment(eons))).toMatchObject({ offered: false, on: false });
  });

  it('strikes a crater as deep time plays past it, and writes that it did', async () => {
    const { shown, timeline, strikes } = await loaded({ ...cretaceous, ma: 67 });
    timeline.playing.mockReturnValue(true);
    const facing: ViewState = {
      ...cretaceous,
      camera: { ...cretaceous.camera, target: { latitude: 21, longitude: -89 } },
    };
    shown.show?.({ ...facing, ma: 67 }, JD);
    shown.show?.({ ...facing, ma: 65.5 }, JD);
    expect(strikes.playImpact).toHaveBeenCalled();
    expect(strikes.on.dataset['strikes']).toContain('Chicxulub');
    // As time runs on while it plays, the strike follows its crater on the plates.
    shown.show?.({ ...facing, ma: 40 }, JD);
    const struck = strikes.playImpact.mock.results.at(-1)?.value as {
      readonly moveTo: ReturnType<typeof vi.fn>;
      readonly hold: ReturnType<typeof vi.fn>;
    };
    expect(struck.moveTo).toHaveBeenCalled();
    // The reader pauses deep time: the strike holds still with it (#807).
    timeline.playing.mockReturnValue(false);
    timeline.paused.mockReturnValue(true);
    shown.show?.({ ...facing, ma: 40 }, JD);
    expect(struck.hold).toHaveBeenCalledWith(true);
  });

  it('at Slow, holds deep time at Chicxulub and opens its clock, resuming when closed (#1174)', async () => {
    const { shown, timeline, strikes, hold, resume, view, setView } = await loaded(
      { ...cretaceous, ma: 67 },
      { pace: 'slow' },
    );
    timeline.playing.mockReturnValue(true);
    const facing: ViewState = {
      ...cretaceous,
      camera: { ...cretaceous.camera, target: { latitude: 21, longitude: -89 } },
    };
    shown.show?.({ ...facing, ma: 67 }, JD);
    // Deep time has moved on a frame since it struck: it is held at the strike.
    setView({ ...facing, ma: 65.4 });
    shown.show?.({ ...facing, ma: 65.5 }, JD);
    expect(hold).toHaveBeenCalledTimes(1);
    expect(view().ma).toBe(65.5);
    expect(strikes.playImpact).toHaveBeenCalledWith(expect.objectContaining({ driven: true }));
    expect(document.querySelector<HTMLElement>('.strike-clock')?.hidden).toBe(false);
    document.querySelector<HTMLButtonElement>('.strike-clock-close')?.click();
    expect(resume).toHaveBeenCalledTimes(1);
    document.body.replaceChildren();
  });

  it('faster, strikes Chicxulub as the others, and offers its clock for a while (#1174)', async () => {
    const { shown, timeline, strikes, hold } = await loaded({ ...cretaceous, ma: 67 });
    timeline.playing.mockReturnValue(true);
    const facing: ViewState = {
      ...cretaceous,
      camera: { ...cretaceous.camera, target: { latitude: 21, longitude: -89 } },
    };
    shown.show?.({ ...facing, ma: 67 }, JD);
    shown.show?.({ ...facing, ma: 65.5 }, JD);
    expect(hold).not.toHaveBeenCalled();
    expect(strikes.playImpact).toHaveBeenCalledWith(expect.not.objectContaining({ driven: true }));
    const offer = document.querySelector<HTMLButtonElement>('.strike-offer');
    expect(offer?.textContent).toBe('Watch Chicxulub in its own time');
    offer?.click();
    expect(hold).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.strike-offer')).toBeNull();
    expect(document.querySelector<HTMLElement>('.strike-clock')?.hidden).toBe(false);
    document.body.replaceChildren();
  });

  it('flies to a crater tapped, as near as its size asks, and tells of it with the way to when it struck', async () => {
    const { shown, show, goTo, setCamera, strikes, told } = await loaded(on);
    shown.pick?.('no-such');
    expect(show).not.toHaveBeenCalled();
    shown.pick?.(CHICXULUB);
    expect(setCamera).toHaveBeenCalledExactlyOnceWith({
      target: expect.objectContaining({ latitude: expect.closeTo(21.4, 0) as unknown }) as unknown,
      distance: 1.09,
    });
    const card = show.mock.lastCall?.[0] as MarkerCardContent;
    expect(card.title).toContain('Chicxulub');
    expect(card.facts[0]).toEqual(['What', expect.stringMatching(/^Impact crater, .+ 180 km/)]);
    // How it was dated (#1485), then the way to when it struck.
    expect(card.related).toHaveLength(2);
    card.related?.[1]?.run();
    expect(goTo).toHaveBeenCalledWith(expect.any(Number), 'impacts', expect.any(Object));
    // From far enough to see the Earth of then, its story put away.
    expect(strikes.zoomTo).toHaveBeenCalledWith(2.6);
    expect(told()).toBe(false);
  });

  it('goes less near to one in deep time, whose maps are coarser', async () => {
    const { shown, setCamera, setView } = await loaded(cretaceous);
    setView(cretaceous);
    shown.pick?.(CHICXULUB);
    expect(setCamera).toHaveBeenCalledWith(expect.objectContaining({ distance: 1.25 }));
  });

  it('Given Chicxulub, Then its card says it was dated by argon–argon, with the paper its age comes from (#1485)', async () => {
    const { shown, show } = await loaded(on);
    shown.pick?.(CHICXULUB);
    const card = show.mock.lastCall?.[0] as MarkerCardContent;
    const step = card.related?.[0];
    expect(step?.label).toBe('How was this dated? Argon–argon');
    step?.run();
    const method = show.mock.lastCall?.[0] as MarkerCardContent;
    expect(method.title).toBe('How was this dated? Argon–argon');
    expect(method.links[0]).toEqual({
      label: 'Renne et al. 2013, Science 339',
      href: 'https://doi.org/10.1126/science.1230492',
    });
    // Its photo coming now leaves the method's card open; back, the crater's has it.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect((show.mock.lastCall?.[0] as MarkerCardContent).title).toBe(method.title);
    method.related?.at(-1)?.run();
    const back = show.mock.lastCall?.[0] as MarkerCardContent;
    expect(back.title).toBe(card.title);
    expect(back.image).toBeDefined();
  });

  it('Given argon–argon picked from Chicxulub’s method card, Then only the craters it dated show, said so, with every crater again (#1485)', async () => {
    const { shown, show, told, update, view, setView } = await loaded(on);
    shown.pick?.(CHICXULUB);
    (show.mock.lastCall?.[0] as MarkerCardContent).related?.[0]?.run();
    const only = (show.mock.lastCall?.[0] as MarkerCardContent).related?.[0];
    expect(only?.label).toBe('Show only what Argon–argon dated');
    only?.run();
    expect(view().dated).toBe('ar-ar');
    // Seen from above, among the others it dated.
    expect(told()).toBe(false);
    expect(view().camera.distance).toBeGreaterThan(3);
    // Today: five craters, and the line under the layer.
    shown.show?.(view(), JD);
    const today = update.mock.lastCall?.[0] as readonly { impact: { name: string } }[];
    expect(today.map((mark) => mark.impact.name)).toContain('Chicxulub');
    expect(today).toHaveLength(5);
    expect(shown.said?.()).toMatch(/Only the craters dated by Argon–argon: 5 in all\.$/);
    // In deep time, the chip says so, with the way back.
    const deep = { ...cretaceous, dated: 'ar-ar' as const };
    const chip = chipOf(shown, deep);
    const every = chip.note?.find(
      (part) => typeof part === 'object' && 'run' in part && part.text === 'Show every crater',
    );
    expect(chip.note).toContain(' Only the craters dated by Argon–argon: 5 in all. ');
    // From the Layers panel too, and so every crater again.
    setView(view());
    expect(shown.action?.()?.label).toBe('Show every crater again');
    if (typeof every !== 'object' || !('run' in every)) throw new Error('no way back');
    every.run();
    expect(view().dated).toBeNull();
  });

  it('shows a crater’s photo and its page once they come, while it is told of (#1088)', async () => {
    const { shown, show } = await loaded(on);
    shown.pick?.(CHICXULUB);
    await vi.waitFor(() => {
      expect(show).toHaveBeenCalledTimes(2);
    });
    const card = show.mock.lastCall?.[0] as {
      readonly image: { readonly credit: string };
      readonly links: readonly { readonly label: string }[];
    };
    expect(card.image.credit).toBe('Picture: NASA, Public domain, via Wikimedia Commons.');
    expect(card.links.map((link) => link.label)).toContain('Wikipedia');
    // Loaded once: the next card has its photo at once.
    shown.pick?.(CHICXULUB);
    expect(show).toHaveBeenCalledTimes(3);
    expect((show.mock.lastCall?.[0] as { image?: unknown }).image).toBeDefined();
  });

  it('has photos only for craters there are, each with a free licence (#1088)', async () => {
    const real = await loadPictures('x', () => Promise.resolve(Response.json(impactPictures)));
    const ids = new Set(impactsFile.impacts.map((impact) => String(impact.id)));
    const entries = Object.entries(real.pictures);
    expect(entries.filter(([, entry]) => entry.image !== null).length).toBeGreaterThan(80);
    for (const [id, entry] of entries) {
      expect(ids.has(id)).toBe(true);
      if (entry.image !== null) expect(entry.image.licence).toMatch(/^(CC|Public domain)/);
    }
  });

  it('tells of it no more when the view left it before the photos came (#1088)', async () => {
    const { shown, show, told, fetchJson, view } = await loaded(on);
    shown.pick?.(CHICXULUB);
    shown.show?.(view(), JD);
    expect(told()).toBe(true);
    shown.show?.({ ...view(), camera: { ...view().camera, distance: 3 } }, JD);
    expect(told()).toBe(false);
    await vi.waitFor(() => {
      expect(fetchJson).toHaveBeenCalledTimes(2);
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(show).toHaveBeenCalledTimes(1);
  });

  it('says so when the photos do not load, and asks again when told to (#1088)', async () => {
    const { shown, notify, fetchJson } = await loaded(on, { noPictures: true });
    shown.pick?.(CHICXULUB);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith(
        'Could not load the craters’ photos: offline',
        expect.any(Function),
      );
    });
    shown.pick?.(CHICXULUB);
    expect(fetchJson).toHaveBeenCalledTimes(2);
    (notify.mock.lastCall?.[1] as () => void)();
    expect(fetchJson).toHaveBeenCalledTimes(3);
  });

  it('plays one told of at the plates’ place for it after scrubbing deep time', async () => {
    const { shown, show, strikes, notify, setView } = await loaded(cretaceous);
    setView(cretaceous);
    shown.pick?.(CHICXULUB);
    const card = show.mock.lastCall?.[0] as MarkerCardContent;
    shown.show?.({ ...cretaceous, ma: 1500, deepScale: 'eons' }, JD);
    card.action?.run();
    expect(strikes.flyTo).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledWith('No reconstructed position for Chicxulub at this time.');
    shown.show?.({ ...cretaceous, ma: 5 }, JD);
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      card.action?.run();
      const place = { latitude: 21.49, longitude: expect.closeTo(-88.38, 4) as unknown };
      expect(strikes.flyTo).toHaveBeenCalledWith(place);
      vi.advanceTimersByTime(1000);
      expect(strikes.playImpact).toHaveBeenCalledWith(expect.objectContaining({ place }));
    } finally {
      vi.useRealTimers();
    }
  });

  it('plays a crater told of: back from it, far enough to see the strike, its story put away', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      const { shown, show, told, strikes, view, setView } = await loaded(on);
      shown.pick?.(CHICXULUB);
      const card = show.mock.lastCall?.[0] as { readonly action: { readonly run: () => void } };
      // Gone to the Moon meanwhile: back to Earth.
      setView({ ...on, focus: 'moon' });
      card.action.run();
      expect(told()).toBe(false);
      expect(view().focus).toBe('earth');
      expect(strikes.flyTo).toHaveBeenCalledTimes(1);
      // Chicxulub reached the whole globe: watched from far enough out to see it cross (#1167).
      expect(strikes.zoomTo).toHaveBeenCalledExactlyOnceWith(3.4);
      expect(strikes.playImpact).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1000);
      expect(strikes.playImpact).toHaveBeenCalledTimes(1);
    } finally {
      document.body.replaceChildren();
      vi.useRealTimers();
    }
  });

  it('watches Chicxulub in its own time from its card: the clock drives the strike, and closing ends it (#1173)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      const { shown, show, strikes, playing } = await loaded(on);
      shown.pick?.(CHICXULUB);
      const card = show.mock.lastCall?.[0] as { readonly action: { readonly run: () => void } };
      card.action.run();
      vi.advanceTimersByTime(1000);
      expect(strikes.playImpact).toHaveBeenCalledWith(expect.objectContaining({ driven: true }));
      const panel = document.querySelector<HTMLElement>('.strike-clock');
      expect(panel?.hidden).toBe(false);
      expect(panel?.getAttribute('aria-label')).toBe('Chicxulub, in its own time');
      expect(strikes.on.dataset['strikeClock']).toBe('Chicxulub');
      expect(playing.at).toHaveBeenCalledWith(-10);
      // Played again, the first clock gives way to the next, and its strike ends.
      card.action.run();
      vi.advanceTimersByTime(1000);
      expect(playing.end).toHaveBeenCalledTimes(1);
      expect(document.querySelectorAll('.strike-clock')).toHaveLength(1);
      document.querySelector<HTMLButtonElement>('.strike-clock-close')?.click();
      expect(playing.end).toHaveBeenCalledTimes(2);
      expect(strikes.on.dataset['strikeClock']).toBeUndefined();
    } finally {
      vi.useRealTimers();
      document.body.replaceChildren();
    }
  });

  it('plays a regional crater as the short illustration, with no clock', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    try {
      const { shown, show, strikes } = await loaded(on);
      shown.pick?.('131');
      const card = show.mock.lastCall?.[0] as { readonly action: { readonly run: () => void } };
      card.action.run();
      expect(strikes.zoomTo).toHaveBeenCalledWith(2.2);
      vi.advanceTimersByTime(1000);
      expect(strikes.playImpact).toHaveBeenCalledWith(
        expect.not.objectContaining({ driven: true }),
      );
      expect(document.querySelector('.strike-clock')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers the craters’ paths through time from the Layers panel', () => {
    const { context, view } = fakeContext();
    const shown = impactsFeature.mount(context, context);
    const action = shown.action?.();
    expect(action?.label).toBe('Their paths through time, in 3D');
    action?.run();
    expect(view().craters).toBe('all');
  });

  it('tells the reader when the craters do not load, waits on its chip, and tries again from there (#762)', async () => {
    const { context, notify, fetchJson } = fakeContext({ failing: true });
    const shown = impactsFeature.mount(context, context);
    shown.show?.(on, JD);
    await vi.waitFor(() => {
      expect(notify).toHaveBeenCalledWith('Could not load the impact craters: offline');
    });
    shown.show?.(on, JD);
    expect(fetchJson).toHaveBeenCalledTimes(1);
    expect(shown.said?.()).toBe('Could not load the impact craters.');
    const failed = shown.load?.();
    if (failed?.state !== 'failed') throw new Error('expected a failed load');
    failed.retry();
    expect(fetchJson).toHaveBeenCalledTimes(2);
  });
});
