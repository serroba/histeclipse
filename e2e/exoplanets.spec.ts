import { collectProblems, expect, test } from './support';
import { swipe } from './touch';

test('Explore a planetary system, its publications and a second star @mobile', async ({
  page,
  isMobile,
}) => {
  test.slow();
  const problems = collectProblems(page);
  await page.goto('./?t=2026-12-18T00:00Z');
  await page.getByRole('button', { name: 'Explore', exact: true }).click();
  await page.locator('[data-destination="exoplanets"]').click();
  const stage = page.getByRole('dialog', { name: 'Exoplanets' });
  await expect(stage.locator('canvas')).toBeVisible();
  await expect(stage.locator('.exo-marker')).toHaveCount(6);
  await expect(stage.getByText('759 systems')).toBeVisible();
  const viewport = page.viewportSize();
  if (isMobile && viewport) {
    // At this size d's transparent button used to intercept both the letter and planet c.
    await page.setViewportSize({ width: 320, height: 568 });
    const planet = stage.getByRole('button', { name: 'Visit HD 10180 c', exact: true });
    for (const target of [planet.locator('span'), planet]) {
      await target.tap();
      await expect(stage.locator('h2')).toHaveText('HD 10180 c');
      await stage.getByRole('button', { name: 'System', exact: true }).click();
    }
    await stage.getByRole('button', { name: 'Hide details' }).tap();
    await expect(stage.locator('h2')).toBeVisible();
    await expect(stage.locator('.exo-evidence')).toBeHidden();
    await stage.getByRole('button', { name: 'Show details' }).press('Enter');
    await expect(stage.locator('.exo-evidence')).toBeVisible();
    await page.setViewportSize(viewport);
  }
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(stage.locator('output')).not.toHaveText('+0.00 days');
  await stage.getByRole('button', { name: 'Pause' }).click();
  await stage.getByRole('button', { name: 'Visit star HD 10180' }).click();
  await expect(stage.locator('.exo-info')).toContainText('5911 K');
  await expect(stage.locator('.exo-info')).toContainText('Parallax');
  await expect(stage.locator('.exo-host')).toBeHidden();
  await stage.getByRole('button', { name: 'System', exact: true }).click();
  await stage.getByLabel('Linear distances').check();
  await stage.getByRole('navigation').getByText('HD 10180 c').click();
  await expect(stage).toContainText('5.75969 days');
  await expect(stage).toContainText('HARPS Spectrograph');
  await stage.getByText('Sources & modelling').click();
  await expect(stage.getByRole('link', { name: /NASA record/ })).toHaveAttribute(
    'href',
    /HD%2010180%20c/,
  );
  await stage.getByRole('searchbox').fill('55 Cnc e');
  await stage.getByRole('searchbox').press('Enter');
  await expect(stage.getByRole('heading', { name: '55 Cnc e', exact: true })).toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('exo')).toBe('43587~55 Cnc e');
  await stage.getByRole('button', { name: 'System', exact: true }).click();
  await expect(stage.locator('.exo-marker')).toHaveCount(5);
  await stage.getByText('← Solar System').click();
  await expect(stage).toBeHidden();
  expect(problems).toEqual([]);
});

test('Open a Gaia host in the main simulator', async ({ page }) => {
  test.slow();
  await page.goto('./?t=2015-06-01T00:00Z&list=telescopes');
  await page.locator('[data-telescope="gaia"]').click();
  await page.getByText('Explore Gaia’s discoveries', { exact: true }).click();
  await page.getByText('Explore this system', { exact: true }).click();
  await expect(page.locator('.exo-info h2')).toHaveText('HD 26736');
  await page.keyboard.press('Escape');
  await expect(page.locator('.exo-stage')).toBeHidden();
});

test('Fly from the Milky Way to a host and back through its planets @mobile @acceptance', async ({
  page,
  isMobile,
}) => {
  test.slow();
  await page.goto('./?t=2026-12-18T05:45Z&cam=-33.9000,151.2000,360000000000000');
  // It is among the planets: in the Galaxy's drawer on a phone (#2333), its side panel on a wide
  // screen (#2343).
  await page.getByRole('button', { name: 'Planetary systems', exact: true }).click();
  const nearby = page.locator(
    `${isMobile ? '.galaxy-drawer' : '.galaxy-panel'} .galaxy-drawer-list [data-pick="galaxy:nearby"]`,
  );
  await expect(nearby).toBeVisible();
  await nearby.click();
  // From here no star is named in space (#2335): each is a dot to tap, named on its card.
  const hosts = page.locator('.host-star');
  await expect(hosts.first()).toBeVisible();
  await expect
    .poll(() => Number(new URL(page.url()).searchParams.get('cam')?.split(',')[2]))
    .toBeCloseTo(711986999783.6, 0);
  const star = hosts.first();
  const id = (await star.getAttribute('data-host'))?.split('-')[1];
  const name = ((await star.getAttribute('title')) ?? '').split(' · ')[0] ?? '';
  await star.click();
  const stage = page.locator('.exo-stage');
  await expect(stage.locator('h2')).toHaveText(name);
  await expect.poll(() => new URL(page.url()).searchParams.get('exo')).toBe(id);
  await stage.locator('nav button').nth(2).click();
  await expect(stage.locator('h2')).not.toHaveText(name);
  const out = stage.getByRole('button', { name: 'Zoom out' });
  // Each press glides a tenth of the ruler: out past its end is the whole system, then the stars.
  await expect(async () => {
    await out.click();
    await expect(stage.locator('h2')).toHaveText(name, { timeout: 1500 });
  }).toPass();
  await expect(stage.getByTestId('zoom-readout')).toHaveText(/ (AU|km|light-years)$|unknown$/);
  await expect(async () => {
    if (await stage.isVisible()) await out.click({ timeout: 1500 });
    await expect(stage).toBeHidden({ timeout: 1500 });
  }).toPass();
  await expect(page.locator('[data-host="host-' + String(id) + '"]')).toBeVisible();
});

test('Stars with planets are marked on a phone with nothing open, and brighter while Planetary systems is @mobile', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'A wide screen has the Galaxy’s side panel.');
  // Given the Sun's neighbours, a hundred light-years out, with nothing open
  await page.goto('./?t=2026-12-18T05:45Z&cam=20.0000,100.0000,148328000000');
  const host = page.locator('.host-star').first();
  const light = () => host.evaluate((star) => Number(getComputedStyle(star, '::before').opacity));
  // Then each star with planets is marked, as the black holes are, and quietly
  await expect(host).toBeVisible();
  await expect(page.locator('.host-stars')).not.toHaveClass(/is-open/);
  const quiet = await light();
  expect(quiet).toBeGreaterThan(0.3);
  // Read the key, visit a listed system and come back to the same list and camera.
  const drawer = page.locator('.galaxy-drawer');
  const mapKey = drawer.getByRole('button', { name: 'Map key', exact: true });
  await mapKey.tap();
  const key = drawer.locator('.galaxy-drawer-key');
  await expect(key).toContainText('Band alone · Quiet black hole');
  await expect(key).toContainText('Star touching the band · Black hole feeding on its star');
  // Start on a child button so the browser hands touch capture to the row.
  const pull = async (handle: typeof drawer, dy: number) => {
    const box = await handle.boundingBox();
    if (!box) throw new Error('Missing Galaxy drawer handle');
    await swipe(page, box.x + box.width / 2, box.y + box.height / 2, dy);
  };
  await pull(mapKey, 140);
  await expect(drawer).toHaveAttribute('data-position', 'map');
  const planets = drawer.getByRole('button', { name: 'Planetary systems', exact: true });
  await planets.tap();
  await expect(drawer.getByRole('heading', { name: '759 planetary systems' })).toBeVisible();
  await expect(drawer.getByText('All 759, nearest first')).toBeAttached();
  await expect(drawer.getByRole('button', { name: /Tau Ceti/ })).toContainText('All disputed');
  await expect(page.locator('.host-stars')).toHaveClass(/is-open/);
  expect(await light()).toBeGreaterThan(quiet);
  const proxima = drawer.getByRole('button', { name: /Proxima Centauri/ });
  await proxima.tap();
  await expect(page.locator('.exo-stage h2')).toContainText('Proxima');
  await page.getByRole('button', { name: '← Nearby stars' }).tap();
  await expect(proxima).toBeInViewport();
  await expect(page).toHaveURL(/cam=20.0000,100.0000,148328000000/);
  await pull(drawer.getByRole('heading', { name: '759 planetary systems' }), 140);
  await expect(drawer).toHaveAttribute('data-position', 'map');
  await expect(page).not.toHaveURL(/topic=/);
  await pull(planets, -140);
  await expect(drawer).toHaveAttribute('data-position', 'half');
  await expect(proxima).toBeInViewport();
  await planets.tap();
  await expect(drawer).toHaveAttribute('data-position', 'map');
  await expect(page.locator('.host-stars')).not.toHaveClass(/is-open/);
  // When Planetary systems is the open topic in a shared link
  await page.goto('./?t=2026-12-18T05:45Z&cam=20.0000,100.0000,148328000000&topic=planets');
  // Then each is at its brightest
  await expect(host).toBeVisible();
  await expect(page.locator('.host-stars')).toHaveClass(/is-open/);
});

test('reading the discovery paper keeps the planet and orbital time @mobile @acceptance', async ({
  page,
  context,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Exercise the tab handoff without contacting the publisher in CI.
  const paper = 'https://ui.adsabs.harvard.edu/abs/2011A%26A...528A.112L/abstract';
  await context.route(paper, async (route) => {
    await route.fulfill({ contentType: 'text/plain', body: 'Paper' });
  });
  await page.goto('./?t=2026-12-18T00:00Z&exo=7599~HD%2010180%20c');
  const stage = page.locator('.exo-stage');
  const discovery = stage.getByRole('link', { name: /Discovery paper · Lovis et al. 2011/ });
  await expect(discovery).toHaveAttribute('href', paper);
  await expect(discovery).toBeInViewport({ ratio: 1 });
  const system = stage.getByRole('button', { name: 'System', exact: true });
  const orbit = stage.locator('output');
  await stage.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(orbit).not.toHaveText('+0.00 days');
  await discovery.focus();
  const opened = context.waitForEvent('page');
  await page.keyboard.press('Enter');
  const tab = await opened;
  await expect(tab).toHaveURL(paper);
  await expect(stage.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  const time = await orbit.innerText();
  await tab.close();
  await page.bringToFront();
  await expect(stage.locator('h2')).toHaveText('HD 10180 c');
  await expect(orbit).toHaveText(time);
  await system.click();
  await expect(system).toBeFocused();
  await expect(orbit).toHaveText(time);
  await expect(discovery).toHaveCount(0);
  await expect(stage.locator('.exo-marker')).toHaveCount(6);
  // The reader can retrace that choice while the same orbital clock stays paused.
  await page.goBack();
  await expect(stage.locator('h2')).toHaveText('HD 10180 c');
  await expect(orbit).toHaveText(time);
  await page.goForward();
  await expect(stage.locator('.exo-marker')).toHaveCount(6);
  await expect(orbit).toHaveText(time);
});
