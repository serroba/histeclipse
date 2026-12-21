// @vitest-environment happy-dom
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { tracks, COUNT, FRAMES, frameAt, home, interval, pick, position } from './volumeTracks';
import { momentAt, REVEAL, END } from './journeyTime';
import { framing } from './webExplorer';
import { expansionGuide } from './expansionGuide';

const files = [0, 1].map((part) =>
  inflateSync(readFileSync('public/textures/web-volume-v2-' + String(part) + '.bin')),
);
const data = tracks(files);
it('restores all 17 epochs and preserves every byte of the previous 12', () => {
  expect(createHash('sha256').update(new Uint8Array(data.buffer)).digest('hex')).toBe(
    'a7e818e6987f476f7540b8c744c1046801b7cc8e0bd5931bd16cde7cbf1e838f',
  );
  expect(
    createHash('sha256')
      .update(new Uint8Array(data.buffer, 5 * 4 * COUNT))
      .digest('hex'),
  ).toBe('437785740bb1dc4b00d8aa016e387fc5146202010f3bb80a1d27aaa557b24cff');
  for (const file of files)
    expect(file.subarray(0, 64).toString()).toContain('HISTVOL2\0planck2018Cosmology\0camb2000');
  expect(() => tracks(files.slice(0, 1))).toThrow('Invalid');
  expect(() => tracks(files.toReversed())).toThrow('Invalid');
  expect(() => tracks([new Uint8Array(64 + COUNT * 40)])).toThrow('Invalid');
  expect(data.byteLength).toBe(COUNT * 4 * FRAMES);
  expect(interval(0.01)).toEqual({ step: 0, fraction: 0 });
  expect(interval(1)).toEqual({ step: 15, fraction: 1 });
  for (let k = 0; k < FRAMES; k++) {
    const { step, fraction } = interval(0.01 * 100 ** (k / 16));
    expect(step + fraction).toBeCloseTo(k, 8);
    const p = position(data, step, fraction, 30, new Vector3());
    const n = data.getUint32(4 * (k * COUNT + 30), true);
    expect(p.x).toBeCloseTo(((n & 1023) + 0.5) / 1024 - 0.5);
    expect(p.y).toBeCloseTo(0.5 - (((n >>> 10) & 1023) + 0.5) / 1024);
    expect(p.z).toBeCloseTo((((n >>> 20) & 1023) + 0.5) / 1024 - 0.5);
  }
});

it('picks in perspective and follows a particle across rotation and time', () => {
  const pose = home();
  pose.pitch = -0.31;
  pose.yaw = 0.72;
  const frame = frameAt(data, 0.64, pose, 2.2, 1);
  expect(pick(data, frame, 12, 4)).toBeNull();
  const id = pick(data, frame, 0.08, -0.03);
  if (id === null) throw new Error('expected a visible particle');
  const point = position(data, frame.step, frame.fraction, id, new Vector3()).applyMatrix4(
    frame.rotation,
  );
  const scale = frame.width / (1 - (point.z * frame.width) / 1.65);
  expect(Math.abs(point.x * scale - 0.08)).toBeLessThan(0.022);
  expect(Math.abs(point.y * scale + 0.03)).toBeLessThan(0.022);
  pose.target = id;
  const early = frameAt(data, 0.07, pose, 2.2, 1);
  const late = frameAt(data, 1, pose, 2.2, 1);
  expect(late.pivot.distanceTo(early.pivot)).toBeGreaterThan(0.001);
  expect(late.pivot).toEqual(position(data, 15, 1, id, new Vector3()));
  expect(frameAt(data, 1, pose, 2.2, 0).pivot.length()).toBe(0);
});

it('keeps a constant comoving field and counts intervals of constant physical length', () => {
  const a = momentAt(13),
    b = momentAt(28);
  const pose = { ...home(), locked: a.boxWidth };
  const guide = expansionGuide();
  guide.show(a);
  const first = guide.pair.style.width;
  guide.show(b, framing(b, pose).width);
  expect(guide.pair.style.width).toBe(first);
  expect(guide.ruler.textContent).toContain('3.1 million light-years per tick');
  expect(parseFloat(guide.pair.style.getPropertyValue('--step'))).toBeCloseTo(
    100 / b.sinceGalaxies,
    6,
  );
  guide.show(b, 12);
  expect(guide.pair.style.opacity).toBe('0');
  expect(guide.ruler.textContent).toContain('apart');
  guide.toggle.click();
  guide.toggle.click();
  expect(guide.pair.style.width).toBe('120vmax');
});

it.each([1.18, 2.7, 4, 12])(
  'starts the pullback at the explored width %f without reversing',
  (width) => {
    const pose = { ...home(), locked: width };
    let previous = framing(momentAt(REVEAL - 0.0001), pose).width;
    expect(previous).toBeCloseTo(width);
    for (let t = REVEAL; t <= END; t += 0.05) {
      const m = momentAt(t, width);
      const next = framing(m, pose);
      expect(next.width).toBeLessThanOrEqual(previous + 1e-10);
      expect(next.width).toBe(m.pullback?.boxWidth);
      previous = next.width;
    }
    expect(framing(momentAt(END, width), pose).amount).toBe(0);
  },
);
