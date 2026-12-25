/**
 * Feature: Ancient genomes. Dated ancient DNA from the Allen Ancient DNA Resource (Reich lab),
 * counted by region around the year shown. Each region opens a card about its people.
 */

import type { Page } from '@playwright/test';

import { collectProblems, expect, globeRendered, openLayers, openSources, test } from './support';

test('ancient genomes are counted by region around the year shown, with the source', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given the globe in 2500 BCE, looking at Europe', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3');
    await globeRendered(page);
  });
  await test.step('When they turn on Ancient genomes', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'Ancient genomes' }).check();
    await page.keyboard.press('Escape');
  });
  await test.step('Then regions with genomes dated near then are marked with their counts', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*genomes/);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await expect(page.locator('.genome-cell').first()).toHaveText(/^\d+$/);
    await openSources(page);
    await expect(page.getByRole('link', { name: 'Allen Ancient DNA Resource' })).toBeVisible();
  });
  await test.step('And the Layers panel says what is counted', async () => {
    await openLayers(page);
    await expect(page.getByTestId('layer-note-genomes')).toHaveText(
      /^\d[\d,]* genomes dated 2750–2250 BCE, in \d+ regions: where genomes have been sequenced, not how many people lived\. Labels are the lab’s, not peoples\.$/,
    );
  });
  expect(problems).toEqual([]);
});

async function openRegion(page: Page): Promise<void> {
  const card = page.getByTestId('marker-card');
  await page.locator('.genome-cell:visible').first().click();
  await expect(card).toBeVisible();
  await expect(card.locator('.genome-people').first()).toBeVisible();
}

test('Given a region’s count, When tapped, Then its people are shown in plain words at regional level (#2209) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given central Europe about 1000 CE, with Ancient genomes on', async () => {
    await page.goto('./?t=1000-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
  });
  await test.step('When they tap a count, Then they meet the region’s people', async () => {
    await openRegion(page);
    await expect(
      card.getByRole('heading', { name: 'Ancient genomes in this region' }),
    ).toBeVisible();
    await expect(card.locator('.genome-places')).toHaveCount(0);
    await expect(card.locator('.genome-lead')).toContainText(/whose DNA has been read/);
    await expect(card.locator('.genome-people li').first()).toBeVisible();
    await expect(card.getByText(/SNPs|coverage/).first()).toBeHidden();
    await card.getByText('For researchers').click();
    await expect(card.getByText(/SNPs|coverage/).first()).toBeVisible();
    await expect(card.getByRole('link', { name: 'Allen Ancient DNA Resource' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('a region’s card says how its people were dated, and carries an age across the curve (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  await test.step('Given a region’s people in 2500 BCE', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openRegion(page);
  });
  await test.step('When they ask how its people were dated by radiocarbon', async () => {
    await card.getByRole('button', { name: 'How was this dated? Radiocarbon' }).click();
  });
  await test.step('Then the method’s card says how many, in the AADR’s words, and can carry an age across the curve', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Radiocarbon');
    await expect(card).toContainText(/\d+ of the \d+ people here|All \d+ people here/);
    await expect(card).toContainText('radiocarbon on the remains');
    await card
      .getByRole('button', { name: 'Back to Ancient genomes in this region' })
      .press('Enter');
    await expect(card.getByRole('heading')).toHaveText('Ancient genomes in this region');
    await card.getByRole('button', { name: 'How was this dated? Radiocarbon' }).click();
    await card.getByRole('button', { name: 'Carry a radiocarbon age across the curve' }).click();
    await expect(page.getByRole('dialog', { name: 'How was this dated?' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('showing only what radiocarbon dated, from a region’s card, counts only those genomes (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given a region’s method card in 2500 BCE, radiocarbon', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openRegion(page);
    await card.getByRole('button', { name: 'How was this dated? Radiocarbon' }).click();
  });
  await test.step('When they show only what it dated', async () => {
    await card.getByRole('button', { name: 'Show only what Radiocarbon dated' }).click();
  });
  await test.step('Then only those genomes are counted, said so, with every genome a step away', async () => {
    await expect(page).toHaveURL(/dated=radiocarbon/);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openLayers(page);
    const note = page.getByTestId('layer-note-genomes');
    await expect(note).toContainText(/Only the genomes dated by Radiocarbon: [\d,]+ in all\.$/);
    await page.getByRole('button', { name: 'Show every genome again' }).click();
    await expect(page).not.toHaveURL(/dated=/);
    await expect(note).not.toContainText('Only the genomes');
  });
  expect(problems).toEqual([]);
});

test('a person’s own radiocarbon measurement, from a region’s card, is carried across the curve (#1655) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('marker-card');
  const globe = page.getByTestId('globe');
  await test.step('Given a region’s radiocarbon card in 2500 BCE', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openRegion(page);
    await card.getByRole('button', { name: 'How was this dated? Radiocarbon' }).click();
  });
  await test.step('When they carry one person’s age across the curve', async () => {
    await card
      .getByRole('button', { name: /^Carry .+’s age across the curve$/ })
      .first()
      .click();
  });
  await test.step('Then the curve’s card says whose measurement it is and how much carbon-14 was left', async () => {
    const dating = page.getByRole('dialog', { name: 'How was this dated?' });
    await expect(dating.getByTestId('dating-note')).toContainText(
      /radiocarbon years.*(carbon-14 left|modern carbon measured).*Allen Ancient DNA Resource/,
    );
    await expect(dating.getByTestId('dating-result')).toContainText('IntCal20');
  });
  expect(problems).toEqual([]);
});

test('ancient genomes and radiocarbon dates stay on the globe while the years play, not resting', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  const bar = page.getByRole('group', { name: 'Holocene' });
  await test.step('Given 2500 BCE with Ancient genomes and Radiocarbon dates on', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes,dates');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
  });
  await test.step('When they travel through the years', async () => {
    await bar.getByRole('button', { name: 'Travel through the years' }).click();
  });
  await test.step('Then the genomes stay marked as the years go by, and neither layer says it rests', async () => {
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await bar.getByRole('button', { name: 'Stop travelling' }).click();
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openLayers(page);
    await expect(page.getByTestId('layer-note-genomes')).not.toContainText('Resting');
    await expect(page.getByTestId('layer-note-dates')).not.toContainText('Resting');
  });
  expect(problems).toEqual([]);
});
