// @vitest-environment happy-dom
import { afterEach, expect, it, vi } from 'vitest';
import type { BuildReply } from './galaxyBuild';

afterEach(() => {
  vi.unstubAllGlobals();
});

it('answers each message it is sent, posting the reply back', async () => {
  const posted = vi.fn<(reply: BuildReply, options: StructuredSerializeOptions) => void>();
  vi.stubGlobal('postMessage', posted);
  await import('./galaxyBuild.worker');
  dispatchEvent(
    new MessageEvent('message', {
      data: {
        id: 'm31',
        pixels: { width: 1, height: 1, rgba: new Uint8ClampedArray(4) },
        place: { centre: [1, 0, 0], right: [0, 1, 0], up: [0, 0, 1] },
        galaxy: { ra: 0, dec: 0, distanceMly: 1, positionAngle: null },
      },
    }),
  );
  await vi.waitFor(() => {
    expect(posted).toHaveBeenCalledOnce();
  });
  expect(posted).toHaveBeenCalledWith({ error: 'No body for m31' }, { transfer: [] });
});
