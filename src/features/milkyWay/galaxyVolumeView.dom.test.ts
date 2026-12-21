// @vitest-environment happy-dom
import { Matrix4, Vector3 } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareBody, type PreparedBody } from './volumeMaps';
import type { Projection } from '../../globe/galaxyProjection';
import type { LayerHost } from '../../globe/layerHost';
import type { BuildReply, BuildRequest, WorkerRequest, Pixels } from './galaxyBuild';
import { galaxyBodies, picturePixels, shownInView, workerBuild } from './galaxyVolumeView';
import { NEIGHBOURS } from './neighbours';
import { placePicture } from './pictureInSpace';
import type { Shown } from './picturePass';

const galaxy = (id: string) => {
  const found = NEIGHBOURS.find((item) => item.id === id);
  if (found === undefined) throw new Error(id);
  return found;
};
const placed = placePicture({ ra: 202.47, dec: 47.2, width: 500, height: 400, up: 0 }, 28);
const pixels = (): Pixels => ({ width: 1, height: 1, rgba: new Uint8ClampedArray(4) });
const built = prepareBody({
  id: 'm51',
  frame: {
    centre: [1, 1, 1],
    axes: [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ],
  },
  old: null,
  young: null,
  dust: null,
  reddening: [1, 1, 1],
  layers: {
    old: { kind: 'exponential', height: 1 },
    young: { kind: 'exponential', height: 1 },
    dust: { kind: 'exponential', height: 1 },
  },
  round: [],
  box: [1, 1, 1],
  focus: 1,
});

/** Lets the build's awaited steps run. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('building a body', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('delegates M51 image decode to the worker when a worker canvas is available', async () => {
    vi.stubGlobal('OffscreenCanvas', vi.fn());
    vi.stubGlobal('createImageBitmap', vi.fn());
    const load = vi.fn(() => Promise.resolve(pixels()));
    const build = vi.fn(() => Promise.resolve([built]));
    const bodies = galaxyBodies(vi.fn(), load, build);
    bodies(galaxy('m51'), 'https://example.org/m51.webp', placed);
    await settle();
    expect(build).toHaveBeenCalledWith(
      expect.objectContaining({ url: 'https://example.org/m51.webp' }),
    );
    expect(load).not.toHaveBeenCalled();
  });
  it('still builds in a worker when only the page can decode the mosaic', async () => {
    vi.stubGlobal('OffscreenCanvas', vi.fn());
    vi.stubGlobal('createImageBitmap', vi.fn());
    const load = vi.fn(() => Promise.resolve(pixels()));
    const build = vi
      .fn()
      .mockRejectedValueOnce(new Error('Worker decode unavailable'))
      .mockResolvedValueOnce([built]);
    const bodies = galaxyBodies(vi.fn(), load, build);
    bodies(galaxy('m51'), 'https://example.org/m51.webp', placed);
    await settle();
    expect(load).toHaveBeenCalledOnce();
    expect(build).toHaveBeenLastCalledWith(expect.objectContaining({ pixels: pixels() }));
    expect(bodies(galaxy('m51'), 'https://example.org/m51.webp', placed)).toEqual([built]);
  });
  it('reads the picture once, has it built, and says when it is ready', async () => {
    vi.stubGlobal('OffscreenCanvas', undefined);
    const ready = vi.fn();
    const load = vi.fn(() => Promise.resolve(pixels()));
    const build = vi.fn<(request: WorkerRequest) => Promise<PreparedBody[]>>(() =>
      Promise.resolve([built]),
    );
    const bodies = galaxyBodies(ready, load, build);
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    await settle();
    await settle();
    expect(load).toHaveBeenCalledOnce();
    expect(ready).toHaveBeenCalledOnce();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toEqual([built]);
    // Only what the build needs goes to it: no card text.
    const { ra, dec, distanceMly, positionAngle } = galaxy('m51');
    expect(build.mock.lastCall?.[0]).toMatchObject({
      id: 'm51',
      galaxy: { ra, dec, distanceMly, positionAngle },
    });
    expect(Object.keys(build.mock.lastCall?.[0].galaxy ?? {})).toHaveLength(4);
    // A galaxy with no body is not built.
    expect(bodies(galaxy('m31'), '/m31.webp', placed)).toBeNull();
    expect(load).toHaveBeenCalledOnce();
  });

  it('keeps the flat picture when the picture cannot be read', async () => {
    vi.stubGlobal('OffscreenCanvas', undefined);
    const ready = vi.fn();
    const bodies = galaxyBodies(
      ready,
      () => Promise.reject(new Error('gone')),
      () => Promise.resolve([built]),
    );
    bodies(galaxy('m51'), '/m51.webp', placed);
    await settle();
    expect(bodies(galaxy('m51'), '/m51.webp', placed)).toBeNull();
    expect(ready).not.toHaveBeenCalled();
  });

  it('cannot read a picture without a canvas', async () => {
    await expect(picturePixels('data:image/png;base64,')).rejects.toThrow();
  });
});

/** A worker that records what it is sent, and answers as the test tells it. */
class FakeWorker extends EventTarget {
  static started: FakeWorker[] = [];
  readonly sent: { message: unknown; transfer: Transferable[] }[] = [];
  readonly terminate = vi.fn();
  readonly url: URL | undefined;
  readonly options: WorkerOptions | undefined;
  constructor(url?: URL, options?: WorkerOptions) {
    super();
    this.url = url;
    this.options = options;
    FakeWorker.started.push(this);
  }
  postMessage(message: unknown, transfer: Transferable[]) {
    this.sent.push({ message, transfer });
  }
  reply(data: BuildReply) {
    this.dispatchEvent(new MessageEvent('message', { data }));
  }
}

describe('building in a worker', () => {
  const request = (): BuildRequest => ({
    id: 'm51',
    pixels: pixels(),
    place: { centre: [1, 0, 0], right: [0, 1, 0], up: [0, 0, 1] },
    galaxy: { ra: 0, dec: 0, distanceMly: 1, positionAngle: null },
  });
  const fake = () => {
    const worker = new FakeWorker();
    return { worker, build: workerBuild(() => worker as unknown as Worker) };
  };

  it('hands the pixels over, takes the bodies back, and ends the worker', async () => {
    const { worker, build } = fake();
    const asked = request();
    const bodies = build(asked);
    expect(worker.sent[0]?.message).toBe(asked);
    expect(worker.sent[0]?.transfer).toEqual([asked.pixels.rgba.buffer]);
    worker.reply({ bodies: [built] });
    await expect(bodies).resolves.toEqual([built]);
    expect(worker.terminate).toHaveBeenCalledOnce();
  });

  it('fails, ending the worker, when the build fails or the worker does', async () => {
    const failed = fake();
    const refused = failed.build(request());
    failed.worker.reply({ error: 'No body for m51' });
    await expect(refused).rejects.toThrow('No body for m51');
    const broken = fake();
    const crashed = broken.build(request());
    broken.worker.dispatchEvent(new Event('error'));
    await expect(crashed).rejects.toThrow('worker failed');
    expect(broken.worker.terminate).toHaveBeenCalledOnce();
  });

  it('fails where no worker can start', async () => {
    const build = workerBuild(() => {
      throw new Error('No workers here');
    });
    await expect(build(request())).rejects.toThrow('No workers here');
  });

  it('starts the build’s own worker, as a module', () => {
    vi.stubGlobal('Worker', FakeWorker);
    FakeWorker.started = [];
    void workerBuild()(request());
    vi.unstubAllGlobals();
    const [worker] = FakeWorker.started;
    expect(worker?.url?.pathname).toMatch(/galaxyBuild\.worker\.ts$/);
    expect(worker?.options).toEqual({ type: 'module' });
  });
});

describe('showing the selection', () => {
  function setup(bodies: readonly PreparedBody[] | null) {
    const host = {
      drawOver: vi.fn<LayerHost['drawOver']>(),
      renderToTexture: vi.fn<LayerHost['renderToTexture']>(),
      requestRender: vi.fn(),
      maxAnisotropy: 1,
      container: document.createElement('div'),
    };
    const shown = shownInView(host, vi.fn(), () => bodies);
    const view = (pixels: number): Projection => ({
      width: 900,
      height: 600,
      matrix: new Matrix4(),
      eye: new Vector3(),
      stretch: 1,
      closer: 1,
      horizonMly: 46_186,
      project: () => ({ x: 450, y: 300, scale: pixels }),
    });
    return { host, shown, view };
  }
  const selection: Shown = { id: 'galaxy-m51', placed, url: '/m51.webp' };

  it('draws a built body in place of the picture, round from every side', () => {
    const { host, shown, view } = setup([built]);
    expect(shown.draw(view(1e6), selection, galaxy('m51'))).toBe(1);
    expect(host.container.dataset['bodyVolume']).toBe('galaxy-m51');
    expect(host.renderToTexture).toHaveBeenCalledOnce();
    // Too small on screen to show: the marker stays.
    expect(shown.draw(view(1), selection, galaxy('m51'))).toBe(0);
    expect(host.container.dataset['bodyVolume']).toBeUndefined();
    shown.dispose();
  });

  it('draws the picture while there is no body', () => {
    const { host, shown, view } = setup(null);
    host.container.dataset['bodyVolume'] = 'old';
    expect(shown.draw(view(1e6), selection, galaxy('m51'))).toBe(0);
    expect(host.container.dataset['bodyVolume']).toBeUndefined();
    expect(shown.draw(view(1e6), null, undefined)).toBe(0);
    expect(host.renderToTexture).not.toHaveBeenCalled();
  });
});
