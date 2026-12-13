/**
 * Feature: Uranium–lead (#1489). Two clocks in one crystal, told part by part, each part in its
 * source's own words: opened from the oldest piece of the Earth, the Jack Hills zircon, and with a
 * concordia to move, where a crystal that loses lead leaves the curve along a line that still
 * points back to its true age.
 */

import { collectProblems, expect, globeRendered, showDeepDetails, test } from './support';

test('the Jack Hills zircon opens uranium–lead told part by part, with a concordia to move (#1489) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const milestones = page.getByTestId('deep-milestones');
  const card = page.getByTestId('marker-card');
  const zircon = milestones.locator('[data-milestone="oldest-earth-minerals"]');
  await test.step('Given the oldest pieces of the Earth, 4,404 million years ago', async () => {
    await page.goto('./?ma=4404&scale=eons');
    await globeRendered(page);
    await showDeepDetails(page);
    await milestones.locator('summary').click();
    await expect(zircon).toContainText('Jack Hills zircon');
  });
  await test.step('When they ask how the Jack Hills zircon was dated', async () => {
    await zircon.getByRole('button', { name: 'Uranium–lead' }).first().click();
  });
  await test.step('Then the card tells the clock part by part, each part in its source’s words', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Uranium–lead');
    for (const label of [
      'What starts the clock',
      'What ticks',
      'What is measured',
      'Reaches',
      'What can go wrong',
      'On the globe',
    ])
      await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('the zircon lattice effectively excludes common lead');
    await expect(card).toContainText('two isotopes of the same radioactive parent (U)');
    await expect(card.getByRole('link', { name: 'Wilde et al. 2001' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1038/35051550',
    );
    await expect(card.getByRole('link', { name: 'Jaffey et al. 1971' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.1103/PhysRevC.4.1889',
    );
  });
  const concordia = card.getByRole('group', { name: /The concordia, with the Jack Hills zircon/ });
  const reading = card.getByTestId('concordia-reading');
  await test.step('And the concordia shows the zircon on the curve, both clocks agreeing', async () => {
    await expect(concordia).toBeVisible();
    await expect(reading).toHaveText(
      'All its lead kept: both clocks read 4,404 million years, and the crystal sits on the curve.',
    );
  });
  await test.step('When they take 40% of its lead', async () => {
    await concordia.getByRole('slider', { name: 'Lead lost, in percent' }).fill('40');
  });
  await test.step('Then both clocks read younger, yet the line and the two leads still point to 4,404 million years', async () => {
    await expect(reading).toContainText('the uranium-238 clock reads 2,982 million years');
    await expect(reading).toContainText('the uranium-235 clock 3,894 million');
    await expect(reading).toContainText(
      'the straight line back to its true age, 4,404 million years, and the ratio of its two leads still gives 4,404 million',
    );
  });
  expect(problems).toEqual([]);
});
