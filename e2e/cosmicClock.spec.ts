// The universe's clock among the galaxies (#1950) plays from the hot Big Bang to today,
// space drawn as stretched as it was then, and a link keeps the age.

import { collectProblems, expect, globeRendered, test } from './support';

test('out at the cosmic web, the universe plays from the hot Big Bang back to today, and a link keeps the age (#1950) @acceptance @mobile', async ({
  page,
}) => {
  test.slow();
  const problems = collectProblems(page);
  const clock = page.getByRole('group', { name: 'The universe’s clock' });
  const header = page.locator('.hud-cosmic-age');
  const age = () => new URL(page.url()).searchParams.get('ageGyr');
  await test.step('Given the cosmic web today', async () => {
    await page.goto('./?cam=0,0.28,3.3e19&layers=');
    await globeRendered(page);
    await expect(clock).toBeVisible();
    await expect(header).toHaveText('13.8 billion years since the Big Bang');
    await expect(page.getByLabel('Year', { exact: true })).toBeHidden();
    // On a phone the moments wait behind a button.
    const moments = clock.getByRole('button', { name: 'Moments and sources' });
    if (await moments.isVisible()) await moments.click();
  });
  await test.step('The earliest galaxy and its source survive reopening the shared age', async () => {
    const first = clock.locator('[data-mark="earliest-galaxy"]');
    await first.click();
    await expect.poll(age).toBe('0.2829');
    await expect(first).toHaveAttribute('data-current', '');
    await expect(clock).toContainText('MoM-z14');
    await page.reload();
    await globeRendered(page);
    const moments = clock.getByRole('button', { name: 'Moments and sources' });
    if (!(await first.isVisible())) await moments.click();
    await expect(first).toHaveAttribute('data-current', '');
    await expect(clock.getByRole('link', { name: /Naidu/ })).toBeVisible();
  });
  await test.step('When they pick the Sun forming, Then the age and its source show, and the address keeps it', async () => {
    await clock.getByRole('button', { name: 'Sun forms' }).click();
    await expect(header).toHaveText('9.2 billion years since the Big Bang');
    await expect(clock.getByRole('link', { name: 'Connelly et al. 2012' })).toBeVisible();
    await expect.poll(age).toBe('9.219');
  });
  await test.step('When they pick the oldest light, Then its sphere glows, sourced, seen closer (#1951)', async () => {
    await clock.getByRole('button', { name: 'Oldest light' }).click();
    await expect(header).toHaveText('372,000 years since the Big Bang');
    await expect(clock.locator('.cosmic-light')).toContainText('filled with this glow, at about');
    await expect(
      clock
        .locator('.cosmic-light')
        .getByRole('link', { name: 'ESA/Planck and the Planck Collaboration' }),
    ).toBeVisible();
    await expect(clock.locator('.cosmic-closer')).toHaveText(/^Seen \d+ times closer/);
    await expect(page.locator('.space-marker.is-mercury')).toBeHidden();
  });
  await test.step('When they go before the oldest light, Then a modelled stage fills the view, sourced (#1954)', async () => {
    await clock.getByText('Before the oldest light').click();
    await expect(clock.locator('.cosmic-modelled')).toContainText('Modelled, not seen');
    await clock.getByRole('button', { name: 'First nuclei' }).click();
    await expect(header).toHaveText('About 3 minutes since the Big Bang');
    await expect(clock.getByRole('link', { name: 'Fields, Molaro & Sarkar' })).toBeVisible();
    await expect(page.locator('.before-light')).toBeVisible();
    await expect.poll(() => new URL(page.url()).searchParams.get('epoch')).toBe('nuclei');
    await clock.getByRole('button', { name: 'Oldest light' }).click();
    await expect(page.locator('.before-light')).toBeHidden();
    await expect.poll(() => new URL(page.url()).searchParams.get('epoch')).toBeNull();
  });
  await test.step('When they play from today, Then it starts in the hot Big Bang and moves on', async () => {
    await clock.getByRole('button', { name: 'Today' }).click();
    await expect.poll(age).toBeNull();
    await clock.getByRole('button', { name: 'Play the universe' }).click();
    const story = page.getByRole('dialog', { name: 'From the Big Bang to today' });
    await expect(story.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(story).toContainText('The hot Big Bang');
    await expect.poll(() => Number(age() ?? 99), { timeout: 10_000 }).toBeLessThan(0.01);
    await expect.poll(() => Number(age() ?? 99), { timeout: 20_000 }).toBeGreaterThan(0.01);
    await story.getByRole('button', { name: 'Pause' }).click();
    await expect(story.getByRole('button', { name: 'Play the universe' })).toBeVisible();
  });
  await test.step('When the link is opened again, Then the age is kept', async () => {
    await page.goto('./?cam=0,0.28,3.3e19&layers=&ageGyr=1');
    await globeRendered(page);
    await expect(header).toHaveText('1.0 billion years since the Big Bang');
    await expect(clock.getByRole('slider', { name: 'Age of the universe' })).toHaveAttribute(
      'aria-valuetext',
      /^1\.0 billion years/,
    );
  });
  await test.step('When they come back to Earth, Then the universe is today’s again', async () => {
    await page
      .getByRole('group', { name: 'Zoom' })
      .getByRole('button', { name: 'Zoom to The whole Earth' })
      .press('Enter');
    await expect(clock).toBeHidden({ timeout: 45_000 });
    await expect.poll(age, { timeout: 10_000 }).toBeNull();
  });
  expect(problems).toEqual([]);
});
