/**
 * A study named anywhere in the project links to it (#1620, #1643). Every `[label](id)` must name
 * a source the registry knows; and the studies still named without a link, "(Allen & Etienne)",
 * are counted in each area of the project, a count that may only come down as each area is
 * moved to the markup (epic #1642).
 *
 * What is read: every file git tracks, as citeScan.ts reads its kind, except those in
 * citeExclusions.json. It reads the whole of public/data, so it runs on its own, in CI's Web job,
 * and not with the unit tests: `pnpm lint:cite` (CITE_LINT=1).
 */

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { bareCitations, citedIds } from './cite';
import baselineJson from './citeBaseline.json' with { type: 'json' };
import exclusionsJson from './citeExclusions.json' with { type: 'json' };
import unlinkedJson from './citeUnlinked.json' with { type: 'json' };
import { AREAS, type Area, areaOf, isExcluded, kindOf, wordsOf } from './citeScan';
import { SOURCES } from './registry';

/**
 * Studies named without a link, in each area, as last lowered: each may only come down. Lower an
 * area when the test asks, once it is SLACK below, not in every PR (#479), so migrations in the
 * same area seldom touch the same number.
 */
const BASELINE: Readonly<Record<Area, number>> = baselineJson;
const SLACK = 25;

/**
 * Studies named without a link on purpose, in each file, each with its reason (#1626): a book
 * with no DOI, or words that can only be plain text (a dropdown option, a tooltip, a legend).
 * Their words are taken out before counting; each must still be in its file.
 */
const UNLINKED: Readonly<Record<string, Readonly<Record<string, string>>>> = unlinkedJson;

/** A file's words with the studies it names unlinked on purpose taken out. */
function counted(path: string, words: readonly string[]): string[] {
  const phrases = Object.keys(UNLINKED[path] ?? {});
  return words.map((words) =>
    phrases.reduce((left, phrase) => left.split(phrase).join(' '), words),
  );
}

const ROOT = join(import.meta.dirname, '..', '..');

function trackedFiles(): string[] {
  return execFileSync('git', ['ls-files', '-z'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  })
    .split('\0')
    .filter((path) => path !== '' && !isExcluded(path, Object.keys(exclusionsJson)));
}

interface Read {
  readonly path: string;
  readonly area: Area;
  /** Markdown and HTML have links of their own: `[x](LICENSE)` is not the site's markup. */
  readonly markup: boolean;
  readonly words: readonly string[];
}

function readAll(): Read[] {
  return trackedFiles().flatMap((path) => {
    const kind = kindOf(path);
    if (kind === null) return [];
    let text: string;
    try {
      text = readFileSync(join(ROOT, path), 'utf8');
    } catch {
      return []; // Tracked, but deleted in the working tree.
    }
    const area = areaOf(path);
    // Tests feed the renderer, and the pipeline's writers, made-up ids on purpose.
    const markup =
      kind !== 'text' && area !== 'src-tests' && !path.startsWith('data-pipeline/tests/');
    return [{ path, area, markup, words: wordsOf(kind, text) }];
  });
}

describe.runIf(process.env['CITE_LINT'] === '1')('citations across the project (#1643)', () => {
  const started = performance.now();
  const files = readAll();
  const seconds = (performance.now() - started) / 1000;

  it('Given a [label](id) anywhere, Then the registry knows its source', () => {
    const unknown = files.flatMap(({ path, markup, words }) =>
      (markup ? words : [])
        .flatMap(citedIds)
        .filter((id) => !Object.hasOwn(SOURCES, id))
        .map((id) => `${path}: ${id}`),
    );
    expect(unknown, 'cite a source by its id in sources.json, or a study by doi:…').toEqual([]);
  });

  it('Given the studies named without a link, Then no area has more than its baseline', () => {
    const counts = files
      .map(({ path, area, words }) => ({
        path,
        area,
        bare: counted(path, words).flatMap(bareCitations).length,
      }))
      .filter((each) => each.bare > 0);
    const report = AREAS.map(({ area }) => {
      const mine = counts.filter((each) => each.area === area);
      const total = mine.reduce((sum, each) => sum + each.bare, 0);
      const worst = mine
        .sort((a, b) => b.bare - a.bare)
        .slice(0, 5)
        .map((each) => `    ${each.path}: ${String(each.bare)}`);
      return { area, total, baseline: BASELINE[area], worst };
    });
    process.stdout.write(
      [
        `Studies named without a link (read in ${seconds.toFixed(1)} s):`,
        ...report.flatMap(({ area, total, baseline, worst }) => [
          `  ${area}: ${String(total)} of ${String(baseline)}`,
          ...worst,
        ]),
      ].join('\n') + '\n',
    );
    const how =
      "write a study's name as [Allen & Etienne](allenEtienne2008), or [Villmoare et al.](doi:10.1126/science.aaa1343); in Markdown, a link to doi.org";
    const over = report
      .filter(({ total, baseline }) => total > baseline)
      .map(({ area, total, baseline }) => `${area}: ${String(total)} > ${String(baseline)}`);
    expect(over, how).toEqual([]);
    const stale = report
      .filter(({ total, baseline }) => baseline - total >= SLACK)
      .map(({ area, total }) => `${area}: lower it to ${String(total)}`);
    expect(stale, 'lower citeBaseline.json').toEqual([]);
  });

  it('Given a study named unlinked on purpose, Then its file still names it, for a reason', () => {
    const byPath = new Map(files.map((each) => [each.path, each.words.join('\n')]));
    const gone = Object.entries(UNLINKED).flatMap(([path, phrases]) =>
      Object.entries(phrases)
        .filter(
          ([phrase, reason]) => reason.trim() === '' || !(byPath.get(path) ?? '').includes(phrase),
        )
        .map(([phrase]) => `${path}: ${phrase}`),
    );
    expect(gone, 'remove it from citeUnlinked.json, or give its reason').toEqual([]);
  });
});
