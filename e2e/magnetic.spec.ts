/**
 * Feature: The magnetic field as a clock (#1490). The polarity strip on deep time's bar is a clock
 * too: a section of rock carries a stretch of the same barcode, and where it fits, it takes the
 * barcode's ages. Opened from the opening of the Central Atlantic, whose first ocean floor the
 * stripes dated, and from the strip's why.
 */

import { collectProblems, expect, globeRendered, showDeepDetails, test } from './support';

test('a section of rock slid along the magnetic barcode fits in one place, which dates it (#1490) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const milestones = page.getByTestId('deep-milestones');
  const card = page.getByTestId('marker-card');
  const breakup = milestones.locator('[data-milestone="pangaea-breakup"]');
  await test.step('Given the Central Atlantic opening, 190 million years ago', async () => {
    await page.goto('./?ma=190&scale=all');
    await globeRendered(page);
    await showDeepDetails(page);
    await milestones.locator('summary').click();
    await expect(breakup).toContainText('New ocean floor begins, Central Atlantic');
  });
  await test.step('When they ask how its new ocean floor was dated', async () => {
    await breakup.getByRole('button', { name: 'Magnetic polarity' }).click();
  });
  await test.step('Then the card tells the clock part by part, each part in its source’s words', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Magnetic polarity');
    for (const label of [
      'What starts the clock',
      'What ticks',
      'What is measured',
      'Reaches',
      'What can go wrong',
      'On the globe',
    ])
      await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toContainText('they are worldwide phenomena');
    await expect(card).toContainText('the dating of the seafloor itself');
    await expect(card.getByRole('link', { name: 'Kono 2024' }).first()).toHaveAttribute(
      'href',
      'https://doi.org/10.2183/pjab.100.031',
    );
  });
  const matched = card.getByRole('group', {
    name: /A section of rock and the magnetic time scale/,
  });
  const slider = matched.getByRole('slider', {
    name: 'Age of the section’s top, in million years',
  });
  const reading = card.getByTestId('section-reading');
  await test.step('And a section of rock sits beside the time scale, not yet fitting', async () => {
    await expect(reading).toContainText('Slide it until every stretch fits.');
  });
  await test.step('When they slide it to the wrong place, Then only part of it matches', async () => {
    await slider.fill('1.2');
    await expect(reading).toContainText('With its top at 1.20 million years');
    await expect(reading).not.toContainText('It fits');
  });
  await test.step('When they slide it to where it belongs, Then every stretch fits, and it takes its ages', async () => {
    await slider.fill('0.6');
    await expect(reading).toContainText('It fits');
    await expect(reading).toContainText(
      'its top is 0.60 million years old and its base 2.80 million years',
    );
  });
  expect(problems).toEqual([]);
});

test('the polarity strip’s why says the barcode is a clock (#1490)', async ({ page }) => {
  const problems = collectProblems(page);
  const facts = page.getByTestId('deep-facts');
  await test.step('Given deep time’s facts, open', async () => {
    await page.goto('./?ma=150&scale=all');
    await globeRendered(page);
    await showDeepDetails(page);
    await facts.getByText('Poles, magnetic field, tilt, day and Sun').click();
  });
  await test.step('When they ask where the magnetic field comes from', async () => {
    await facts
      .getByRole('button', { name: 'Why: Poles, magnetic field, tilt, day and Sun' })
      .click();
  });
  await test.step('Then the why says the same barcode dates rock, and links its source', async () => {
    const sheet = page.getByRole('dialog', { name: 'Poles, magnetic field, tilt, day and Sun' });
    await expect(sheet).toContainText('The same barcode dates rock');
    await expect(
      sheet.getByRole('link', { name: 'Kono 2024', exact: true }).first(),
    ).toHaveAttribute('href', 'https://doi.org/10.2183/pjab.100.031');
  });
  expect(problems).toEqual([]);
});
