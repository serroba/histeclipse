import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import type { StellarRequest } from './stellar.worker';
import type { Field, Packets } from './stellarPackets';

interface Reply {
  field?: Field;
  stars?: Packets;
  failed?: boolean;
  done?: boolean;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function run(files: StellarRequest) {
  const channel = new EventTarget();
  const replies: Reply[] = [];
  const fetchFile = vi.fn((name: string) => {
    if (name === 'missing') return Promise.resolve(new Response(null, { status: 404 }));
    if (name === 'empty') return Promise.resolve(new Response(null));
    const bytes = readFileSync('src/features/milkyWay/m51/' + name + '.bin');
    return Promise.resolve(new Response(new Uint8Array(bytes)));
  });
  vi.stubGlobal('fetch', fetchFile);
  vi.stubGlobal('addEventListener', channel.addEventListener.bind(channel));
  const finished = new Promise<void>((resolve) => {
    vi.stubGlobal('postMessage', (reply: Reply, options?: StructuredSerializeOptions) => {
      // Transferring the field detaches its buffers in the worker before it reads detail.
      replies.push(structuredClone(reply, options));
      if (reply.done === true || reply.failed === true) resolve();
    });
  });
  await import('./stellar.worker');
  channel.dispatchEvent(new MessageEvent('message', { data: files }));
  await finished;
  return { replies, requests: fetchFile.mock.calls.map(([url]) => url) };
}

const phone = { field: 'field', stars: 'stars' };
it('unpacks the committed M51 assets in order and stops after the phone level', async () => {
  const { requests, replies } = await run(phone);
  expect(requests).toEqual(['field', 'stars']);
  expect(replies[0]?.field?.populations.xyz).toHaveLength(3 * 234788);
  expect(replies[1]?.stars?.xyz).toHaveLength(3 * 704364);
  expect(replies[2]).toEqual({ done: true });
});
it('adds the deep stellar population only on request', async () => {
  const { requests, replies } = await run({ ...phone, deep: 'deep' });
  expect(requests).toEqual(['field', 'stars', 'deep']);
  expect(replies[2]?.stars?.light).toHaveLength(4 * 1643516);
  expect(replies[3]).toEqual({ done: true });
});
it('reports a missing field without starting any detail requests', async () => {
  const { requests, replies } = await run({ ...phone, field: 'missing' });
  expect(requests).toEqual(['missing']);
  expect(replies).toEqual([{ failed: true }]);
});
it('keeps the posted field if a detail response has no body', async () => {
  const { requests, replies } = await run({ ...phone, stars: 'empty', deep: 'deep' });
  expect(requests).toEqual(['field', 'empty']);
  expect(replies[0]?.field?.dust.xyz).toHaveLength(3 * 79833);
  expect(replies[1]).toEqual({ failed: true });
});
