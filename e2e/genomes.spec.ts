/**
 * Feature: Ancient genomes. Dated ancient DNA from the Allen Ancient DNA Resource (Reich lab),
 * counted by region around the year shown; a region opens into its places, and a place into the
 * people found there, the lab's labels given as its labels.
 */

import type { Page } from '@playwright/test';

import {
  collectProblems,
  expect,
  globeRendered,
  openLayers,
  openSources,
  readMore,
  test,
} from './support';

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
      /^DNA read from \d[\d,]* people, dated 2750–2250 BCE, in \d+ regions\. A bigger number means more people have been studied there, not that more people lived there\.$/,
    );
  });
  expect(problems).toEqual([]);
});

/** Go in to the region with the most people, and to its first place where it has several. */
async function openAPlace(page: Page): Promise<void> {
  const card = page.getByTestId('thing');
  await page.locator('.genome-cell:visible').first().click();
  await expect(card).toBeVisible();
  // A region of one place opens that place's people at once.
  await expect(card.locator('.genome-places, .genome-people').first()).toBeVisible();
  const places = card.locator('.genome-places button');
  if ((await places.count()) > 0) await places.first().click();
  await expect(card.locator('.genome-people').first()).toBeVisible();
}

test('Given a region’s count, When tapped, Then its places are listed, and one of them tells of its people in plain words, with a way back (#2210) @acceptance @mobile', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given central Europe about 1000 CE, with Ancient genomes on', async () => {
    await page.goto('./?t=1000-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
  });
  await test.step('When they tap a count, Then its places are listed', async () => {
    await page.locator('.genome-cell:visible').first().click();
    await expect(card.getByRole('heading', { name: /^\d+ places in / })).toBeVisible();
    // The view has gone to them, and nothing is over it.
    await expect(page).toHaveURL(/cam=[-\d.]+,[-\d.]+,1\.25/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  await test.step('When they choose a place, Then they meet its people, the lab’s terms folded', async () => {
    await card.locator('.genome-places button').first().click();
    await expect(card.locator('.genome-lead')).toContainText(/whose DNA has been read/);
    await expect(card.locator('.genome-people li').first()).toBeVisible();
    await expect(card.getByText('Lab labels')).toBeHidden();
    await card.getByText('For researchers').click();
    await expect(card.getByText('Lab labels')).toBeVisible();
    await expect(card.getByRole('link', { name: 'Allen Ancient DNA Resource' })).toBeVisible();
  });
  await test.step('When they step back, Then the places are listed again', async () => {
    await card.getByRole('button', { name: /Back to \d+ places in / }).click();
    await expect(card.locator('.genome-places')).toBeVisible();
  });
  await test.step('And Back returns to the counts over Europe', async () => {
    await page.goBack();
    await expect(page).toHaveURL(/cam=48(\.0+)?,15(\.0+)?,3/);
    await expect(card).toBeHidden();
  });
  expect(problems).toEqual([]);
});

test('what is told of a place says how its people were dated, and carries an age across the curve (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given a place’s people in 2500 BCE', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openAPlace(page);
  });
  await test.step('When they ask how its people were dated by radiocarbon', async () => {
    await card.getByRole('button', { name: 'How was this dated? Radiocarbon' }).click();
  });
  await test.step('Then the method’s card says how many, in the AADR’s words, and can carry an age across the curve', async () => {
    await expect(card.getByRole('heading')).toHaveText('How was this dated? Radiocarbon');
    await expect(card).toContainText(/\d+ of the \d+ people here|All \d+ people here/);
    await expect(card).toContainText('radiocarbon on the remains');
    await card.getByRole('button', { name: 'Carry a radiocarbon age across the curve' }).click();
    await expect(page.getByRole('dialog', { name: 'How was this dated?' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('showing only what radiocarbon dated, from what is told of a place, counts only those genomes (#1485) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  await test.step('Given a place’s method card in 2500 BCE, radiocarbon', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openAPlace(page);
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

test('a person’s own radiocarbon measurement, from what is told of a place, is carried across the curve (#1655) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const globe = page.getByTestId('globe');
  await test.step('Given a place’s radiocarbon card in 2500 BCE', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await expect(globe).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
    await openAPlace(page);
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

test('today, with few genomes, says what is counted and offers a fuller century (#2212) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const key = page.getByTestId('genomes-key');
  await test.step('Given today, with Ancient genomes on', async () => {
    await page.goto('./?layers=genomes');
    await globeRendered(page);
    await expect(page.getByTestId('globe')).toHaveAttribute('data-genomes', /^[1-9]\d*$/);
  });
  await test.step('Then a line says what the numbers are, and time stays today', async () => {
    await expect(key).toContainText(/^DNA read from \d+ people, dated \d+ CE to today/);
    await expect(page).not.toHaveURL(/t=0900/);
  });
  await test.step('When they take the offer, Then the globe goes to the century with the most', async () => {
    await key.getByRole('button', { name: /^Go to 900 CE: \d,\d{3} people$/ }).click();
    await expect(page).toHaveURL(/t=0900-/);
    await expect(key).toContainText(/^DNA read from \d,\d{3} people, dated 650–1150 CE$/);
  });
  await test.step('And Back returns to today', async () => {
    await page.goBack();
    await expect(key).toContainText(/to today/);
  });
  expect(problems).toEqual([]);
});

test('from what is told of a region, who was here earlier takes the globe back and opens its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given a region told of about 1000 CE', async () => {
    await page.goto('./?t=1000-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await page.locator('.genome-cell:visible').first().click();
    await expect(card).toBeVisible();
  });
  await test.step('When they ask who was here earlier, Then time goes back and the card tells of them', async () => {
    await card.getByRole('button', { name: 'Who was here earlier?' }).click();
    await expect(page).not.toHaveURL(/t=1000-/);
    await expect(card.locator('.genome-places, .genome-people').first()).toBeVisible();
    await expect(card.getByRole('button', { name: 'Who was here later?' })).toBeVisible();
  });
  await test.step('And Back returns to the year they were in', async () => {
    await page.goBack();
    await expect(page).toHaveURL(/t=1000-/);
  });
  expect(problems).toEqual([]);
});

test('from what is told of a place, one of its people’s lines leads to others who had it, and back (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const choice = card.locator('.genome-places button').first();
  await test.step('Given a place told of about 2500 BCE', async () => {
    await page.goto('./?t=-2499-06-01T12:00&cam=48,15,3&layers=genomes');
    await globeRendered(page);
    await page.locator('.genome-cell:visible').first().click();
    await choice.click();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  await test.step('When they choose a maternal line, Then others who had it are listed, with what it does not mean', async () => {
    await card.getByRole('button', { name: /^Who else had their maternal/ }).click();
    await choice.click();
    await expect(card.locator('.genome-lead')).toContainText(/people at \d+ other places/);
    await expect(card).toContainText('does not make them close family');
  });
  await test.step('And choosing a place takes the globe there, with the way back to the line', async () => {
    const name = await choice.innerText();
    const from = new URL(page.url()).searchParams.get('cam');
    await choice.click();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
    await expect(card.getByRole('heading', { name })).toBeVisible();
    await expect.poll(() => new URL(page.url()).searchParams.get('cam')).not.toBe(from);
    await card.getByRole('button', { name: /Back to Maternal line/ }).click();
    await expect(card.locator('.genome-lead')).toContainText(/other places/);
  });
  expect(problems).toEqual([]);
});

test('from Explore, the story of the families at Gurgy is told step by step, and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore’s questions about people, When the family’s is asked', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel.getByRole('button', { name: 'Who was in a family 6,700 years ago?' }).click();
  });
  await test.step('Then its story opens in its time and place, a step at a time', async () => {
    await expect(page).toHaveURL(/t=-4699-/);
    await expect(card).toContainText('1 of 8');
    await readMore(page);
    await expect(card.getByRole('link', { name: /Rivollat/ })).toBeVisible();
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await expect(card).toContainText('What DNA can’t tell us');
  });
  await test.step('And its end leads to the people found there, with the way back', async () => {
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
    await card.getByRole('button', { name: 'Back to Seven generations at Gurgy' }).click();
    await expect(card).toContainText('8 of 8');
  });
  expect(problems).toEqual([]);
});

test('the story of the family at Winterborne Kingston leads to its people, and on to the next story (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  const toTheEnd = async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
  };
  await test.step('Given the story asked for in Explore, When it is read to its end', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Did husbands once move in with their wives’ families?' })
      .click();
    await expect(page).toHaveURL(/t=-0049-/);
    await readMore(page);
    await expect(card.getByRole('link', { name: /Cassidy/ })).toBeVisible();
    await toTheEnd();
  });
  await test.step('Then its people can be met, with the way back', async () => {
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
    await card.getByRole('button', { name: 'Back to A family traced through its women' }).click();
    await expect(card).toContainText('8 of 8');
  });
  await test.step('And the other story opens at its own place and time', async () => {
    await card.getByRole('button', { name: /^Another story: Neighbours/ }).click();
    await expect(card).toContainText('1 of 8');
    await expect(page).toHaveURL(/t=0730-/);
    await toTheEnd();
    await expect(card.getByRole('button', { name: 'Meet the people of Mödling' })).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of two neighbouring cemeteries leads to the people of each (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the story asked for in Explore, When it is read to its end', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Can neighbours live alike but have different ancestors?' })
      .click();
    await expect(page).toHaveURL(/t=0730-/);
    await readMore(page);
    await expect(card.getByRole('link', { name: /Wang/ })).toBeVisible();
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await expect(card).toContainText('Ancestry isn’t identity');
  });
  await test.step('Then the people of each place can be met, with the way back', async () => {
    for (const place of ['Leobersdorf', 'Mödling']) {
      await card.getByRole('button', { name: `Meet the people of ${place}` }).click();
      await expect(card.getByRole('heading', { name: new RegExp(`^${place}`) })).toBeVisible();
      await expect(card.locator('.genome-people li').first()).toBeVisible();
      await card
        .getByRole('button', { name: 'Back to Neighbours with different ancestors' })
        .click();
      await expect(card).toContainText('8 of 8');
    }
  });
  expect(problems).toEqual([]);
});

test('the story of the tomb at Frälsegården sets the views of its plague side by side (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the story asked for in Explore, When it comes to how deadly the plague was', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Did plague end a farming community 5,000 years ago?' })
      .click();
    await expect(page).toHaveURL(/t=-2999-/);
    for (let step = 2; step <= 6; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
  });
  await test.step('Then both teams are heard, and both are credited', async () => {
    await expect(card).toContainText('The team that found it');
    await expect(card).toContainText('Another team');
    await readMore(page);
    await expect(card.getByRole('link', { name: /Seersholm/ })).toBeVisible();
    await expect(card.getByRole('link', { name: /Oumarou Hama/ })).toBeVisible();
  });
  await test.step('And its end leads to the people found there', async () => {
    for (let step = 7; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.getByRole('heading', { name: /^Frälsegården/ })).toBeVisible();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of the tomb at Hazleton North is found in Explore and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given the story asked for in Explore, When it is read to the end', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Did mothers decide your place in a tomb 5,700 years ago?' })
      .click();
    await expect(page).toHaveURL(/t=-3649-/);
    await readMore(page);
    await expect(card.getByRole('link', { name: /Fowler/ })).toBeVisible();
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
  });
  await test.step('Then its people can be met', async () => {
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.getByRole('heading', { name: /^Hazleton North/ })).toBeVisible();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of the grave at Koszyce says what it is about before it opens, and leaves open who did it (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore says it is about a violent death, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    const way = panel.getByRole('button', {
      name: 'Who were the 15 people buried together 4,900 years ago?',
    });
    await expect(way).toContainText('About a violent death');
    await way.click();
    await expect(page).toHaveURL(/t=-2869-/);
  });
  await test.step('Then who did it is left open', async () => {
    for (let step = 2; step <= 6; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await expect(card).toContainText('Nobody knows');
  });
  await test.step('And its end leads to the people found there', async () => {
    for (let step = 7; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.getByRole('heading', { name: /^Koszyce/ })).toBeVisible();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of Mtwapa is found in Explore, goes south to the Swahili coast and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks where the families came from, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Where did the families of a Swahili town come from?' })
      .click();
    await expect(page).toHaveURL(/t=1500-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then its steps lead to the people found there', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.getByRole('heading', { name: /^Mtwapa/ })).toBeVisible();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of Çatalhöyük is found in Explore and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks who was buried beneath the floor, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Who was buried beneath your floor 8,500 years ago?' })
      .click();
    await expect(page).toHaveURL(/t=-6549-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then its steps lead to the people found there', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card.getByRole('heading', { name: /^Çatalhöyük/ })).toBeVisible();
    await expect(card.locator('.genome-people li').first()).toBeVisible();
  });
  expect(problems).toEqual([]);
});

test('the story of Roopkund Lake is found in Explore and ends with each group in its own time (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks about the lake, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Why did hundreds of people die at a lake in the Himalayas?' })
      .click();
    await expect(page).toHaveURL(/t=0800-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then the later group is met in 1800, and the earlier in 800', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people of 1800 CE' }).click();
    await expect(card).toContainText('15 people');
    await expect(page).toHaveURL(/t=1800-/);
    await card.getByRole('button', { name: /Back to Strangers at a mountain lake/ }).click();
    await card.getByRole('button', { name: 'Meet the people of 800 CE' }).click();
    await expect(card).toContainText('23 people');
    await expect(page).toHaveURL(/t=0800-/);
  });
  expect(problems).toEqual([]);
});

test('the story “Two cemeteries on the Nile” is found in Explore and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks its question, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Why did one community on the Nile have two cemeteries?' })
      .click();
    await expect(page).toHaveURL(/t=0800-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then it can be read to its end, and its people met', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people of the island cemetery' }).click();
    await expect(card).toContainText('39 people');
  });
  expect(problems).toEqual([]);
});

test('the story “Cousins across the sea” is found in Explore and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks its question, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', { name: 'Who lived in the Caribbean before Columbus?' })
      .click();
    await expect(page).toHaveURL(/t=1100-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then it can be read to its end, and its people met', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people' }).click();
    await expect(card).toContainText('50 people');
  });
  expect(problems).toEqual([]);
});

test('the story “Coffins in the caves” is found in Explore and ends with its people (#2213) @acceptance', async ({
  page,
}) => {
  const problems = collectProblems(page);
  const card = page.getByTestId('thing');
  await test.step('Given Explore asks its question, When it is chosen', async () => {
    await page.goto('./?cam=20,0,4');
    await globeRendered(page);
    await page.getByRole('button', { name: 'Explore', exact: true }).click();
    const panel = page.getByRole('dialog', { name: 'Explore' });
    await panel.getByRole('tab', { name: /People/ }).click();
    await panel
      .getByRole('button', {
        name: 'Who was laid to rest in giant wooden coffins in Thailand’s caves?',
      })
      .click();
    await expect(page).toHaveURL(/t=0330-/);
    await expect(card).toContainText('1 of 8');
  });
  await test.step('Then it can be read to its end, and its people met', async () => {
    for (let step = 2; step <= 8; step += 1) {
      await card.getByRole('button', { name: 'Next' }).click();
      await expect(card).toContainText(`${String(step)} of 8`);
    }
    await card.getByRole('button', { name: 'Meet the people of Yappa Nhae' }).click();
    await expect(card).toContainText('26 people');
  });
  expect(problems).toEqual([]);
});
