/**
 * Feature: Sediment cores (#1502). Cores of lake, river and sea mud dated by lead-210 and
 * caesium-137, from Foucher et al.'s compilation (doi:10.1594/PANGAEA.931493); in historical time,
 * those whose mud holds the year shown, each flown to and told of with a drawing of the core.
 */

import { collectProblems, expect, globeRendered, openLayers, test } from './support';

test('in 1963, the sediment cores holding that year are marked, those with its bomb-test peak ringed @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const globe = page.getByTestId('globe');
  await test.step('Given the globe in 1963', async () => {
    await page.goto('./?t=1963-06-01T12:00&cam=40,20,3');
    await globeRendered(page);
  });
  await test.step('When they turn on Sediment cores in Layers', async () => {
    await openLayers(page);
    await page.getByRole('checkbox', { name: 'Sediment cores' }).check();
  });
  await test.step('Then the cores are marked, some ringed, and the Layers panel says what they show', async () => {
    await expect(page).toHaveURL(/layers=[a-z,]*cores/);
    await expect(globe).toHaveAttribute('data-cores', /^[1-9][\d]{2,}$/);
    await expect(globe).toHaveAttribute('data-core-peaks', /^[1-9]\d*$/);
    await expect(page.getByTestId('layer-note-cores')).toContainText(
      /^[\d,]+ sediment cores hold mud laid down in 1963, dated by lead-210 and caesium-137\. In [\d,]+ of them, the caesium-137 of the peak of the bomb tests marks this year\./,
    );
  });
  expect(problems).toEqual([]);
});

test('a sediment core is flown to and told of: its markers, the core drawn, its study and how it was dated @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Trondheimsfjord in 1980, with Sediment cores on', async () => {
    await page.goto('./?t=1980-06-01T12:00&cam=63.5,10.1,2.2&layers=cores');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-cores', /^[1-9]\d*$/);
  });
  await test.step('When they tap its core', async () => {
    await expect(page.locator('[data-pick="core:572"]')).toBeVisible();
    await page.locator('[data-pick="core:572"]').click({ force: true });
  });
  await test.step('Then the view is at it, with nothing over it', async () => {
    await expect(card.getByRole('heading')).toHaveText('Trondheimsfjord');
    await expect(page).toHaveURL(/cam=63\.\d+,10\.\d+,1\.05/);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  });
  await test.step('And its story gives its caesium-137 markers, the core drawn, and its study by DOI', async () => {
    await expect(card).toContainText('1963: the peak of the bomb tests');
    await expect(card).toContainText('23.5 cm down');
    await expect(
      card.getByRole('img', { name: /^The core, .* the 1963 marker 23\.5 cm down/ }),
    ).toBeVisible();
    await card.getByText('More about it').click();
    // Its study's table gives what was measured down it (#1657): drawn, and said where it is from.
    await expect(card).toContainText(/17 depths: excess lead-210 as the table gives it/);
    await expect(card).toContainText('The dots are measured');
    await expect(card.locator('svg.core-drawing .core-measured-lead')).toHaveCount(17);
    await expect(card.getByRole('link', { name: /: the measured profile$/ })).toHaveAttribute(
      'href',
      'https://doi.org/10.5194/cp-10-305-2014',
    );
    await expect(
      card.getByRole('link', {
        name: 'Milzer et al 2014, Climate of the past (doi:10.5194/cp-10-305-2014)',
      }),
    ).toBeVisible();
    await expect(card.getByRole('link', { name: /doi:10\.1594\/PANGAEA\.931493/ })).toHaveAttribute(
      'href',
      'https://doi.org/10.1594/PANGAEA.931493',
    );
  });
  await test.step('When they ask how it was dated, then show only what that dated', async () => {
    await card
      .getByRole('button', { name: 'How was this dated? Lead-210 and caesium-137' })
      .click();
    await expect(card.getByRole('heading')).toHaveText(
      'How was this dated? Lead-210 and caesium-137',
    );
    await card
      .getByRole('button', { name: 'Show only what Lead-210 and caesium-137 dated' })
      .click();
  });
  await test.step('Then every core still shows, said so, with every record a step away', async () => {
    await expect(page).toHaveURL(/dated=pb210-cs137/);
    await openLayers(page);
    const note = page.getByTestId('layer-note-cores');
    await expect(note).toContainText(
      'Only the records dated by Lead-210 and caesium-137: every core here.',
    );
    await page.getByRole('button', { name: 'Show every core again' }).click();
    await expect(page).not.toHaveURL(/dated=/);
  });
  expect(problems).toEqual([]);
});
