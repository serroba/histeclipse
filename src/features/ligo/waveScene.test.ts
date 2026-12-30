import {
  type BufferGeometry,
  type LineSegments,
  type Mesh,
  type ShaderMaterial,
  Texture,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';

import { WAVE_CHAPTERS } from '../../state/slices/display';
import { WAVE_EVENTS } from './events';
import { COALESCENCE, ORBIT_START, JOURNEY_MS } from './journey';
import { FIRST_HOUR_MS } from './nucleosynthesis';
import { KILONOVA_MS, kilonovaMs } from './kilonova';
import { chirp, GW150914_STAND_IN, GW170817_MODEL } from './strain';
import { mergerMs } from './wavePlay';
import { aimsFor, createWaveScene } from './waveScene';

const wave = chirp(GW150914_STAND_IN);

describe('what the wave view draws, chapter by chapter (#831, #833)', () => {
  it('shows one chapter at a time, the source first', () => {
    const drawn = createWaveScene(WAVE_EVENTS.gw150914.bodies, WAVE_EVENTS.gw150914.journey);
    const visible = (): boolean[] =>
      drawn.scene.children.filter((child) => child.type === 'Group').map((group) => group.visible);
    expect(visible()).toEqual([true, false, false, false, false]);
    for (const [index, chapter] of WAVE_CHAPTERS.entries()) {
      drawn.show(chapter);
      expect(visible()).toEqual(WAVE_CHAPTERS.map((_, other) => other === index));
      expect(drawn.set(wave, 5000, 0.41).text.length).toBeGreaterThan(0);
    }
    drawn.scalePoints(2);
    drawn.dressEarth(new Texture());
    drawn.dispose();
  });

  it.each([WAVE_EVENTS.gw170817, WAVE_EVENTS.gw150914])(
    'shows both bodies before the merger and one remnant at departure for $name',
    (event) => {
      const drawn = createWaveScene(event.bodies, event.journey, true);
      const signal = event.id === 'gw170817' ? chirp(GW170817_MODEL) : wave;
      drawn.show('journey');
      const source = drawn.scene.children[0];
      const bodies = () => source?.children.slice(1).map((body) => body.visible);
      drawn.set(signal, ORBIT_START, 0);
      expect(source?.visible).toBe(true);
      expect(bodies()).toEqual([true, true, false]);
      expect(drawn.set(signal, -3500, 0).text).toContain('energy');
      drawn.set(signal, COALESCENCE, 0);
      expect(bodies()).toEqual([false, false, true]);
      drawn.set(signal, 0, 0);
      expect(source?.visible).toBe(false);
      drawn.dispose();
    },
  );

  it('lets the ejecta emerge through the last ripples and retraces both layers', () => {
    const event = WAVE_EVENTS.gw170817;
    const drawn = createWaveScene(event.bodies, event.journey);
    const signal = chirp(GW170817_MODEL);
    const [orbit, debris] = drawn.scene.children;
    drawn.show('source');
    drawn.set(signal, ORBIT_START, 0);
    expect(orbit?.visible).toBe(true);
    expect(debris?.visible).toBe(false);
    drawn.show('kilonova');
    drawn.set(signal, COALESCENCE / 2, 0);
    expect(orbit?.visible).toBe(true);
    expect(debris?.visible).toBe(true);
    const sheet = orbit?.children[0];
    const plume = debris?.getObjectByName('blue ejecta');
    const width = plume?.scale.x ?? 0;
    expect(width).toBeGreaterThan(0);
    expect(sheet?.scale.x).toBeLessThan(1);
    drawn.set(signal, 0, 0);
    expect(orbit?.visible).toBe(false);
    expect(plume?.scale.x).toBeGreaterThan(width);
    drawn.set(signal, COALESCENCE / 2, 0);
    expect(plume?.scale.x).toBe(width);
    drawn.set(signal, ORBIT_START, 0);
    expect(sheet?.scale.x).toBe(1);
    expect(debris?.visible).toBe(false);
    drawn.dispose();
  });

  it('retraces the same patch of ejecta, even when leaving mid-capture for Earth', () => {
    const event = WAVE_EVENTS.gw170817;
    const drawn = createWaveScene(event.bodies, event.journey);
    drawn.show('kilonova');
    drawn.set(wave, 1900, 0);
    const patch = drawn.scene.getObjectByName('red ejecta');
    const position = patch?.position.clone();
    expect(position?.x).toBeLessThan(0);
    expect(drawn.set(wave, 5000, 0).text).toContain('r-process');
    const nucleus = drawn.scene.getObjectByName('r-process');
    expect(nucleus?.visible).toBe(true);
    expect(patch?.visible).toBe(false);
    expect(drawn.set(wave, 10_000, 0).text).toContain('copper');
    drawn.set(wave, FIRST_HOUR_MS - 1900, 0);
    expect(patch?.position).toEqual(position);
    expect(drawn.set(wave, FIRST_HOUR_MS, 0).text).toContain('1 h after');
    expect(nucleus?.visible).toBe(false);
    expect(patch?.position.length()).toBe(0);
    drawn.set(wave, 1900, 0);
    expect(patch?.position).toEqual(position);
    drawn.show('journey');
    drawn.set(wave, COALESCENCE, 0, 5000);
    expect(nucleus?.visible).toBe(true);
    drawn.set(wave, -500, 0, 5000);
    expect(nucleus?.visible).toBe(false);
    expect(patch?.visible).toBe(true);
    drawn.dispose();
  });

  it('enters the plasma with the glowing debris and retraces its currents on the merger clock', () => {
    const event = WAVE_EVENTS.gw170817;
    const drawn = createWaveScene(event.bodies, event.journey);
    drawn.show('kilonova');
    drawn.set(wave, 0, 0);
    expect(drawn.scene.getObjectByName('ejecta plasma')).toBeUndefined();
    expect(drawn.set(wave, 1900, 0).text).toContain('hot plasma');
    const gas = drawn.scene.getObjectByName('ejecta plasma') as Mesh<
      BufferGeometry,
      ShaderMaterial
    >;
    const value = (key: string) => gas.material.uniforms[key]?.value as number;
    const partial = value('immersion');
    expect(partial).toBeGreaterThan(0);
    expect(partial).toBeLessThan(1);
    drawn.set(wave, 5100, 0);
    expect(value('immersion')).toBe(1);
    expect(value('focus')).toBe(0);
    drawn.set(wave, 22_000, 0);
    expect(value('focus')).toBe(2);
    expect(value('seconds')).toBe(22);
    drawn.set(wave, FIRST_HOUR_MS - 1900, 0);
    expect(value('immersion')).toBe(partial);
    drawn.set(wave, 5100, 0);
    expect(value('focus')).toBe(0);
    expect(value('seconds')).toBe(5.1);
    drawn.set(wave, 500, 0);
    expect(gas.visible).toBe(false);
    const field = gas.material.uniforms['field']?.value as Texture;
    let released = false;
    field.addEventListener('dispose', () => {
      released = true;
    });
    drawn.dispose();
    expect(released).toBe(true);
  });

  it('keeps the kilonova’s own clock in days, held still a day and a half after (#992)', () => {
    const drawn = createWaveScene(WAVE_EVENTS.gw170817.bodies, WAVE_EVENTS.gw170817.journey);
    drawn.show('kilonova');
    expect(drawn.lengthMs(wave)).toBe(FIRST_HOUR_MS + KILONOVA_MS.glow + KILONOVA_MS.rest);
    expect(drawn.stillMs(wave)).toBeCloseTo(FIRST_HOUR_MS + kilonovaMs(1.5), 9);
    expect(drawn.set(wave, drawn.stillMs(wave), 4.4)).toEqual({
      text: expect.stringContaining('Day 1.5') as string,
      t: null,
    });
    drawn.dispose();
  });

  it('plays the wave in its chapters, and keeps the journey’s own clock in the journey', () => {
    const drawn = createWaveScene(WAVE_EVENTS.gw150914.bodies, WAVE_EVENTS.gw150914.journey);
    drawn.show('space');
    expect(drawn.set(wave, mergerMs(wave), 0.41).t).toBeCloseTo(0, 9);
    expect(drawn.stillMs(wave)).toBe(mergerMs(wave));
    drawn.show('journey');
    expect(drawn.set(wave, 0, 0.41)).toEqual({
      text: expect.stringContaining('billion years to go') as string,
      t: null,
    });
    expect(drawn.stillMs(wave)).toBe(JOURNEY_MS.travel + JOURNEY_MS.arrive);
    expect(drawn.lengthMs(wave)).toBeGreaterThan(JOURNEY_MS.travel);
    drawn.dispose();
  });

  it('brings up the detector sheet as Earth grows, also while tracing backwards', () => {
    const event = WAVE_EVENTS.gw150914;
    const drawn = createWaveScene(event.bodies, event.journey, true);
    drawn.show('journey');
    const material = (drawn.arrival.children[0] as LineSegments<BufferGeometry, ShaderMaterial>)
      .material;
    const reveal = (share: number) => {
      drawn.set(wave, JOURNEY_MS.travel * share, 0.41);
      return material.uniforms['reveal']?.value as number;
    };
    expect(reveal(0.96)).toBeCloseTo(0.5);
    expect(reveal(1)).toBe(1);
    expect(reveal(0.94)).toBeLessThan(0.5);
    drawn.dispose();
  });

  it('looks at the detector from above, north up, and at the journey from beside the path', () => {
    const heading = new Vector3(0.3, 0.6, -0.74).normalize();
    const detectors = new Vector3(0, 0.6, 0.8);
    const aims = aimsFor(heading, detectors);
    expect(aims.detector.from.y).toBeGreaterThan(0.7);
    // Livingston's arms point west-south-west and south-south-east: their middle lies south.
    expect(aims.detector.target.z).toBeGreaterThan(0.5);
    expect(Math.abs(aims.journey.from.dot(heading))).toBeLessThan(0.5);
    // Seen from over the detectors' side of Earth.
    expect(aims.journey.from.dot(detectors)).toBeGreaterThan(0.3);
  });
});
