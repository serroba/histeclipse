import './style.css';

import { SpanStatusCode, trace } from '@opentelemetry/api';

import { startApp } from './app';
import { telemetryConfig } from './telemetry/config';
import { followBackSteps } from './ui/backStep';
import { errorMessage } from './util/errors';
import { reloadOnStaleBuild } from './util/staleBuild';

// A page opened before a deploy reloads once when a late part of it is gone.
reloadOnStaleBuild(window);
// Before the app listens for Back itself.
followBackSteps();

const root = document.querySelector<HTMLElement>('#app');
if (root === null) {
  throw new Error('Missing #app root element');
}

/** Loads the SDK alongside the app, never ahead of it; failures only cost the traces. */
function loadTelemetry(): Promise<void> {
  const config = telemetryConfig(import.meta.env);
  if (config === null) {
    return Promise.resolve();
  }
  return import('./telemetry/start')
    .then(({ startTelemetry }) => startTelemetry(config))
    .catch((error: unknown) => {
      console.warn('Telemetry disabled:', error);
    });
}

/** Records the app's start-up as one span once the SDK is ready (a no-op when it's off). */
function recordStart(started: Date, ended: Date, failed: boolean, failure: unknown): void {
  const span = trace.getTracer('histeclipse').startSpan('app.start', { startTime: started });
  if (failed) {
    span.setAttributes({ error: true, 'exception.slug': 'err-app-start-failed' });
    span.recordException(failure instanceof Error ? failure : String(failure));
    span.setStatus({ code: SpanStatusCode.ERROR, message: errorMessage(failure) });
  }
  span.end(ended);
}

/** Resolves with ms since navigation when the globe first draws; never, in the sky view. */
function whenGlobeRendered(appRoot: HTMLElement): Promise<number> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (appRoot.querySelector('[data-testid="globe"][data-rendered="true"]') !== null) {
        observer.disconnect();
        const at = performance.now();
        performance.measure('viewer.firstFrame', { start: 0, end: at });
        resolve(at);
      }
    });
    observer.observe(appRoot, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-rendered'],
    });
  });
}

/** From navigation to the globe's first frame: when the reader first sees something. */
function recordFirstRender(atMs: number): void {
  trace
    .getTracer('histeclipse')
    .startSpan('globe.first_render', { startTime: performance.timeOrigin })
    .end(performance.timeOrigin + atMs);
}

async function boot(appRoot: HTMLElement): Promise<void> {
  const telemetry = loadTelemetry();
  void Promise.all([whenGlobeRendered(appRoot), telemetry]).then(([atMs]) => {
    recordFirstRender(atMs);
  });
  const started = new Date();
  const bootStart = performance.now();
  const outcome = await startApp(appRoot).then(
    () => ({ failed: false, failure: undefined as unknown }),
    (error: unknown) => ({ failed: true, failure: error }),
  );
  const ended = new Date();
  if (!outcome.failed) performance.measure('viewer.boot', { start: bootStart });
  await telemetry;
  recordStart(started, ended, outcome.failed, outcome.failure);
  if (outcome.failed) {
    throw outcome.failure instanceof Error
      ? outcome.failure
      : new Error(errorMessage(outcome.failure));
  }
}

boot(root).catch((error: unknown) => {
  const box = document.createElement('div');
  box.className = 'fatal';
  const message = document.createElement('p');
  message.textContent = `Something went wrong while loading: ${errorMessage(error)}`;
  // A passing failure (a server's 503) should not leave the page stuck: one tap loads it again.
  const again = document.createElement('button');
  again.type = 'button';
  again.textContent = 'Try again';
  again.addEventListener('click', () => {
    window.location.reload();
  });
  box.append(message, again);
  root.replaceChildren(box);
  console.error(error);
});
