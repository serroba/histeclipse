/**
 * The model in the reader's browser (#393): bge-small-en-v1.5 run by onnxruntime-web on a query,
 * to compare with the passages the build embedded with the same file. Everything is served from
 * this site (the model, its vocabulary, onnxruntime's WebAssembly), never from a third party, and
 * asked for only when the reader first searches by meaning. Nothing typed leaves the browser.
 *
 * Browser glue, covered by the end-to-end suite; the tokenizer is `wordpiece.ts`.
 */

import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';

import { EMBEDDING_MODEL } from './model';
import { sentenceVector } from './sentenceVector';
import { readVocabulary, tokenIds } from './wordpiece';

export interface Embedder {
  /** A query's unit vector, after the model's instruction for queries. */
  embedQuery(text: string): Promise<Float32Array>;
}

export async function loadEmbedder(base: string): Promise<Embedder> {
  const folder = `${base}models/${EMBEDDING_MODEL.name}/`;
  const [ort, vocabulary] = await Promise.all([
    import('onnxruntime-web/wasm'),
    fetch(`${folder}vocab.txt`).then(async (response) => {
      if (!response.ok) throw new Error(`vocab.txt: HTTP ${String(response.status)}`);
      return readVocabulary(await response.text());
    }),
  ]);
  ort.env.wasm.wasmPaths = { wasm };
  // Threads need a cross-origin isolated page, which a static host cannot promise.
  ort.env.wasm.numThreads = 1;
  const session = await ort.InferenceSession.create(`${folder}onnx/model_quantized.onnx`);
  return {
    embedQuery(text) {
      return sentenceVector(
        { Tensor: ort.Tensor, session },
        tokenIds(EMBEDDING_MODEL.query + text, vocabulary),
      );
    },
  };
}
