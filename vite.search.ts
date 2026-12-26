/**
 * The search's files, written from the site's texts before Vite serves or builds it, and before
 * the tests (#2308): `public/data/passages.json`, and its passages' vectors for search by meaning
 * (`passage-vectors.json` and `.bin`, #393). Git ignores all three. They were kept in it, and any
 * two pull requests that changed a text conflicted on them.
 *
 * Embedding every passage takes minutes, so a vector is made only for a text that has none. Those
 * made before are found by the SHA-256 of their text, in a set saved in the repository (`search/`)
 * and in this checkout's cache, which CI keeps from the last run on `main`. A saved set that is
 * behind the texts is never wrong, only slower: refresh it with `pnpm vectors:save` when the build
 * says so. If two branches refresh it, either's pair of files will do.
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';

import { runnerImport, type Plugin } from 'vite';

import { sentenceVector } from './src/text/sentenceVector.ts';
import { readVocabulary, tokenIds } from './src/text/wordpiece.ts';
import { fetchModels } from './vite.models.ts';

/** How many parts a vector has, and what each is multiplied by before it is rounded to 8 bits. */
const DIMS = 384;
const SCALE = 127;
/** With more texts than this to embed, the build asks for the saved set to be refreshed. */
const MANY = 400;

const PASSAGES = 'public/data/passages.json';
const INDEX = 'public/data/passage-vectors.json';
const ROWS = 'public/data/passage-vectors.bin';
const SAVED = 'search/vectors';
const CACHE = 'node_modules/.cache/histeclipse/vectors';

/** Vectors made before: the served index of their time, and each row's text, by its key. */
interface Saved {
  readonly index: VectorsIndex;
  /** The SHA-256 of the rows, so that they are never read with another set's texts. */
  readonly rowsSha256: string;
  readonly texts: readonly string[];
}

/** The served index of the vectors; its contract is `VectorsIndexSchema` (`src/text/meaning.ts`). */
type VectorsIndex = ReturnType<typeof indexOf>;

/** What this reads of the passages (`src/text/passages.ts`). */
interface Passages {
  readonly passages: readonly {
    readonly id: string;
    readonly title: string;
    readonly text: string;
  }[];
}

type Embed = (text: string) => Promise<Float32Array>;

const sha256 = (content: string | Uint8Array): string =>
  createHash('sha256').update(content).digest('hex');

/** Write a file unless it already says this. Whole or not at all: others may be reading it. */
async function keep(path: string, content: string | Uint8Array): Promise<void> {
  const bytes = Buffer.from(content);
  const now = await readFile(path).catch(() => null);
  if (now?.equals(bytes) === true) return;
  await mkdir(dirname(path), { recursive: true });
  const part = `${path}.${String(process.pid)}.part`;
  await writeFile(part, bytes);
  await rename(part, path);
}

/** Say what the vectors' reader needs to know: whose they are, and in what order. */
function indexOf(passages: Passages['passages'], passagesText: string, revision: string) {
  return {
    schemaVersion: 1,
    sources: ['bgeSmall'],
    credit: "BAAI's bge-small-en-v1.5 embedding model, run over the site's own texts",
    licence: 'MIT',
    accessed: '2026-11-29',
    changes:
      'Each passage of passages.json embedded with the model at its revision and rounded to signed bytes; the day given as accessed is the day this header was added',
    model: 'bge-small-en-v1.5',
    revision,
    dims: DIMS,
    scale: SCALE,
    passagesSha256: sha256(passagesText),
    ids: passages.map(({ id }) => id),
  };
}

/** The model's revision, as `models.lock.json` pins it. */
async function revisionOf(root: string): Promise<string> {
  const raw = await readFile(join(root, 'models.lock.json'), 'utf8');
  return (JSON.parse(raw) as { embedding: { revision: string } }).embedding.revision;
}

/** The texts' modules import their features' styles, which `runnerImport` cannot read. */
const NO_STYLES: Plugin = {
  name: 'histeclipse-no-styles',
  enforce: 'pre',
  resolveId: (id) => (id.endsWith('.css') ? '\0no-styles' : null),
  load: (id) => (id === '\0no-styles' ? 'export {}' : null),
};

/** Write the passages from the texts as they are now, and their vectors' index. */
export async function writePassages(
  root: string,
): Promise<{ passages: Passages['passages']; index: VectorsIndex }> {
  // Through Vite, as the texts import JSON and modules only it resolves; without its own config,
  // which would start this again.
  const { module } = await runnerImport<{ sitePassages: () => Promise<Passages> }>(
    join(root, 'search/sitePassages.ts'),
    { root, configFile: false, logLevel: 'error', plugins: [NO_STYLES] },
  );
  const built = await module.sitePassages();
  const text = `${JSON.stringify(built)}\n`;
  const index = indexOf(built.passages, text, await revisionOf(root));
  await keep(join(root, PASSAGES), text);
  await keep(join(root, INDEX), `${JSON.stringify(index)}\n`);
  return { passages: built.passages, index };
}

/** What a passage is embedded as: its title, then its text. */
const passageText = ({ title, text }: { title: string; text: string }): string =>
  `${title}. ${text}`;

/** A text's key among saved vectors; another revision of the model shares none of them. */
export const textKey = (revision: string, text: string): string => sha256(`${revision}\n${text}`);

/**
 * The vectors in a saved set, by their text's key; none where it is missing, or its rows are not
 * the ones its texts were saved with. The rows are compressed not only for their size: as they
 * were, git took them for the old `passage-vectors.bin` renamed, and merged a branch's into them.
 */
export async function savedRows(path: string): Promise<Map<string, Uint8Array>> {
  try {
    const { index, rowsSha256, texts } = JSON.parse(
      await readFile(`${path}.json`, 'utf8'),
    ) as Saved;
    const rows = gunzipSync(await readFile(`${path}.bin.gz`));
    if (index.dims !== DIMS || rows.length !== texts.length * DIMS || sha256(rows) !== rowsSha256)
      return new Map();
    return new Map(texts.map((key, row) => [key, rows.subarray(row * DIMS, (row + 1) * DIMS)]));
  } catch {
    return new Map();
  }
}

/** Each text's row, saved or made now, in order; and how many were made. */
export async function rowsOf(
  texts: readonly string[],
  revision: string,
  saved: ReadonlyMap<string, Uint8Array>,
  embedder: () => Promise<Embed>,
): Promise<{ rows: Uint8Array; made: number }> {
  const rows = new Uint8Array(texts.length * DIMS);
  let embed: Embed | null = null;
  let made = 0;
  for (const [at, text] of texts.entries()) {
    let row = saved.get(textKey(revision, text));
    if (row === undefined) {
      embed ??= await embedder();
      const vector = await embed(text);
      row = new Uint8Array(Int8Array.from(vector, (part) => Math.round(part * SCALE)).buffer);
      made += 1;
    }
    rows.set(row, at * DIMS);
  }
  return { rows, made };
}

/** The model the site serves, run here by the runtime the reader's browser runs it with. */
async function siteEmbedder(root: string): Promise<Embed> {
  const ort = await import('onnxruntime-web/wasm');
  ort.env.wasm.numThreads = 1;
  const folder = join(root, 'public/models/bge-small-en-v1.5');
  const vocabulary = readVocabulary(await readFile(join(folder, 'vocab.txt'), 'utf8'));
  const model = await readFile(join(folder, 'onnx/model_quantized.onnx'));
  const session = await ort.InferenceSession.create(model);
  return (text) => sentenceVector({ Tensor: ort.Tensor, session }, tokenIds(text, vocabulary));
}

/** Write the passages and their vectors, embedding only the texts that have none saved. */
async function writeSearch(root: string, say: (message: string) => void): Promise<void> {
  const { passages, index } = await writePassages(root);
  const texts = passages.map(passageText);
  const saved = new Map([
    ...(await savedRows(join(root, CACHE))),
    ...(await savedRows(join(root, SAVED))),
  ]);
  const start = performance.now();
  const { rows, made } = await rowsOf(texts, index.revision, saved, () => siteEmbedder(root));
  await keep(join(root, ROWS), rows);
  if (made > 0) {
    const seconds = ((performance.now() - start) / 1000).toFixed(1);
    say(`search: embedded ${String(made)} of ${String(texts.length)} texts in ${seconds} s`);
  }
  if (made > MANY) say('search: many texts have no saved vector: run `pnpm vectors:save`');
  const set = {
    index,
    rowsSha256: sha256(rows),
    texts: texts.map((text) => textKey(index.revision, text)),
  } satisfies Saved;
  const places = process.env['SAVE_VECTORS'] === '1' ? [CACHE, SAVED] : [CACHE];
  for (const place of places) {
    await keep(join(root, `${place}.json`), `${JSON.stringify(set)}\n`);
    await keep(join(root, `${place}.bin.gz`), gzipSync(rows, { level: 9 }));
  }
}

/** Fetch the model and write the search's files before serving or building; never under the tests. */
export function searchFiles(): Plugin {
  return {
    name: 'histeclipse-search-files',
    apply: () => process.env['VITEST'] === undefined,
    async buildStart() {
      const root = process.cwd();
      await fetchModels(root);
      await writeSearch(root, (message) => {
        this.info(message);
      });
    },
  };
}
