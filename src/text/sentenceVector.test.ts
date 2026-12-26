import { describe, expect, it, vi } from 'vitest';

import { MOST_TOKENS, sentenceVector, type Model } from './sentenceVector';

type Feeds = Record<string, { data: BigInt64Array; dims: number[] }>;

/** A model whose hidden state is `parts`, and what it was fed. */
function fake(parts: number[] | null) {
  class Tensor {
    readonly data: BigInt64Array;
    readonly dims: number[];
    constructor(_type: string, data: BigInt64Array, dims: number[]) {
      this.data = data;
      this.dims = dims;
    }
  }
  const run = vi.fn<(feeds: Feeds) => Promise<object>>(() =>
    Promise.resolve(
      parts === null
        ? {}
        : { last_hidden_state: { data: Float32Array.from([...parts, 9, 9]), dims: [1, 2, 2] } },
    ),
  );
  return { model: { Tensor, session: { run } } as unknown as Model, run };
}

describe('a text’s vector', () => {
  it('Given its tokens, Then it is the first token’s state, made unit length', async () => {
    const { model, run } = fake([3, 4]);
    const vector = await sentenceVector(model, [101, 7, 102]);
    expect([...vector].map((part) => part.toFixed(2))).toEqual(['0.60', '0.80']);
    const feeds = run.mock.calls[0]?.[0];
    expect(feeds?.['input_ids']?.data).toEqual(BigInt64Array.from([101n, 7n, 102n]));
    expect(feeds?.['attention_mask']?.data).toEqual(BigInt64Array.from([1n, 1n, 1n]));
    expect(feeds?.['token_type_ids']?.dims).toEqual([1, 3]);
  });

  it('Given more tokens than the model reads, Then the end is cut and the closing token kept', async () => {
    const { model, run } = fake([1, 0]);
    await sentenceVector(model, [101, ...Array.from({ length: 600 }, () => 7), 102]);
    const ids = run.mock.calls[0]?.[0]['input_ids']?.data;
    expect(ids).toHaveLength(MOST_TOKENS);
    expect(ids?.at(-1)).toBe(102n);
  });

  it('Given a state of nothing, Then it stays nothing; given none at all, Then it says so', async () => {
    expect([...(await sentenceVector(fake([0, 0]).model, [101]))]).toEqual([0, 0]);
    await expect(sentenceVector(fake(null).model, [101])).rejects.toThrow(/last_hidden_state/);
  });
});
