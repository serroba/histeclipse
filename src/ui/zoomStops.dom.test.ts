// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';

import {
  createZoomStops,
  mostCrowded,
  readingPlace,
  spreadTops,
  type PlacedStop,
} from './zoomStops';

const STOPS: PlacedStop[] = [
  { distance: 3, label: 'Earth', title: 'The whole Earth', at: 0.05 },
  { distance: 150, label: 'Moon', title: 'Earth and the Moon’s orbit', at: 0.45 },
  { distance: 60_000, label: 'Planets', title: 'The inner planets, around the Sun', at: 0.86 },
  { distance: 300_000, label: 'Saturn', title: 'Out to Saturn', at: 0.99 },
];

describe('spreading the stops’ labels (#980)', () => {
  it('Given two closer than a label, Then they are spread apart, within the track', () => {
    // A 200-px track: Planets at 172, Saturn at 198, 26 px apart.
    expect(spreadTops([10, 90, 172, 198], 28, 200)).toEqual([10, 90, 172, 200]);
    expect(spreadTops([10, 90, 180, 198], 28, 200)).toEqual([10, 90, 172, 200]);
  });

  it('Given room enough, Then each stays at its place', () => {
    expect(spreadTops([10, 90, 250, 330], 28, 340)).toEqual([10, 90, 250, 330]);
  });

  it('Given a crowd at the top, Then they go down, each as near its place as it can', () => {
    expect(spreadTops([0, 5, 10], 28, 200)).toEqual([0, 28, 56]);
  });
});

describe('the zoom rail’s stops', () => {
  it('Given stops, Then a button each, which zooms to it, and the one reached marked', () => {
    const track = document.createElement('div');
    const onZoom = vi.fn();
    const stops = createZoomStops(track, onZoom);
    stops.place(STOPS);
    const buttons = [...track.querySelectorAll<HTMLButtonElement>('.zoom-stop')];
    expect(buttons.map((button) => button.textContent)).toEqual([
      'Earth',
      'Moon',
      'Planets',
      'Saturn',
    ]);
    // No height yet (happy-dom lays nothing out): each at its share of the track.
    expect(buttons[2]?.style.top).toBe('86%');
    buttons[1]?.click();
    expect(onZoom).toHaveBeenCalledWith(expect.objectContaining({ distance: 150 }));
    stops.mark(200);
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    stops.place(STOPS.slice(0, 1));
    expect(track.querySelectorAll('.zoom-stop')).toHaveLength(1);
  });

  it('Given the track’s height, Then the labels are placed in pixels, spread apart', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 200 });
    createZoomStops(track, vi.fn()).place(STOPS);
    const tops = [...track.querySelectorAll<HTMLButtonElement>('.zoom-stop')].map(
      (button) => button.style.top,
    );
    expect(tops).toEqual(['10px', '90px', '172px', '200px']);
  });

  it('leaves 44px between touch targets and space above the first for Inside Earth', () => {
    const media = window.matchMedia('(pointer: coarse)');
    const match = vi.spyOn(window, 'matchMedia').mockReturnValue(media);
    const touch = vi.spyOn(media, 'matches', 'get').mockReturnValue(true);
    try {
      const track = document.createElement('div');
      Object.defineProperty(track, 'clientHeight', { value: 148 });
      createZoomStops(track, vi.fn()).place(STOPS);
      const buttons = track.querySelectorAll<HTMLButtonElement>('.zoom-stop:not([hidden])');
      expect([...buttons].map((button) => button.style.top)).toEqual([
        '16px',
        '60px',
        '104px',
        '148px',
      ]);
    } finally {
      touch.mockRestore();
      match.mockRestore();
    }
  });

  it('maps taps and the thumb through the visible labels in order, even after thinning', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 150 });
    const layout = vi.fn();
    const stops = createZoomStops(track, vi.fn(), layout);
    stops.place([
      ...STOPS.slice(0, 2),
      { distance: 60000, at: 0.6, label: 'Planets', title: 'Planets' },
      { distance: 1e18, at: 0.83, label: 'Virgo', title: 'Virgo', priority: 1 },
      { distance: 3.3e19, at: 0.936, label: 'Cosmic web', title: 'Survey', priority: 2 },
      {
        distance: 2.6e20,
        at: 1,
        label: 'Observable universe',
        compactLabel: 'Universe',
        title: 'Horizon',
      },
    ]);
    const { fromTrack, toTrack } = stops.scale;
    expect(layout).toHaveBeenCalledOnce();
    expect(track.querySelector('button[hidden]')?.textContent).toBe('Planets');
    expect(fromTrack(122 / 150)).toBeCloseTo(0.936, 9);
    expect(toTrack(0.936)).toBeCloseTo(122 / 150, 9);
    let previous = -1;
    for (let i = 0; i <= 1000; i++) {
      const value = fromTrack(i / 1000);
      expect(value).toBeGreaterThan(previous);
      expect(toTrack(value)).toBeCloseTo(i / 1000, 10);
      previous = value;
    }
    // A drag keeps the initial mapping even when the current label changes.
    stops.mark(60000);
    expect(stops.scale.fromTrack).not.toBe(fromTrack);
    expect(fromTrack(122 / 150)).toBeCloseTo(0.936, 9);
  });

  it('Given a track too short for every name apart, Then it says so, and the names fade', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 80 });
    createZoomStops(track, vi.fn()).place(STOPS);
    expect(track.hasAttribute('data-crowded')).toBe(true);
    expect(track.querySelectorAll('.zoom-stop:not([hidden])')).toHaveLength(4);
  });

  it('Given a track one name short of room, Then the most crowded name is left out, the farthest kept', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 100 });
    createZoomStops(track, vi.fn()).place(STOPS);
    expect(track.hasAttribute('data-crowded')).toBe(false);
    const buttons = [...track.querySelectorAll<HTMLButtonElement>('.zoom-stop')];
    // Planets, between Moon and Saturn, has the nearest neighbours; Saturn names the far end.
    expect(buttons.map((button) => button.hidden)).toEqual([false, false, true, false]);
    expect(
      buttons.filter((button) => button.hidden !== true).map((button) => button.style.top),
    ).toEqual(['5px', '45px', '99px']);
  });

  it('keeps both ends and the current stop when several names have to give way', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 100 });
    const stops = createZoomStops(track, vi.fn());
    stops.place([...STOPS, { distance: 3.3e19, at: 1, label: 'Cosmic web', title: 'Survey' }]);
    const visible = (): (string | null)[] =>
      [...track.querySelectorAll('.zoom-stop:not([hidden])')].map((button) => button.textContent);
    expect(visible()).toEqual(['Earth', 'Moon', 'Cosmic web']);
    stops.mark(60_000);
    expect(visible()).toEqual(['Earth', 'Planets', 'Cosmic web']);
    stops.mark(5_000);
    expect(visible()).toEqual(['Earth', 'Moon', 'Cosmic web']);
  });

  it('keeps the next stop out beside the current one, before the stops that matter more (#1915, #2337)', () => {
    const track = document.createElement('div');
    // Room for five names of nine.
    Object.defineProperty(track, 'clientHeight', { value: 150 });
    const stops = createZoomStops(track, vi.fn());
    stops.place([
      ...STOPS.map((stop, k) => ({ ...stop, at: 0.1 * (k + 1), ...(k === 2 && { priority: 3 }) })),
      { distance: 3.75e6, at: 0.47, label: 'Kuiper belt', title: 'Kuiper belt' },
      { distance: 1.5e11, at: 0.55, label: 'Nearby stars', title: 'Stars', priority: 1 },
      { distance: 2.3e14, at: 0.58, label: 'Milky Way', title: 'Galaxy', priority: 2 },
      { distance: 3.3e19, at: 0.9, label: 'Cosmic web', title: 'Survey', priority: 2 },
      { distance: 2.6e20, at: 1, label: 'Universe', title: 'Horizon' },
    ]);
    const visible = (): (string | null)[] =>
      [...track.querySelectorAll('.zoom-stop:not([hidden])')].map((button) => button.textContent);
    // From the Solar System, one tap to the stars round the Sun…
    stops.mark(3.75e6);
    expect(visible()).toEqual(['Earth', 'Planets', 'Kuiper belt', 'Nearby stars', 'Universe']);
    // …and from there one more to the Galaxy.
    stops.mark(1.5e11);
    expect(visible()).toEqual(['Earth', 'Planets', 'Nearby stars', 'Milky Way', 'Universe']);
    // At the last stop but one, the next is the end, which is kept anyway.
    stops.mark(3.3e19);
    expect(visible()).toEqual(['Earth', 'Planets', 'Milky Way', 'Cosmic web', 'Universe']);
    expect(mostCrowded([0, 0.2, 0.3, 0.4, 1], [2, 3])).toBe(1);
    expect(mostCrowded([0, 0.3, 0.4, 1], [1, 2])).toBe(-1);
  });

  it('Given places along the track, Then the most crowded is the one between the nearest neighbours', () => {
    expect(mostCrowded([0.05, 0.45, 0.86, 0.99])).toBe(2);
    expect(mostCrowded([0.05, 0.4, 0.6, 0.7, 0.8, 1])).toBe(3);
    // Never the first or the last, which say where the track begins and ends.
    expect(mostCrowded([0, 1])).toBe(-1);
  });
});

describe('the distance’s place beside the knob (#2337)', () => {
  const names = [
    { top: 16, width: 46 },
    { top: 104, width: 88 },
    { top: 200, width: 66 },
  ];

  it('Given a knob between two names, Then the distance is on its line, beside it', () => {
    expect(readingPlace(60, names, 28)).toEqual({ top: 60, inset: 0 });
  });

  it('Given a knob at a name, Then the distance is on the name’s line, on its far side', () => {
    expect(readingPlace(104, names, 28)).toEqual({ top: 104, inset: 92 });
    expect(readingPlace(120, names, 28)).toEqual({ top: 104, inset: 92 });
  });

  it('Given two names in reach, Then the nearer one’s line', () => {
    const two = [
      { top: 16, width: 46 },
      { top: 50, width: 70 },
    ];
    expect(readingPlace(30, two, 28)).toEqual({ top: 16, inset: 50 });
  });

  it('Given names laid out, Then the knob’s share of the track is read in pixels', () => {
    const track = document.createElement('div');
    Object.defineProperty(track, 'clientHeight', { value: 400 });
    const stops = createZoomStops(track, vi.fn());
    // Until the track is measured, its top.
    expect(stops.reading(0.5)).toEqual({ top: 0, inset: 0 });
    stops.place(STOPS);
    // Moon is at 180 px: happy-dom gives its name no width, so only the gap is left.
    expect(stops.reading(0.46)).toEqual({ top: 180, inset: 4 });
    expect(stops.reading(0.65)).toEqual({ top: 260, inset: 0 });
    expect(stops.reading(2)).toEqual({ top: 396, inset: 4 });
  });
});
