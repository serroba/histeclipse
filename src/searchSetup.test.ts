/// <reference types="node" />
import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { searchReaders } from '../search/testReaders';

// Full runs hide missing entries, since the search project prepares the files for everyone.
// The guide and the catalogue (including the virtual module behind whyContent) read them too.
function readsSearchFiles(file: string): boolean {
  const source = readFileSync(file, 'utf8');
  return (
    /\/(?:passagesFile|vite\.guide|vite\.catalog|whyContent)(?:\.ts)?['"]/.test(source) ||
    /public\/data\/(passages|passage-vectors)\.json/.test(source) ||
    /['"]virtual:catalogue-links['"]/.test(source)
  );
}

it('prepares the search files for every test that reads them (#2470)', () => {
  const readers = ['src', 'e2e'].flatMap((folder) =>
    readdirSync(folder, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith(folder === 'src' ? '.test.ts' : '.unit.ts'))
      .map((file) => folder + '/' + file.replaceAll('\\', '/'))
      .filter(readsSearchFiles),
  );
  expect([...searchReaders].sort()).toEqual(readers.sort());
});
