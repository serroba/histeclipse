/** Passive counters for the Chromium session already used to block test telemetry. */
import type { CDPSession } from '@playwright/test';
import providers from '../src/data/scientificProviders.json' with { type: 'json' };

export const sites = ['viewer', 'earth', 'universe', 'localhost'] as const;
type Site = (typeof sites)[number];

function siteOf(url: string): Site | undefined {
  if (url.startsWith('https://histeclipse.limits.world/')) return 'viewer';
  if (url.startsWith(providers.earth.root)) return 'earth';
  if (url.startsWith(providers.universe.root)) return 'universe';
  if (url.startsWith('http://localhost:4173/') || url.startsWith('http://127.0.0.1:4174/'))
    return 'localhost';
  return undefined;
}

function counter() {
  return { bytes: 0, measured: 0, cached: 0, unverified: 0, failed: 0, pending: 0 };
}
export type Transfer = Record<Site, ReturnType<typeof counter>>;

export function emptyTransfer(): Transfer {
  return { viewer: counter(), earth: counter(), universe: counter(), localhost: counter() };
}

// A redirect reuses the request ID. Treat each hop separately and retain no URLs.
// Playwright route.fulfill can return a real encoded length with no remote endpoint.
export class PageTransfer {
  private readonly inflight = new Map<
    string,
    { count: ReturnType<typeof counter>; network: boolean; cached: boolean }
  >();
  private readonly totals: Transfer;

  constructor(totals: Transfer) {
    this.totals = totals;
  }

  start(id: string, url: string, redirectedBytes?: number): void {
    this.finish(id, redirectedBytes);
    const site = siteOf(url);
    if (site === undefined) return;
    const count = this.totals[site];
    count.pending++;
    this.inflight.set(id, { count, network: false, cached: false });
  }

  response(id: string, remote: string | undefined, cached: boolean): void {
    const item = this.inflight.get(id);
    if (item === undefined) return;
    item.network = Boolean(remote);
    item.cached ||= cached;
  }

  finish(id: string, bytes?: number, failed = false): void {
    const item = this.inflight.get(id);
    if (item === undefined) return;
    this.inflight.delete(id);
    const count = item.count;
    count.pending--;
    if (failed) count.failed++;
    else if (item.cached) count.cached++;
    else if (!item.network || bytes === undefined || !Number.isSafeInteger(bytes) || bytes < 0)
      count.unverified++;
    else {
      count.measured++;
      count.bytes += bytes;
    }
  }
}

export function observeTransfer(network: CDPSession, totals: Transfer): void {
  const page = new PageTransfer(totals);
  network.on('Network.requestWillBeSent', ({ requestId, request, redirectResponse }) => {
    if (redirectResponse !== undefined)
      page.response(
        requestId,
        redirectResponse.remoteIPAddress,
        redirectResponse.fromDiskCache === true,
      );
    page.start(requestId, request.url, redirectResponse?.encodedDataLength);
  });
  network.on('Network.requestServedFromCache', ({ requestId }) => {
    page.response(requestId, undefined, true);
  });
  network.on('Network.responseReceived', ({ requestId, response }) => {
    page.response(
      requestId,
      response.remoteIPAddress,
      response.fromDiskCache === true ||
        response.fromServiceWorker === true ||
        response.fromPrefetchCache === true,
    );
  });
  network.on('Network.loadingFailed', ({ requestId }) => {
    page.finish(requestId, undefined, true);
  });
  network.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    page.finish(requestId, encodedDataLength);
  });
}

export const transferAnnotation = 'browser-transfer-v1';

export function readTransfer(raw: string | undefined): Transfer | null {
  if (raw === undefined) return null;
  try {
    const data = JSON.parse(raw) as Transfer;
    const valid = sites.every((site) =>
      Object.keys(counter()).every((key) => {
        const value = data[site][key as keyof ReturnType<typeof counter>];
        return Number.isSafeInteger(value) && value >= 0;
      }),
    );
    return valid ? data : null;
  } catch {
    return null;
  }
}

export function publicBytes(transfer: Transfer): number {
  return transfer.viewer.bytes + transfer.earth.bytes + transfer.universe.bytes;
}

interface Attempt {
  file: string;
  retry: number;
  status: string;
  transfer: Transfer | null;
}

interface TransferReport {
  totals: Transfer;
  retryBytes: Record<Site, number>;
  missing: number;
  publicBytes: number;
  publicLimit: number;
  warnings: string[];
}

// Decimal bytes, advisory per job. Keep even failed attempts and retries visible.
export function transferReport(
  attempts: readonly Attempt[],
  live: boolean,
  fullProduction: boolean,
): TransferReport {
  const totals = emptyTransfer();
  const retryBytes = { viewer: 0, earth: 0, universe: 0, localhost: 0 };
  let missing = 0;
  let earthLimit = 0;
  let universeLimit = 0;
  let unexpectedProvider = false;
  for (const { file, retry, status, transfer } of attempts) {
    if (transfer === null) {
      if (status !== 'skipped') missing++;
      continue;
    }
    // Only these integration specs use hosted detail beyond the small pinned
    // fixtures. A neighbouring test in the same shard gets no allowance.
    if (!live) {
      if (file === 'yearsWindow.spec.ts' || file === 'reliefTiles.spec.ts') earthLimit = 1_000_000;
      else if (transfer.earth.bytes > 0) unexpectedProvider = true;
      if (['cosmicClock.spec.ts', 'cosmicJourney.spec.ts', 'cosmicWeb.spec.ts'].includes(file))
        universeLimit = 25_000_000;
      else if (transfer.universe.bytes > 0) unexpectedProvider = true;
    }
    for (const site of sites) {
      const dest = totals[site];
      const src = transfer[site];
      dest.bytes += src.bytes;
      dest.measured += src.measured;
      dest.cached += src.cached;
      dest.unverified += src.unverified;
      dest.failed += src.failed;
      dest.pending += src.pending;
      if (retry > 0) retryBytes[site] += src.bytes;
    }
  }
  const publicLimit = !live
    ? earthLimit + universeLimit
    : fullProduction
      ? 1_000_000_000
      : 150_000_000;
  const bytes = publicBytes(totals);
  const warnings: string[] = [];
  if (live) {
    if (bytes > publicLimit) warnings.push('Public browser transfer exceeded this job’s budget.');
  } else {
    if (totals.viewer.bytes > 0) warnings.push('A local test downloaded from the public viewer.');
    if (unexpectedProvider)
      warnings.push('An unexpected local test downloaded from an Earth or Universe provider.');
    if (earthLimit > 0 && totals.earth.bytes > earthLimit)
      warnings.push('Earth transfers exceeded 1 MB in a local job.');
    if (universeLimit > 0 && totals.universe.bytes > universeLimit)
      warnings.push('Universe transfers exceeded 25 MB in a local job.');
  }
  if (missing > 0) warnings.push('Some executed attempts have no browser transfer counters.');
  return { totals, retryBytes, missing, publicBytes: bytes, publicLimit, warnings };
}
