/** The prebuilt model and its M51 reconstruction fallback (#2479). Local, opt-in. */
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import type { CDPSession, Page } from '@playwright/test';
import { test, expect } from '../support';
import { observeWorker, timings, type Mark } from './galaxyProbe';
import { galaxyHistory } from './history';
import { refreshRate } from './measure';
import { installProbe, type Probe } from './probe';

const out = 'test-results/rendering-audit';
const picture = 'pictures/hubble/heic0506a.webp';

function observeVisit(worker: string): void {
  performance.mark('m51:start');
  const fallback = new URL(location.href).searchParams.has('fallback');
  if (fallback) {
    window.Worker = class extends Worker {
      constructor(url: URL | string, options?: WorkerOptions) {
        if (String(url).includes('/stellar.worker-')) throw new Error('Simulated missing model');
        const build = String(url).includes('/galaxyBuild.worker-');
        super(build ? worker : url, options);
        if (build)
          this.addEventListener('message', (event: MessageEvent<{ bodies: { id: string }[] }>) => {
            performance.mark('m51:received');
            Object.assign(window, { galaxyBodies: event.data.bodies.map((body) => body.id) });
          });
      }
    };
  }
  addEventListener('click', () => performance.mark('m51:zoom'), { once: true, capture: true });
  const observer = new MutationObserver(() => {
    const landed = document.querySelector('[data-framed=close]');
    if (landed && performance.getEntriesByName('m51:landed').length === 0)
      performance.mark('m51:landed');
    if (landed?.getAttribute('data-body-volume') === 'm51') {
      observer.disconnect();
      requestAnimationFrame(() => performance.mark('m51:frame'));
    }
  });
  observer.observe(document, {
    subtree: true,
    attributeFilter: ['data-body-volume', 'data-framed'],
  });
}

async function visit(page: Page, session: CDPSession, cache: 'stellar' | 'miss' | 'hit') {
  const marks: Mark[] = [];
  const collect = ({ value }: { value: unknown[] }) => {
    marks.push(...(value as Mark[]).filter((e) => e.name.startsWith('m51:')));
  };
  session.on('Tracing.dataCollected', collect);
  await session.send('Tracing.start', { categories: '-*,blink.user_timing' });
  await page.goto('./?cosmos=galaxy-m51' + (cache === 'stellar' ? '' : '&fallback'));
  const globe = page.getByTestId('globe');
  const camera = () =>
    new URL(page.url()).searchParams
      .get('cam')
      ?.split(',')
      .map((n) => Number(n).toPrecision(9));
  await expect.poll(() => Number(camera()?.[2]), { timeout: 15000 }).toBe(1.6e16);
  const previous = camera();
  await page.getByRole('button', { name: 'Zoom to galaxy' }).click();
  await page.waitForFunction(
    () => performance.getEntriesByName('m51:frame').length > 0,
    undefined,
    { timeout: 30000 },
  );
  const metrics = await session.send('Performance.getMetrics');
  const complete = new Promise<void>((resolve) =>
    session.once('Tracing.tracingComplete', () => {
      resolve();
    }),
  );
  await session.send('Tracing.end');
  await complete;
  session.off('Tracing.dataCollected', collect);
  if (cache === 'stellar') {
    const small = await page.evaluate(() => Math.min(innerWidth, innerHeight) <= 740);
    await expect(globe).toHaveAttribute('data-stellar-count', small ? '704364' : '2347880');
  } else
    expect(await page.evaluate(() => Reflect.get(window, 'galaxyBodies') as string[])).toEqual([
      'm51-ngc5195',
      'm51',
    ]);
  const blockingMs = await page.evaluate(() =>
    PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')
      ? (Reflect.get(window, '__renderingProbe') as Probe).take().longFrames.blockingMs
      : null,
  );
  await page.goBack();
  await expect(globe).toHaveAttribute('data-framed', 'earth', { timeout: 20000 });
  await expect.poll(camera).toEqual(previous);
  expect(await globe.getAttribute('data-body-volume')).toBeNull();
  return {
    cache,
    marks,
    ...timings(marks, cache),
    blockingMs,
    heapBytes: metrics.metrics.find((m) => m.name === 'JSHeapUsedSize')?.value ?? null,
  };
}

test('Whirlpool worker and prebuilt model', async ({ page, browser, baseURL }, info) => {
  test.skip(process.env['GALAXY'] !== '1', 'Local galaxy audit');
  const repeats = Number(process.env['REPEATS'] ?? 3);
  if (!Number.isSafeInteger(repeats) || repeats < 1) throw new Error('Invalid REPEATS');
  test.setTimeout(120000 * repeats);
  if (baseURL?.startsWith('http://127.0.0.1:') !== true) throw new Error('Use localhost');
  const session = await page.context().newCDPSession(page);
  await session.send('Network.enable');
  await session.send('Network.setBlockedURLs', { urls: ['https://*'] });
  await session.send('Performance.enable');
  const refreshHz = await refreshRate(page);
  const cpuThrottle = info.project.name === 'phone' ? 4 : 1;
  await session.send('Emulation.setCPUThrottlingRate', { rate: cpuThrottle });
  const assets = readdirSync('dist/assets');
  const original = assets.find((file) => /^galaxyBuild\.worker-.*\.js$/.test(file));
  if (original === undefined) throw new Error('Run pnpm build first');
  const worker = '/assets/audit-' + randomUUID() + '.js';
  const source = readFileSync('dist/assets/' + original, 'utf8');
  writeFileSync(
    'dist' + worker,
    '(' + observeWorker.toString() + ')(' + JSON.stringify(picture) + ');\n' + source,
  );
  try {
    await page.addInitScript(installProbe);
    await page.addInitScript(observeVisit, worker);
    const samples = [];
    for (let run = 0; run < repeats; run++) {
      for (const cache of ['stellar', 'miss', 'hit'] as const) {
        if (cache !== 'hit') {
          await session.send('Network.clearBrowserCache');
          await session.send('Storage.clearDataForOrigin', {
            origin: new URL(baseURL).origin,
            storageTypes: 'indexeddb',
          });
        }
        samples.push(await visit(page, session, cache));
      }
    }
    const bytes = readFileSync('dist/' + picture);
    const input = {
      picture,
      // Vite's content hashes identify the inputs to the prebuilt control.
      stellar: assets
        .filter(
          (file) =>
            /^(field|stars|deep)-.*\.bin$/.test(file) &&
            !(info.project.name === 'phone' && file.startsWith('deep-')),
        )
        .sort(),
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      ...(await page.evaluate(async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        return { width: image.naturalWidth, height: image.naturalHeight };
      }, picture)),
    };
    const environment = {
      commit: process.env['AUDIT_COMMIT'] ?? 'unknown',
      host: { platform: process.platform, arch: process.arch, cpu: cpus()[0]?.model ?? null },
      browser: browser.version(),
      gpu: await page.evaluate(() => (Reflect.get(window, '__renderingProbe') as Probe).gpu()),
      viewport: page.viewportSize(),
      deviceScaleFactor: info.project.use.deviceScaleFactor ?? 1,
      cpuThrottle,
      refreshHz,
      cache: 'empty HTTP and IndexedDB on stellar and miss, retained on hit',
    };
    mkdirSync(out, { recursive: true });
    const details = { scenario: 'M51', project: info.project.name, input, environment };
    const base = out + '/' + details.project + '-galaxy';
    writeFileSync(base + '.json', JSON.stringify({ ...details, samples }, null, 2));
    writeFileSync(
      base + '.summary.json',
      JSON.stringify({ ...details, ...galaxyHistory(details.project, samples) }, null, 2),
    );
  } finally {
    unlinkSync('dist' + worker);
  }
});
