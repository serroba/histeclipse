/**
 * The problem collector itself (support.ts), on pages made here: no app, no data, no server.
 * What a test's own page.goto drops is not the page's fault; what the page drops itself is.
 */
import { collectProblems, expect, test } from './support';

const html = (script: string): { contentType: string; body: string } => ({
  contentType: 'text/html',
  body: `<!doctype html><title>probe</title><script>${script}</script>`,
});

test('a fetch the page being left starts as the test leaves is not the next page’s problem @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  // The old page asks for a frame once its index is in, as the plate boundaries do. The index
  // comes in only once the new page has been asked for, and the new page only once the frame
  // has been: the frame is asked for between the two and dropped on the new page's arrival.
  let leaving: () => void = () => undefined;
  const left = new Promise<void>((resolve) => {
    leaving = resolve;
  });
  let asked: () => void = () => undefined;
  const frameAsked = new Promise<void>((resolve) => {
    asked = resolve;
  });
  await page.route('**/probe/old.html', (route) =>
    route.fulfill(html("fetch('index.json').then(() => fetch('frame.json'));")),
  );
  await page.route('**/probe/index.json', async (route) => {
    await left;
    await route.fulfill({ contentType: 'application/json', body: '{}' });
  });
  await page.route('**/probe/frame.json', () => {
    asked();
  });
  await page.route('**/probe/new.html', async (route) => {
    leaving();
    await frameAsked;
    await route.fulfill(html(''));
  });
  await page.goto('./probe/old.html');
  const dropped = page.waitForEvent('requestfailed', (request) =>
    request.url().endsWith('/probe/frame.json'),
  );
  await page.goto('./probe/new.html');
  expect((await dropped).failure()?.errorText).toBe('net::ERR_ABORTED');
  expect(problems).toEqual([]);
});

test('a fetch the page drops itself is still its problem @acceptance', async ({ page }) => {
  const problems = collectProblems(page);
  await page.route('**/probe/held.json', () => undefined);
  await page.route('**/probe/page.html', (route) =>
    route.fulfill(
      html(
        "const asking = new AbortController(); fetch('held.json', { signal: asking.signal }).catch(() => undefined); setTimeout(() => asking.abort(), 100);",
      ),
    ),
  );
  const dropped = page.waitForEvent('requestfailed', (request) =>
    request.url().endsWith('/probe/held.json'),
  );
  await page.goto('./probe/page.html');
  await dropped;
  expect(problems).toEqual([expect.stringMatching(/^request failed: .*\/probe\/held\.json/)]);
});
