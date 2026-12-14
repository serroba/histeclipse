/**
 * The rules every story of finds keeps for its pictures (#1689), checked for all of them, those
 * to come included: what the types cannot see. The types already make each story name a picture,
 * or why it has none, for every find, and refuse a crop under a no-derivatives licence; here,
 * that what is named is there.
 *
 * A story is found by its files, not by a list: any feature whose code mounts the find-story
 * kit must keep its pictures in `figures.ts`, and every `figures.ts` is checked.
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { SOURCES } from '../sources/registry';
import { FIND_FIGURES, type FindFigure } from './findFigures';

const FEATURES = import.meta.dirname;
const CROPS = join(FEATURES, '../../public/pictures/finds');

/** Each story's pictures, by its folder: every `figures.ts` that exports a map. */
const STORIES = Object.entries(
  import.meta.glob<Record<string, Readonly<Record<string, FindFigure>>>>('./*/figures.ts', {
    eager: true,
  }),
).map(([path, module]) => {
  const maps = Object.values(module);
  if (maps.length !== 1) throw new Error(`${path} should export one map of pictures`);
  return { story: basename(dirname(path)), figures: Object.entries(maps[0] ?? {}) };
});

/** The features whose code mounts the find-story kit. */
function storiesOnTheKit(): string[] {
  return readdirSync(FEATURES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((folder) =>
      readdirSync(join(FEATURES, folder))
        .filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'))
        .some((file) =>
          readFileSync(join(FEATURES, folder, file), 'utf8').includes('mountFindStory('),
        ),
    );
}

describe('the pictures of every story of finds (#1689)', () => {
  it('finds every story on the kit, each with its pictures in figures.ts', () => {
    const onKit = storiesOnTheKit();
    expect(onKit.length).toBeGreaterThanOrEqual(3);
    expect(onKit.filter((story) => !existsSync(join(FEATURES, story, 'figures.ts')))).toEqual([]);
    expect(STORIES.map(({ story }) => story).sort()).toEqual(onKit.sort());
  });

  it('has every Commons file it names looked up: else run `histeclipse-pipeline find-figures`', () => {
    const missing = STORIES.flatMap(({ story, figures }) =>
      figures.flatMap(([id, figure]) =>
        'commons' in figure && FIND_FIGURES.files[figure.commons] === undefined
          ? [`${story}/${id}: ${figure.commons}`]
          : [],
      ),
    );
    expect(missing).toEqual([]);
  });

  it('keeps every crop on disk, and says where it is from in its folder’s README', () => {
    const wrong = STORIES.flatMap(({ story, figures }) =>
      figures.flatMap(([id, figure]) => {
        if (!('crop' in figure)) return [];
        const file = join(CROPS, figure.crop);
        if (!existsSync(file)) return [`${story}/${id}: no ${figure.crop}`];
        const readme = join(dirname(file), 'README.md');
        const said = existsSync(readme) ? readFileSync(readme, 'utf8') : '';
        const line = said.split('\n').find((each) => each.includes(`\`${basename(file)}\``));
        if (line === undefined) return [`${story}/${id}: ${figure.crop} not in its README`];
        return line.includes(figure.licence) &&
          line.includes(SOURCES['collection' in figure ? figure.collection : figure.paper].url)
          ? []
          : [`${story}/${id}: its README line lacks its licence or its paper's address`];
      }),
    );
    expect(wrong).toEqual([]);
  });

  it('keeps no crop that no find shows', () => {
    const shown = new Set(
      STORIES.flatMap(({ figures }) =>
        figures.flatMap(([, figure]) => ('crop' in figure ? [figure.crop] : [])),
      ),
    );
    const kept = existsSync(CROPS)
      ? readdirSync(CROPS).flatMap((story) =>
          readdirSync(join(CROPS, story))
            .filter((file) => file !== 'README.md')
            .map((file) => `${story}/${file}`),
        )
      : [];
    expect(kept.filter((crop) => !shown.has(crop))).toEqual([]);
  });

  it('says what each picture shows, and why a find has none, in a sentence', () => {
    const short = STORIES.flatMap(({ story, figures }) =>
      figures.flatMap(([id, figure]) => {
        const text = 'shows' in figure ? figure.shows : 'none' in figure ? figure.none : null;
        return text === null || (text.length >= 30 && /[.!?]$/.test(text))
          ? []
          : [`${story}/${id}: “${text}”`];
      }),
    );
    expect(short).toEqual([]);
  });

  it('links each figure to its paper on the web', () => {
    const unlinked = STORIES.flatMap(({ story, figures }) =>
      figures.flatMap(([id, figure]) =>
        'paper' in figure && !SOURCES[figure.paper].url.startsWith('https://')
          ? [`${story}/${id}: ${figure.paper}`]
          : [],
      ),
    );
    expect(unlinked).toEqual([]);
  });
});
