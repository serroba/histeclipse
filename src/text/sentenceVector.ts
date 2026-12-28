/**
 * One text's vector from the embedding model (#393), as both the reader's browser (a query) and
 * the build (the passages, `vite.search.ts`) make it, so that the two are measured alike.
 */

import type { InferenceSession, Tensor, TensorConstructor } from 'onnxruntime-web';

/** The most tokens the model reads of one text. */
export const MOST_TOKENS = 512;

/** The part of onnxruntime this needs. */
export interface Model {
  readonly Tensor: TensorConstructor;
  readonly session: {
    run(feeds: Record<string, Tensor>): ReturnType<InferenceSession['run']>;
  };
}

/** The unit vector of a text given as the model's tokens; one too long keeps its closing token. */
export async function sentenceVector(
  { Tensor, session }: Model,
  tokens: readonly number[],
): Promise<Float32Array> {
  const ids =
    tokens.length > MOST_TOKENS
      ? [...tokens.slice(0, MOST_TOKENS - 1), ...tokens.slice(-1)]
      : tokens;
  const tensor = (value: (id: number) => number) =>
    new Tensor(
      'int64',
      BigInt64Array.from(ids, (id) => BigInt(value(id))),
      [1, ids.length],
    );
  const output = await session.run({
    input_ids: tensor((id) => id),
    attention_mask: tensor(() => 1),
    token_type_ids: tensor(() => 0),
  });
  const hidden = output['last_hidden_state'];
  if (hidden === undefined) throw new Error('the model gave no last_hidden_state');
  // The first token's state, [CLS], is bge's sentence vector; made unit length.
  const vector = Float32Array.from((hidden.data as Float32Array).subarray(0, hidden.dims.at(-1)));
  const length = Math.hypot(...vector);
  return vector.map((part) => part / (length || 1));
}
