/**
 * The passages' meanings, packed for search by meaning (#2308). The repository keeps each vector
 * on a line of its own (`src/text/passageVectors.tsv`, by the pipeline's `passage-vectors`), so
 * that git can merge two branches that each change a text. The site is served them as before: rows
 * of bytes (`data/passage-vectors.bin`) and their index beside them, written here under `public/`,
 * which git ignores for these two, before Vite serves, tests or builds.
 */

import { createHash } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import type { Plugin } from 'vite';

const KEPT = join('src', 'text', 'passageVectors.tsv');
const REBUILD = 'run `pnpm passages`';

/** The first line of the kept file: the model all its vectors are from, and their shape. */
interface Made {
  readonly model: string;
  readonly revision: string;
  readonly dims: number;
  readonly scale: number;
}

interface Row {
  readonly id: string;
  /** The start of the SHA-256 of the text the vector was made from. */
  readonly text: string;
  readonly vector: Buffer;
}

interface PassageText {
  readonly id: string;
  readonly title: string;
  readonly text: string;
}

const sha256 = (text: string): string => createHash('sha256').update(text).digest('hex');

/** What a line says its vector was made from: the title and text, as the pipeline embeds them. */
export const textHash = ({ title, text }: PassageText): string =>
  sha256(`${title}. ${text}`).slice(0, 16);

/** The kept file read: its model, and a row for each passage. */
export function keptVectors(tsv: string): { readonly made: Made; readonly rows: readonly Row[] } {
  const [first = '', ...lines] = tsv.trimEnd().split('\n');
  const made = JSON.parse(first) as Made;
  const rows = lines.map((line, index) => {
    const [id = '', text = '', packed = ''] = line.split('\t');
    const vector = Buffer.from(packed, 'base64');
    if (vector.length !== made.dims) {
      throw new Error(`${KEPT}:${String(index + 2)} is no vector of ${id}: ${REBUILD}`);
    }
    return { id, text, vector };
  });
  return { made, rows };
}

/** The passages whose kept vector is missing, out of place or of another text. */
export function staleVectors(
  passages: readonly PassageText[],
  rows: readonly Row[],
): readonly string[] {
  return [
    ...passages.flatMap((passage, index) =>
      rows[index]?.id === passage.id && rows[index].text === textHash(passage) ? [] : [passage.id],
    ),
    ...rows.slice(passages.length).map(({ id }) => id),
  ];
}

/** The two files the site is served, of the kept vectors and the passages file as it is. */
export function packedVectors(
  tsv: string,
  passagesFile: string,
): { readonly index: string; readonly bin: Buffer; readonly stale: readonly string[] } {
  const { made, rows } = keptVectors(tsv);
  const { passages } = JSON.parse(passagesFile) as { readonly passages: readonly PassageText[] };
  const index = {
    schemaVersion: 1,
    sources: ['bgeSmall'],
    credit: "BAAI's bge-small-en-v1.5 embedding model, run over the site's own texts",
    licence: 'MIT',
    accessed: '2026-11-29',
    changes:
      'Each passage of passages.json embedded with the model at its revision and rounded to signed bytes; the day given as accessed is the day this file was last written',
    ...made,
    passagesSha256: sha256(passagesFile),
    ids: rows.map(({ id }) => id),
  };
  return {
    index: `${JSON.stringify(index)}\n`,
    bin: Buffer.concat(rows.map(({ vector }) => vector)),
    stale: staleVectors(passages, rows),
  };
}

/** Write `body`, whole or not at all: tests and a build may start at the same moment. */
function put(path: string, body: string | Buffer): void {
  const part = `${path}.${String(process.pid)}.part`;
  writeFileSync(part, body);
  renameSync(part, path);
}

/** Pack the vectors before serving, testing or building; a build refuses any out of date. */
export function passageVectors(): Plugin {
  return {
    name: 'histeclipse-passage-vectors',
    configResolved({ root, command }) {
      const data = join(root, 'public', 'data');
      const { index, bin, stale } = packedVectors(
        readFileSync(join(root, KEPT), 'utf8'),
        readFileSync(join(data, 'passages.json'), 'utf8'),
      );
      // Served or tested, they are packed as they are: `meaning.test.ts` says which are stale.
      if (command === 'build' && stale.length > 0) {
        throw new Error(`Search by meaning is out of date for ${stale.join(', ')}: ${REBUILD}`);
      }
      put(join(data, 'passage-vectors.bin'), bin);
      put(join(data, 'passage-vectors.json'), index);
    },
  };
}
