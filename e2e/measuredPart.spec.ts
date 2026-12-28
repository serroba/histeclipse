import { collectProblems, expect, globeRendered, LIVE, ON_A_SITE, test } from './support';

/** Earth radii in a light-year, the scene's unit. */
const LIGHT_YEAR = 9_460_730_472_580.8 / 6378.137;

test('from the Milky Way stop the part measured star by star is marked, and opens into its stars coming in (#2340) @mobile', async ({
  page,
  isMobile,
}) => {
  // A phone is where the part is smallest and the names closest: one run there is the check.
  test.skip(!isMobile, 'the mark is judged on a phone');
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const part = page.getByTestId('measured-part');
  await test.step('Given the Galaxy seen whole, from the Milky Way stop’s distance', async () => {
    await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-distance', '3.60e+14');
  });
  await test.step('Then a small outline round the Sun says “Measured star by star”, clear of every name', async () => {
    await expect(part).toBeVisible();
    await expect(part).toHaveCSS('opacity', '1');
    await expect(part.locator('.measured-words')).toHaveText('Measured star by star');
    await expect(page.getByTestId('galaxy-labels').locator('button:visible')).toHaveText([
      'Sun',
      'Sagittarius A*',
    ]);
    // The stars' own colour fills it once their file has arrived.
    await expect
      .poll(() => part.evaluate((mark) => mark.style.getPropertyValue('--measured-colour')))
      .toMatch(/^\d+ \d+ \d+$/);
    const drawn = await globe.evaluate((within) => {
      const box = (element: Element | null) => {
        const { left, top, right, bottom } = element?.getBoundingClientRect() ?? new DOMRect();
        return { left, top, right, bottom };
      };
      const style = getComputedStyle(within);
      const px = (name: string): number => Number.parseFloat(style.getPropertyValue(name)) || 0;
      return {
        ring: box(within.querySelector('.measured-ring')),
        words: box(within.querySelector('.measured-words')),
        names: [...within.querySelectorAll('.space-name:not([hidden])')].map(box),
        sun: box(within.querySelector('[data-testid="galaxy-labels"] [data-pick="galaxy:sun"]')),
        free: { top: px('--free-top'), bottom: innerHeight - px('--free-bottom') },
        width: innerWidth,
      };
    });
    // How small that part is: the stars reach 1,623 light-years of the Galaxy's 100,000.
    const across = drawn.ring.right - drawn.ring.left;
    expect(across).toBeGreaterThanOrEqual(8);
    expect(across).toBeLessThan(24);
    // Round the Sun: its name starts or ends beside the outline's middle.
    const middle = (drawn.ring.top + drawn.ring.bottom) / 2;
    expect(middle).toBeGreaterThan(drawn.sun.top);
    expect(middle).toBeLessThan(drawn.sun.bottom);
    // The words are on screen, in the room the panels leave, and over no name.
    expect(drawn.words.right - drawn.words.left).toBeGreaterThan(60);
    expect(drawn.words.left).toBeGreaterThanOrEqual(0);
    expect(drawn.words.right).toBeLessThanOrEqual(drawn.width);
    expect(drawn.words.top).toBeGreaterThanOrEqual(drawn.free.top);
    expect(drawn.words.bottom).toBeLessThanOrEqual(drawn.free.bottom);
    for (const name of drawn.names) {
      const apart =
        drawn.words.right <= name.left ||
        name.right <= drawn.words.left ||
        drawn.words.bottom <= name.top ||
        name.bottom <= drawn.words.top;
      expect(apart, JSON.stringify({ words: drawn.words, name })).toBe(true);
    }
  });
  await test.step('When the camera comes in among the stars, Then the mark has given way to them', async () => {
    await page.goto(`./?t=2024-05-08T12:00&cam=20,0,${String(Math.round(3000 * LIGHT_YEAR))}`);
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-distance', /^4\.4\de\+12$/);
    await expect(part).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test(
  'Gaia’s stars, from the published release, widen the part measured star by star (#2340)',
  LIVE,
  async ({ page }) => {
    // Their 2 MB are asked of Histeclipse Universe on the live site alone (support.ts).
    test.skip(!ON_A_SITE, 'a local test asks no provider for them');
    const problems = collectProblems(page);
    await page.goto('./?t=2024-05-08T12:00&cam=20,0,360000000000000');
    await globeRendered(page);
    const part = page.getByTestId('measured-part');
    await expect(part).toHaveAttribute('data-drawn', '', { timeout: 20_000 });
    // To 10,000 light-years, six times as far as the stars from Hipparcos.
    await expect
      .poll(async () => (await part.locator('.measured-ring').boundingBox())?.width ?? 0)
      .toBeGreaterThan(40);
    expect(problems).toEqual([]);
  },
);
