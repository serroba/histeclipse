/**
 * The aeons begin with Earth and the Moon forming (#1218): playing deep time from before the
 * giant impact opens the formation clock, which carries deep time along and hands back to it.
 */

import {
  collectProblems,
  expect,
  globeRendered,
  showDeepDetails,
  test,
  withoutSimulatedImpact,
} from './support';

// Preserve the original clean first visit while using the shared network setup.
test.use({ firstVisitTour: true });
test.beforeEach(({ page }) => withoutSimulatedImpact(page));

/** Deep time's moment, Ma, as the link has it. */
function maOf(url: string): number {
  return Number(new URL(url).searchParams.get('ma'));
}

test('playing the aeons from their oldest moment opens on Earth and the Moon forming, then plays on @acceptance', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given the aeons at their oldest moment', async () => {
    await page.goto('./?ma=4568&scale=eons');
    await globeRendered(page);
  });
  await test.step('When they play', async () => {
    await bar.getByRole('button', { name: 'Play', exact: true }).click();
  });
  await test.step('Then the formation clock opens at the first solids, saying whose studies say so', async () => {
    await expect(clock).toBeVisible();
    await expect(globe).toHaveAttribute('data-formation-clock', 'early');
    await expect(clock.locator('.strike-clock-when')).toHaveText(/after the first solids$/);
    await expect(clock.locator('.strike-clock-phase')).not.toBeEmpty();
    await expect(clock.locator('.strike-clock-sources a').first()).toHaveAttribute(
      'href',
      /^https:\/\/doi\.org\/10\./,
    );
  });
  await test.step('When they move it back to a million years in, Then the gas and dust ring the growing Earth (#1219)', async () => {
    // Moving the slider holds the clock there, however slowly the runner plays.
    await clock.locator('.strike-clock-range').fill('2');
    await expect(clock.locator('.strike-clock-when')).toHaveText(/^1 million years after/);
    await expect(globe).toHaveAttribute('data-formation-disc', 'gas');
  });
  await test.step('When it plays fast, Then deep time’s moment moves with it, past the impact', async () => {
    await clock.getByLabel('Speed').selectOption('fast');
    await clock.getByRole('button', { name: 'Play', exact: true }).click();
    await expect.poll(() => maOf(page.url()), { timeout: 30_000 }).toBeLessThan(4510);
  });
  await test.step('Then the globe draws the impact, and the Moon gathering from its debris (#180)', async () => {
    await expect(globe).toHaveAttribute('data-formation-impact', 'moon', { timeout: 30_000 });
    await expect(clock.locator('.strike-clock-drawn')).toContainText('Illustration:');
  });
  await test.step('When they move it on to near the Hadean’s end, the clock now running there, and play (#1731)', async () => {
    const range = clock.locator('.strike-clock-range');
    const end = Number(await range.getAttribute('max'));
    await range.fill(String(end * 0.995));
    await expect(clock.locator('.strike-clock-when')).toHaveText(/million years after/);
    // Moving it holds the clock; play goes on from there.
    await clock.getByRole('button', { name: 'Play', exact: true }).click();
  });
  await test.step('Then at its end it hands back to deep time, which plays on through the aeons', async () => {
    await expect(clock).toBeHidden({ timeout: 30_000 });
    await expect(globe).not.toHaveAttribute('data-formation-clock');
    await expect(globe).toHaveAttribute('data-formation-impact', 'off');
    await expect(globe).toHaveAttribute('data-formation-disc', 'off');
    await expect(bar.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await expect.poll(() => maOf(page.url()), { timeout: 30_000 }).toBeLessThan(4031);
  });
  expect(problems).toEqual([]);
});

test('closing the formation clock skips to after it, and deep time plays on (#1218)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given deep time playing from before a young impact', async () => {
    await page.goto('./?ma=4400&scale=eons&impact=young');
    await globeRendered(page);
    await bar.getByRole('button', { name: 'Play', exact: true }).click();
    await expect(clock).toBeVisible();
    await expect(page.getByTestId('globe')).toHaveAttribute('data-formation-clock', 'young');
  });
  await test.step('When Theia comes in, Then the globe draws it before the strike (#180)', async () => {
    await expect(clock).toHaveAttribute('data-phase', 'theia', { timeout: 20_000 });
    await expect(page.getByTestId('globe')).toHaveAttribute('data-formation-impact', 'theia');
  });
  await test.step('When they close the clock, Then deep time plays on from the Hadean’s end (#1731)', async () => {
    await clock.getByRole('button', { name: 'Close' }).click();
    await expect(clock).toBeHidden();
    await expect(bar.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
    await expect.poll(() => maOf(page.url())).toBeLessThanOrEqual(4031);
  });
  expect(problems).toEqual([]);
});

test('for a reader who asks for less motion, the aeons play without the formation clock (#1218)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const bar = page.getByRole('navigation', { name: 'Deep time' });
  await page.goto('./?ma=4568&scale=eons');
  await globeRendered(page);
  await bar.getByRole('button', { name: 'Play', exact: true }).click();
  await expect.poll(() => maOf(page.url())).toBeLessThan(4567);
  await expect(
    page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' }),
  ).toBeHidden();
});

test('how fast Earth grew is the reader’s choice, and the formation clock follows it (#1219)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given the aeons before the impact, Then the rail asks how fast Earth grew, slowly by default', async () => {
    await page.goto('./?ma=4540&scale=eons');
    await globeRendered(page);
    await expect(page.getByRole('button', { name: /^How fast Earth grew: Slow/ })).toBeVisible();
  });
  await test.step('When they pick the pebbles, Then the link keeps it', async () => {
    await page.getByRole('button', { name: /^How fast Earth grew/ }).click();
    await page.getByRole('button', { name: /^Fast: pebbles/ }).click();
    await expect(page).toHaveURL(/growth=fast/);
  });
  await test.step('When they play, Then the clock draws Earth growing as the pebbles have it', async () => {
    await page
      .getByRole('navigation', { name: 'Deep time' })
      .getByRole('button', { name: 'Play', exact: true })
      .click();
    await expect(clock).toBeVisible();
    await expect(globe).toHaveAttribute('data-formation-growth', 'fast');
  });
  await test.step('After the impact the rail no longer asks', async () => {
    await page.goto('./?ma=4500&scale=eons&growth=fast');
    await globeRendered(page);
    await expect(page.getByRole('button', { name: /^How fast Earth grew/ })).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('how the impact went is the reader’s choice, and the formation clock draws it (#1220)', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given the aeons before the impact, Then the rail asks how it went, canonical by default', async () => {
    await page.goto('./?ma=4520&scale=eons');
    await globeRendered(page);
    await expect(
      page.getByRole('button', { name: /^How the impact went: Canonical/ }),
    ).toBeVisible();
  });
  await test.step('When they pick two half-Earths, Then the link keeps it', async () => {
    await page.getByRole('button', { name: /^How the impact went/ }).click();
    await page.getByRole('button', { name: /^Half-Earths/ }).click();
    await expect(page).toHaveURL(/theia=halfEarths/);
  });
  await test.step('When they play to Theia coming in, Then the clock tells and draws that hit, on its paper’s say-so', async () => {
    await page
      .getByRole('navigation', { name: 'Deep time' })
      .getByRole('button', { name: 'Play', exact: true })
      .click();
    await expect(clock).toBeVisible();
    await expect(globe).toHaveAttribute('data-formation-theia', 'halfEarths');
    await expect(clock).toHaveAttribute('data-phase', 'theia', { timeout: 30_000 });
    await expect(clock.locator('.strike-clock-text')).toContainText('as large as the proto-Earth');
    await expect(clock.locator('.strike-clock-sources')).toContainText('Canup 2012');
  });
  expect(problems).toEqual([]);
});

test('a reader who asks for less motion watches Earth and the Moon form from the milestone’s card (#1218)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const problems = collectProblems(page);
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await page.goto('./?ma=4510&scale=eons');
  await globeRendered(page);
  await showDeepDetails(page);
  await page.getByTestId('deep-milestones').locator('summary').click();
  await page.getByRole('button', { name: 'Watch Earth and the Moon form' }).first().click();
  await expect(clock).toBeVisible();
  // From the start, the moment shown being past the impact.
  await expect(page.getByTestId('globe')).toHaveAttribute('data-formation-clock', 'early');
  await clock.getByRole('button', { name: 'Close' }).click();
  await expect(clock).toBeHidden();
  expect(problems).toEqual([]);
});

test('on a phone the formation clock opens folded, the globe showing above it, its words a tap away (#1243) @mobile', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobile', 'a phone, where the words would cover the globe');
  const problems = collectProblems(page);
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given the aeons at their oldest moment, on a phone', async () => {
    await page.goto('./?ma=4568&scale=eons');
    await globeRendered(page);
  });
  await test.step('When they play', async () => {
    await page
      .getByRole('navigation', { name: 'Deep time' })
      .getByRole('button', { name: 'Play', exact: true })
      .click();
  });
  await test.step('Then the clock opens folded: the moment, the slider and Play, low on the screen', async () => {
    await expect(clock).toBeVisible();
    await expect(clock.locator('.strike-clock-when')).toBeVisible();
    await expect(clock.locator('.strike-clock-range')).toBeVisible();
    await expect(clock.locator('.strike-clock-text')).toBeHidden();
    const box = await clock.boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(box?.y ?? 0).toBeGreaterThan(height * 0.55);
  });
  await test.step('When the reader taps More, Then the phase’s words and sources show', async () => {
    await clock.getByRole('button', { name: 'More' }).click();
    await expect(clock.locator('.strike-clock-text')).toBeVisible();
    await expect(clock.locator('.strike-clock-sources a').first()).toBeVisible();
    await expect(clock.getByRole('button', { name: 'Less' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
  expect(problems).toEqual([]);
});

test('after the impact the clock comes in close to watch Earth cool: melt, crust, then the first ocean (#1730)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await page.goto('./?ma=4568&scale=eons');
  await globeRendered(page);
  await page
    .getByRole('navigation', { name: 'Deep time' })
    .getByRole('button', { name: 'Play', exact: true })
    .click();
  await expect(clock).toBeVisible();
  // Moving the slider holds the clock there, however slowly the runner plays.
  const range = clock.locator('.strike-clock-range');
  await test.step('A thousand years after the impact the surface is still open melt', async () => {
    await range.fill('11.7');
    await expect(clock.locator('.strike-clock-when')).toHaveText(/years after the impact$/);
    await expect(globe).toHaveAttribute('data-cooling-skin', 'magma');
  });
  await test.step('Hundreds of thousands of years on, crust closes over it', async () => {
    await range.fill('14.5');
    await expect(globe).toHaveAttribute('data-cooling-skin', 'crust');
  });
  await test.step('Once the surface has frozen, the steam has rained out into an ocean', async () => {
    await range.fill('15.6');
    await expect(globe).toHaveAttribute('data-cooling-skin', 'ocean');
    await expect(clock.locator('.strike-clock-drawn')).toContainText(
      'Earth’s cooling is drawn close up',
    );
  });
  await test.step('Above the slider, the surface temperature: the models, and what the zircons say (#1733)', async () => {
    // On a phone the clock opens folded: its words and records a tap away (#1243).
    const more = clock.getByRole('button', { name: 'More' });
    if (await more.isVisible()) await more.click();
    const picks = clock.getByRole('group', { name: 'Measured record' });
    await expect(picks.getByRole('button', { name: 'Magma to ice' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await picks.getByRole('button', { name: 'The ocean' }).click();
    await expect(
      clock.getByText('Earth’s surface temperature once the ocean is down'),
    ).toBeVisible();
  });
  await test.step('Closed, the cooling is taken away', async () => {
    await clock.getByRole('button', { name: 'Close' }).click();
    await expect(globe).toHaveAttribute('data-cooling-skin', 'off');
  });
  expect(problems).toEqual([]);
});

test('late in the Hadean an impact boils the ocean away, and it rains back (#1732)', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const clock = page.getByRole('dialog', { name: 'Earth and the Moon forming, in their own time' });
  await test.step('Given deep time playing from just before the first boiling drawn', async () => {
    await page.goto('./?ma=4215&scale=eons');
    await globeRendered(page);
    await page
      .getByRole('navigation', { name: 'Deep time' })
      .getByRole('button', { name: 'Play', exact: true })
      .click();
    await expect(clock).toBeVisible();
    await expect(clock.locator('.strike-clock-drawn')).toContainText('Two impacts boil the ocean');
  });
  await test.step('Then the impact strikes, the clock slows, and the ocean boils into steam', async () => {
    await expect(globe).toHaveAttribute('data-impact-worldwide', 'true', { timeout: 30_000 });
    await expect(globe).toHaveAttribute('data-cooling-boil', 'on', { timeout: 30_000 });
  });
  await test.step('Then it rains back into the ocean', async () => {
    // The clock slows through the boiling, and on the nightly runner's software graphics it
    // plays a second for every three or four (#1924).
    await expect(globe).toHaveAttribute('data-cooling-boil', 'off', { timeout: 60_000 });
  });
  expect(problems).toEqual([]);
});
