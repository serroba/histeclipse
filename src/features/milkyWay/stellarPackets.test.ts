import { expect, it } from 'vitest';
import { children, readField } from './stellarPackets';

function sample(size = 46) {
  const bytes = new ArrayBuffer(size);
  const header = new DataView(bytes);
  header.setUint32(0, 0x4d353153);
  for (const offset of [4, 8, 12]) header.setUint32(offset, 1, true);
  new Int16Array(bytes, 16, 3).set([-1234, 501, 932]);
  new Uint8Array(bytes, 22, 4).set([250, 130, 67, 16]);
  return bytes;
}

it('reads interleaved populations, knots and absorbers without copying their buffers', () => {
  const bytes = sample();
  const field = readField(bytes);
  expect(field.populations.xyz).toEqual(new Int16Array([-1234, 501, 932]));
  expect(field.knots.xyz.byteOffset).toBe(26);
  expect(field.dust.light.byteOffset).toBe(42);
  expect(field.dust.light.buffer).toBe(bytes);
});

it('keeps signed 3D offsets and repeats the same population for every detail pass', () => {
  const parent = readField(sample()).populations;
  const offsets = new Int8Array([-9, 0, 24, 127, 38, -127]);
  const points = children(parent, offsets, 51);
  expect(points.xyz).toEqual(new Int16Array([-1243, 501, 956, -1107, 539, 805]));
  expect(points.light).toHaveLength(8);
  expect(points.light[5]).toBe(130);
  expect(children(parent, offsets, 51)).toEqual(points);
  expect(children(parent, offsets, 52).light).not.toEqual(points.light);
  expect(parent.xyz[0]).toBe(-1234);
});

it('rejects a damaged header or inconsistent field or detail block', () => {
  expect(() => readField(new ArrayBuffer(16))).toThrow('Unknown M51');
  expect(() => readField(sample(48))).toThrow('length');
  expect(() => readField(sample(45))).toThrow();
  expect(() => children(readField(sample()).populations, new Int8Array(4), 0)).toThrow(
    'star block',
  );
});
