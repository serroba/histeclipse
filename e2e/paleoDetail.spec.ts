import { capturePreview } from './capturePreview';
import { atPhoneDensity, collectProblems, expect, globeRendered, test, GPU } from './support';

// The relief's detail follows the drawing buffer's size: at the phone's own density here (#1963).
test.use(atPhoneDensity);

test(
  'the settled Cretaceous globe resolves native relief at a fossil @mobile',
  GPU,
  async ({ page, isMobile }) => {
    test.slow();
    const problems = collectProblems(page);
    // At this camera distance a high-density phone and a large desktop can
    // both resolve the native grid. A smaller drawing buffer needs a closer look.
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      './?ma=70&scale=all&layers=fossils&cam=-14.3103,58.0870,3&finds=dinosaurs:119552',
    );
    await globeRendered(page);
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-paleo-detail', /paleodem\/native\/70\.webp$/);
    await expect(globe).toHaveAttribute('data-paleo-detail-mix', '1.000');
    await expect(page.getByRole('button', { name: 'Unfold Sulaimanisaurus' })).toBeVisible();
    await capturePreview(page, 'native-cretaceous');
    // Below the fade-out range even at the globe's 2× pixel density.
    await page.setViewportSize({ width: 480, height: 270 });
    await expect(globe).not.toHaveAttribute('data-paleo-detail', /.+/);
    await expect(globe).toHaveAttribute('data-deep-time', /paleodem\/70\.webp/);
    expect(problems).toEqual([]);
  },
);
