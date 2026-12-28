/// <reference types="node" />
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import lock from '../../models.lock.json';
import saved from '../../search/vectors.json';
import { rowsOf, savedRows, textKey } from '../../vite.search.ts';

const DIMS = 384;
const vector = (first: number) => Float32Array.from({ length: DIMS }, (_, i) => (i ? 0 : first));

describe('the vectors of the site’s texts (#2308)', () => {
  let folder = '';
  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), 'vectors-'));
  });
  afterAll(() => rm(folder, { recursive: true }));

  it('Given one text saved and one new, Then only the new one is embedded, each in its place', async () => {
    const embed = vi.fn<(text: string) => Promise<Float32Array>>(() => Promise.resolve(vector(-1)));
    const known = new Map([[textKey('r1', 'Io. Volcanic.'), new Uint8Array(DIMS).fill(5)]]);
    const { rows, made } = await rowsOf(['Europa. Ice.', 'Io. Volcanic.'], 'r1', known, () =>
      Promise.resolve(embed),
    );
    expect(made).toBe(1);
    expect(embed.mock.calls).toEqual([['Europa. Ice.']]);
    expect(new Int8Array(rows.buffer)[0]).toBe(-127);
    expect(rows[DIMS]).toBe(5);
  });

  it('Given every text saved, Then the model is never started', async () => {
    const start = vi.fn(() => Promise.reject(new Error('started')));
    const known = new Map([[textKey('r1', 'Io.'), new Uint8Array(DIMS)]]);
    await expect(rowsOf(['Io.'], 'r1', known, start)).resolves.toMatchObject({ made: 0 });
    // Another revision of the model shares none of them.
    await expect(rowsOf(['Io.'], 'r2', known, start)).rejects.toThrow('started');
  });

  it('Given the set saved in the repository, Then it is of the pinned model, one row a text', async () => {
    expect(saved.index.revision).toBe(lock.embedding.revision);
    expect((await savedRows('search/vectors')).size).toBe(new Set(saved.texts).size);
  });

  it('Given no saved set, or rows that are not its texts’, Then it holds nothing', async () => {
    expect((await savedRows(join(folder, 'none'))).size).toBe(0);
    const path = join(folder, 'set');
    const rows = new Uint8Array(DIMS).fill(1);
    const rowsSha256 = createHash('sha256').update(rows).digest('hex');
    const set = { index: { dims: DIMS }, rowsSha256, texts: ['a'] };
    await writeFile(`${path}.json`, JSON.stringify(set));
    await writeFile(`${path}.bin.gz`, gzipSync(rows));
    expect([...(await savedRows(path)).keys()]).toEqual(['a']);
    // As many rows, but another branch's.
    await writeFile(`${path}.bin.gz`, gzipSync(new Uint8Array(DIMS).fill(2)));
    expect((await savedRows(path)).size).toBe(0);
  });
});
