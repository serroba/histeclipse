import { expect, it, vi } from 'vitest';
import { guideFiles } from '../../vite.guide';
import { TOPICS } from './topics';
import { SITE } from './guidePage';

vi.mock(import('./topics.json'), async (original) => {
  const { default: themes } = await original();
  return {
    default: {
      ...themes,
      oceans: {
        ...themes.climate,
        title: 'Oceans and currents',
        short: 'Oceans',
        intro: 'Follow a current between ocean basins.',
        order: 5,
      },
    },
  };
});

it('generates every discovery link for a new theme from its registry entry alone', async () => {
  const files = await guideFiles(process.cwd());
  const path = 'themes/oceans/';
  const page = files.get(path + 'index.html');
  expect(TOPICS).toContain('oceans');
  expect(page).toContain('<h1>Oceans and currents</h1>');
  expect(page).toContain('href="../../science/ocean-currents/"');
  expect(page).toContain('rel="canonical" href="' + SITE + path + '"');
  expect(files.get('sitemap.xml')).toContain('<loc>' + SITE + path + '</loc>');
  expect(files.get('library/search.json')).toContain('"path":"' + path + '"');
  expect(files.get('llms.txt')).toContain('[Oceans and currents](' + SITE + path + ')');
  for (const file of ['explore/index.html', 'library/index.html', 'themes/life/index.html'])
    expect(files.get(file)).toContain('/' + path + '"');
});
