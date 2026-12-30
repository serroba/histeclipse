// @vitest-environment happy-dom
import { FIRST_HOUR_MS } from './nucleosynthesis';
import { describe, expect, it, vi } from 'vitest';

import { Group, PerspectiveCamera } from 'three';
import type { LayerCore } from '../../globe/layerHost';
import { flightLayer } from './waveFlight';
import { COALESCENCE, ORBIT_START, GALAXY_SHARE, JOURNEY_MS } from './journey';
import { WAVE_EVENTS } from './events';
import { chirp, GW150914_STAND_IN } from './strain';
import { framing, mountWaveView, type WaveRenderer } from './waveView';

interface StandIn {
  readonly renderer: WaveRenderer;
  readonly disposed: ReturnType<typeof vi.fn>;
  readonly lost: ReturnType<typeof vi.fn>;
  loop: ((now: number) => void) | null;
  renders: number;
}

function standIn(): StandIn {
  const disposed = vi.fn();
  const lost = vi.fn();
  const fake: StandIn = {
    disposed,
    lost,
    loop: null,
    renders: 0,
    renderer: {
      domElement: document.createElement('canvas'),
      setPixelRatio: () => undefined,
      setSize: () => undefined,
      setClearColor: () => undefined,
      setAnimationLoop: (loop) => {
        fake.loop = loop;
      },
      render: () => {
        fake.renders += 1;
      },
      dispose: disposed,
      forceContextLoss: lost,
    },
  };
  return fake;
}

const wave = chirp(GW150914_STAND_IN);

function mount(
  stillness: boolean,
  event = WAVE_EVENTS.gw150914,
): {
  host: HTMLElement;
  fake: StandIn;
  moments: string[];
  ends: boolean[];
  view: ReturnType<typeof mountWaveView>;
} {
  const host = document.createElement('div');
  const fake = standIn();
  const moments: string[] = [];
  const ends: boolean[] = [];
  const view = mountWaveView(host, {
    explorer: {
      layer: flightLayer({
        camera: new PerspectiveCamera(),
        container: host,
        spaceToScene: () => null,
        afterRender: vi.fn(),
        onEarth: new Group(),
        requestRender: vi.fn(),
      } as unknown as LayerCore),
      globe: { setCamera: vi.fn() },
    },
    wave,
    bodies: event.bodies,
    journey: event.journey,
    stillness,
    chapter: 'space',
    atLivingston: 0.41,
    onChapterEnd: () => {
      ends.push(true);
    },
    onMoment: (text) => moments.push(text),
    renderer: () => fake.renderer,
  });
  return { host, fake, moments, ends, view };
}

describe('the wave passing, drawn (#829)', () => {
  it('Given the view, When frames are drawn, Then its canvas is in the host, marked drawn, and the moment told once', () => {
    const { host, fake, moments } = mount(false);
    expect(host.querySelector('[data-testid="wave-canvas"]')).toBe(fake.renderer.domElement);
    fake.loop?.(0);
    fake.loop?.(16);
    expect(fake.renders).toBe(2);
    expect(host.dataset['drawn']).toBe('true');
    expect(host.dataset['playing']).toBe('true');
    expect(moments).toEqual(['Space at rest: the wave has not arrived.']);
  });

  it('Given it plays, When time goes on, Then the wave arrives; held, it does not move', () => {
    const { fake, moments, view } = mount(false);
    fake.loop?.(0);
    for (let now = 0; now <= 3000; now += 100) fake.loop?.(now);
    expect(moments.at(-1)).toMatch(/before the merger/);
    view.setPlaying(false);
    const held = moments.length;
    for (let now = 3000; now <= 6000; now += 100) fake.loop?.(now);
    expect(moments).toHaveLength(held);
    view.restart();
    view.setPlaying(true);
    fake.loop?.(6100);
    expect(moments.at(-1)).toContain('not arrived');
  });

  it('Given less motion asked for, When drawn, Then it holds at the merger', () => {
    const { host, fake, moments } = mount(true);
    fake.loop?.(0);
    fake.loop?.(5000);
    expect(host.dataset['playing']).toBe('false');
    expect(moments).toEqual(['The merger · 150 Hz']);
  });

  it('Given a chapter played through, Then it says so once, and again after a restart', () => {
    const { fake, ends, view } = mount(false);
    fake.loop?.(0);
    for (let now = 100; now <= 30_000; now += 100) fake.loop?.(now);
    expect(ends).toHaveLength(1);
    view.restart();
    for (let now = 30_100; now <= 60_000; now += 100) fake.loop?.(now);
    expect(ends).toHaveLength(2);
    view.setChapter('journey');
    fake.loop?.(60_100);
    expect(ends).toHaveLength(2);
  });

  it('Given the view, When the detector is chosen, Then it says so and still draws', () => {
    const { host, fake, view } = mount(false);
    expect(host.dataset['chapter']).toBe('space');
    view.setChapter('detector');
    expect(host.dataset['chapter']).toBe('detector');
    fake.loop?.(0);
    expect(fake.renders).toBe(1);
  });

  it('moves the globe with the wave, yields the camera on pause and draws no second Earth', () => {
    const { host, fake, moments, view } = mount(false);
    view.setChapter('journey');
    fake.loop?.(0);
    const route = host.querySelector<HTMLElement>('.wave-flight');
    expect(route?.textContent).toContain('Host galaxy unknown');
    expect(route?.textContent).toContain('1.3 billion light-years');
    expect(route?.textContent).toContain('13,000 times the width');
    view.seek(JOURNEY_MS.travel * GALAXY_SHARE);
    view.setPlaying(false);
    fake.loop?.(100);
    expect(route?.textContent).toContain('Through the Milky Way');
    expect(moments.at(-1)).toContain('30 thousand years');
    view.visit(true);
    fake.loop?.(200);
    expect(route?.hidden).toBe(true);
    view.visit(false);
    fake.loop?.(300);
    expect(route?.hidden).toBe(false);
    view.seek(JOURNEY_MS.travel);
    fake.loop?.(400);
    expect(moments.at(-1)).toContain('reaching Earth');
    expect(fake.renders).toBe(1);
    view.setChapter('space');
    expect(route?.hidden).toBe(true);
    view.dispose();
    expect(host.querySelector('.wave-flight')).toBeNull();
  });

  it('crosses the merger bookmark without restarting and pulls back from the chosen day', () => {
    const { view, fake, moments } = mount(false, WAVE_EVENTS.gw170817);
    view.setChapter('source');
    fake.loop?.(0);
    expect(moments.at(-1)).toContain('gravitational waves');
    view.seek(FIRST_HOUR_MS + 12000);
    view.setChapter('kilonova');
    fake.loop?.(50);
    expect(moments.at(-1)).toContain('Day 1');
    view.setChapter('journey');
    fake.loop?.(100);
    expect(moments.at(-1)).toContain('left at the merger');
    for (let t = 200; t <= 2200; t += 100) fake.loop?.(t);
    expect(moments.at(-1)).toContain('million years');
    view.setPlaying(false);
    view.setChapter('kilonova');
    view.setChapter('journey');
    fake.loop?.(2300);
    expect(moments.at(-1)).toContain('million years');
    view.dispose();
  });

  it('holds at the chosen day and plays on from the same clock', () => {
    const { view, fake, moments } = mount(false, WAVE_EVENTS.gw170817);
    view.setChapter('kilonova');
    view.setPlaying(false);
    view.seek(FIRST_HOUR_MS + 24000);
    fake.loop?.(0);
    expect(moments.at(-1)).toContain('Day 28');
    const held = fake.renders;
    fake.loop?.(50);
    expect(fake.renders).toBe(held);
    view.seek(FIRST_HOUR_MS);
    fake.loop?.(100);
    expect(moments.at(-1)).toContain('1 h after the merger');
    view.setPlaying(true);
    for (let now = 200; now <= 1600; now += 100) fake.loop?.(now);
    expect(moments.at(-1)).toContain('2 h after the merger');
    view.dispose();
  });

  it('plays the last orbits on the journey slider, then releases the close-up to the sky', () => {
    const { host, fake, view, moments } = mount(false);
    view.setChapter('journey');
    fake.loop?.(0);
    expect(host.classList.contains('at-origin')).toBe(true);
    expect(moments.at(-1)).toContain('gravitational waves');
    view.setPlaying(false);
    view.seek(COALESCENCE);
    fake.loop?.(100);
    expect(moments.at(-1)).toContain('merge');
    view.seek(-700);
    fake.loop?.(200);
    expect(Number(host.style.getPropertyValue('--departure'))).toBeGreaterThan(0);
    view.seek(0);
    fake.loop?.(300);
    expect(host.classList.contains('at-origin')).toBe(false);
    expect(moments.at(-1)).toContain('billion years');
    expect(fake.renders).toBe(3);
    view.restart();
    fake.loop?.(400);
    expect(host.classList.contains('at-origin')).toBe(true);
    view.setChapter('source');
    view.setChapter('journey');
    fake.loop?.(500);
    expect(host.classList.contains('at-origin')).toBe(false);
    view.dispose();
  });

  it('flies to a stop on the same clock, allowing interruption and instant scrubbing', () => {
    const { view, fake, moments } = mount(false);
    view.setChapter('journey');
    view.setPlaying(false);
    fake.loop?.(0);
    view.seek(0);
    view.seek(JOURNEY_MS.travel, 'glide');
    for (let now = 100; now <= 1400; now += 100) fake.loop?.(now);
    expect(moments.at(-1)).toContain('thousand years');
    view.setPlaying(false);
    const held = moments.length;
    fake.loop?.(1500);
    expect(moments).toHaveLength(held);
    view.seek(0, 'glide');
    for (let now = 1600; now <= 3400; now += 100) fake.loop?.(now);
    expect(moments.at(-1)).toContain('1.30 billion');
    view.seek(JOURNEY_MS.travel, 'glide');
    fake.loop?.(3500);
    view.seek(JOURNEY_MS.travel * GALAXY_SHARE);
    fake.loop?.(3600);
    expect(moments.at(-1)).toContain('30 thousand years');
    view.dispose();
  });

  it('traces back from Livingston, holds at the origin and plays forward again', () => {
    const { host, view, fake, moments } = mount(false, WAVE_EVENTS.gw170817);
    view.setChapter('journey');
    view.trace();
    fake.loop?.(0);
    expect(moments.at(-1)).toContain('reaching Earth');
    const total = JOURNEY_MS.travel - ORBIT_START;
    for (let ms = 100; ms <= total; ms += 100) fake.loop?.(ms);
    expect(host.dataset['playing']).toBe('false');
    expect(moments.at(-1)).toContain('gravitational waves');
    view.setPlaying(true);
    for (let ms = 100; ms <= -ORBIT_START; ms += 100) fake.loop?.(total + ms);
    expect(moments.at(-1)).toContain('130 million years');
    for (let ms = 100; ms <= 3000; ms += 100) fake.loop?.(total - ORBIT_START + ms);
    expect(moments.at(-1)).not.toContain('130 million years');
    view.dispose();
  });

  it('shows the identified galaxy and lets a reader step to Earth and back with reduced motion', () => {
    const { host, fake, view } = mount(true, WAVE_EVENTS.gw170817);
    view.setChapter('journey');
    fake.loop?.(0);
    const route = host.querySelector<HTMLElement>('.wave-flight');
    expect(route?.textContent).toContain('NGC 4993');
    expect(route?.textContent).toContain('130 million light-years');
    expect(route?.textContent).toContain('1,300 times the width');
    expect(route?.textContent).not.toContain('unknown');
    view.toggleJourney();
    fake.loop?.(100);
    expect(route?.textContent).toContain('Arrival at Earth');
    view.seek(0, 'glide');
    fake.loop?.(200);
    expect(route?.hidden).toBe(false);
    expect(host.dataset['playing']).toBe('false');
    view.dispose();
  });

  it.each([WAVE_EVENTS.gw170817, WAVE_EVENTS.gw150914])(
    'keeps each detector in order on a slow globe for $name',
    (event) => {
      const { view, fake, moments } = mount(false, event);
      view.setChapter('journey');
      // Two frames per second, even while the globe settles at Earth.
      // Even here, the opening advances at most 160 ms per rendered frame.
      const opening = Math.ceil(-ORBIT_START / 160) * 500;
      for (let now = 0; now <= opening + JOURNEY_MS.travel + 25000; now += 500) fake.loop?.(now);
      const heard = moments
        .filter((text) => text.includes('hears it'))
        .map((text) => text.split(' · ')[1]?.split(' ')[0]);
      expect([...new Set(heard)]).toEqual(
        event.id === 'gw170817' ? ['Virgo', 'Livingston', 'Hanford'] : ['Livingston', 'Hanford'],
      );
      view.dispose();
    },
  );

  it('Given the view, When disposed, Then the renderer and its context are let go', () => {
    const { host, fake, view } = mount(false);
    fake.loop?.(0);
    view.dispose();
    expect(fake.loop).toBeNull();
    expect(fake.disposed).toHaveBeenCalled();
    expect(fake.lost).toHaveBeenCalled();
    expect(host.querySelector('canvas')).toBeNull();
    expect(host.dataset['drawn']).toBeUndefined();
  });
});

describe('framing the ring above the stage', () => {
  it('lifts the view by half what the stage covers, and backs off to fit what is left', () => {
    const open = framing(1000, 800, 0);
    const covered = framing(1000, 800, 400);
    expect(open.lift).toBe(0);
    expect(covered.lift).toBe(200);
    expect(covered.distance).toBeCloseTo(open.distance * 2, 9);
  });

  it('backs off on an upright screen to keep the width, and never lets the stage take it all', () => {
    expect(framing(400, 800, 0).distance).toBeCloseTo(framing(800, 800, 0).distance * 2, 9);
    expect(framing(800, 800, 5000).lift).toBe(240);
  });
});
