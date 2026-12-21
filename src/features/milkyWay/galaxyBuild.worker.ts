/** Build when selected, before zoom. M51 can decode its own mosaic off the UI thread,
 * and on later visits reuse upload-ready maps without decoding or fitting it again. */
import { answer, buffersOf, type WorkerRequest, type Pixels } from './galaxyBuild';
import { cachedWhirlpool } from './whirlpoolCache';

async function decode(blob: Blob): Promise<Pixels> {
  const bitmap = await createImageBitmap(blob);
  try {
    const { width, height } = bitmap;
    const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('No worker canvas');
    ctx.drawImage(bitmap, 0, 0);
    return { width, height, rgba: ctx.getImageData(0, 0, width, height).data };
  } finally {
    bitmap.close();
  }
}

async function run(request: WorkerRequest) {
  if ('pixels' in request) return answer(request);
  const response = await fetch(request.url);
  if (!response.ok) throw new Error('No Whirlpool mosaic');
  const blob = await response.blob();
  const build = async () => {
    const pixels = await decode(blob).catch(() => {
      throw new Error('Worker decode unavailable');
    });
    const { reply } = await answer({ ...request, pixels });
    if ('error' in reply) throw new Error(reply.error);
    return reply.bodies;
  };
  // Bump the recipe version when the model or texture layout changes.
  const digest = globalThis.isSecureContext
    ? await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())
    : null;
  const key = digest && JSON.stringify([3, request, Array.from(new Uint8Array(digest))]);
  const bodies = key !== null ? await cachedWhirlpool(key, build) : await build();
  return { reply: { bodies }, transfer: buffersOf(bodies) };
}

addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  void run(event.data)
    .then(({ reply, transfer }) => {
      postMessage(reply, { transfer });
    })
    .catch((error: unknown) => {
      postMessage({ error: error instanceof Error ? error.message : String(error) });
    });
});
