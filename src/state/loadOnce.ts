/**
 * A layer's data, fetched once when first wanted (#762): what its chip says while it loads or
 * after it failed, with Try again. A failed load waits for Try again; it is not fetched again at
 * every moment shown, as time plays.
 */

import type { LayerLoad } from './activeLayers';
import { errorMessage } from '../util/errors';

type LoadStatus = 'idle' | 'loading' | 'failed' | 'loaded';

export interface LoadOnce<T> {
  /** The data, once loaded. */
  value(): T | null;
  status(): LoadStatus;
  /** Fetch it, unless it is loaded, loading, or failed and waiting for Try again. */
  want(): void;
  /** For the feature's `load()`: how it stands while `on` and not loaded, else null. */
  report(on: boolean): LayerLoad | null;
}

export interface LoadOnceOptions<T> {
  readonly fetch: () => Promise<T>;
  /** What is loaded, as the reader is told it failed: "the ozone record". */
  readonly what: string;
  /**
   * Told when it failed; asked to refresh when the load ends, either way, and on Try again, so
   * the moment and the chips say so.
   */
  readonly context: { notify(message: string, retry?: () => void): void; refresh(): void };
  /**
   * A part with no chip (#1130): the notice that it failed offers Try again instead, so a failed
   * load still waits for the reader rather than being asked again at every moment.
   */
  readonly retryInNotice?: boolean;
  /**
   * The whole notice in everyday words, in place of "Could not load…" and the error's own text
   * (#2309), where that would mean nothing to the reader.
   */
  readonly told?: string;
}

export function loadOnce<T>(options: LoadOnceOptions<T>): LoadOnce<T> {
  let value: T | null = null;
  let status: LoadStatus = 'idle';

  function want(): void {
    if (status !== 'idle') return;
    status = 'loading';
    options.fetch().then(
      (loaded) => {
        value = loaded;
        status = 'loaded';
        options.context.refresh();
      },
      (error: unknown) => {
        status = 'failed';
        const message = options.told ?? `Could not load ${options.what}: ${errorMessage(error)}`;
        if (options.retryInNotice === true) options.context.notify(message, retry);
        else options.context.notify(message);
        options.context.refresh();
      },
    );
  }

  function retry(): void {
    if (status !== 'failed') return;
    status = 'idle';
    want();
    options.context.refresh();
  }

  return {
    value: () => value,
    status: () => status,
    want,
    report(on) {
      if (!on) return null;
      if (status === 'loading') return { state: 'loading' };
      if (status === 'failed') return { state: 'failed', retry };
      return null;
    },
  };
}

/**
 * One chip's load for a layer with several files: failed if any failed (Try again retries
 * those), else loading if any is on its way, else null.
 */
export function reportAll(
  on: boolean,
  loads: readonly Pick<LoadOnce<unknown>, 'report'>[],
): LayerLoad | null {
  const reports = loads.flatMap((load) => {
    const report = load.report(on);
    return report === null ? [] : [report];
  });
  const failed = reports.flatMap((report) => (report.state === 'failed' ? [report] : []));
  if (failed.length > 0) {
    return {
      state: 'failed',
      retry: () => {
        for (const each of failed) each.retry();
      },
    };
  }
  return reports.length > 0 ? { state: 'loading' } : null;
}
