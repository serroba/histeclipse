import { capturePreview } from './capturePreview';
import { collectProblems, expect, globeRendered, test, GPU } from './support';

test(
  'the settled Cretaceous globe resolves native relief at a fossil @mobile',
  GPU,
  async ({ page }) => {
    test.slow();
    const problems = collectProblems(page);
    await page.goto(
      './?ma=70&scale=all&layers=fossils&cam=-14.3103,58.0870,3&finds=dinosaurs:119552',
    );
    await globeRendered(page);
    const globe = page.getByTestId('globe');
    await expect(globe).toHaveAttribute('data-paleo-detail', /paleodem\/native\/70\.webp$/);
    await expect(globe).toHaveAttribute('data-paleo-detail-mix', '1.000');
    await expect(page.getByRole('button', { name: 'Unfold Sulaimanisaurus' })).toBeVisible();
    await capturePreview(page, 'native-cretaceous');
    expect(problems).toEqual([]);
  },
);
