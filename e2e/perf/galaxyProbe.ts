/** Installed only in a temporary copy of Vite's bundled galaxy worker. User Timing
 * gives us a common monotonic clock across the page and the short-lived worker. */
export function observeWorker(picture: string): void {
  addEventListener('message', (event: MessageEvent<{ url: string }>) => {
    if (event.data.url === new URL('/' + picture, location.origin).href)
      performance.mark('m51:request');
  });
  function before(object: object, key: string, ...stages: string[]) {
    const original = Reflect.get(object, key) as (...args: unknown[]) => unknown;
    Reflect.set(object, key, function (this: unknown, ...args: unknown[]) {
      performance.mark('m51:' + (stages.shift() ?? 'unexpected'));
      return Reflect.apply(original, this, args);
    });
  }
  before(Blob.prototype, 'arrayBuffer', 'loaded');
  before(self, 'createImageBitmap', 'decode');
  before(ImageBitmap.prototype, 'close', 'prepare');
  // The cache opens once to read, and (on a miss only) again to store the answer.
  before(indexedDB, 'open', 'lookup', 'store');
  self.postMessage = new Proxy(self.postMessage.bind(self), {
    apply(target, receiver, args: [unknown, { transfer: ArrayBuffer[] }]) {
      const buffers = args[1].transfer;
      const bytes = buffers.reduce((sum, b) => sum + b.byteLength, 0);
      performance.mark('m51:post');
      Reflect.apply(target, receiver, args);
      if (new Set(buffers).size === buffers.length && buffers.every((b) => !b.byteLength))
        performance.mark('m51:detached:' + String(bytes));
    },
  });
}

export interface Mark {
  name: string;
  ts: number;
  tts?: number;
  pid: number;
  tid: number;
}

/** Chromium trace timestamps are microseconds. tts is CPU time on that thread,
 * when supported. A wall interval on a worker is not a CPU measurement. */
export function timings(
  events: Mark[],
  cache: 'miss' | 'hit' | 'stellar',
): Record<string, number | null> {
  function mark(name: string) {
    const found = events.filter((event) => event.name === 'm51:' + name);
    if (found.length !== 1 || !found[0]) throw new Error('Expected one M51 mark: ' + name);
    return found[0];
  }
  function elapsed(start: string, end: string) {
    return (mark(end).ts - mark(start).ts) / 1000;
  }
  function cpu(start: Mark, end: Mark) {
    return start.tts !== undefined &&
      end.tts !== undefined &&
      start.pid === end.pid &&
      start.tid === end.tid
      ? (end.tts - start.tts) / 1000
      : null;
  }
  const visit = {
    visitMs: elapsed('start', 'frame'),
    zoomMs: elapsed('zoom', 'frame'),
    zoomMainCpuMs: cpu(mark('zoom'), mark('frame')),
    afterLandingMs: elapsed('landed', 'frame'),
  };
  if (cache === 'stellar') {
    if (events.some((e) => e.name === 'm51:request')) throw new Error('Unexpected fallback');
    return visit;
  }
  const miss = cache === 'miss';
  if (events.some((e) => e.name === 'm51:decode') !== miss)
    throw new Error('Unexpected cache state');
  const start = miss ? mark('prepare') : null;
  const end = miss ? mark('store') : null;
  const bytes = Number(events.find((e) => e.name.startsWith('m51:detached:'))?.name.split(':')[2]);
  if (!(bytes > 0)) throw new Error('Expected detached transfer buffers');
  return {
    ...visit,
    loadMs: elapsed('request', 'loaded'),
    hashMs: elapsed('loaded', 'lookup'),
    lookupMs: elapsed('lookup', miss ? 'decode' : 'post'),
    decodeMs: miss ? elapsed('decode', 'prepare') : null,
    prepareMs: miss ? elapsed('prepare', 'store') : null,
    prepareCpuMs: start && end ? cpu(start, end) : null,
    prepareAfterZoomMs:
      start && end ? Math.max(0, end.ts - Math.max(start.ts, mark('zoom').ts)) / 1000 : null,
    storeMs: miss ? elapsed('store', 'post') : null,
    handoffMs: elapsed('post', 'received'),
    transferBytes: bytes,
    afterReplyMs: elapsed('received', 'frame'),
  };
}
