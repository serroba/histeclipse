import { children, readField } from './stellarPackets';

export interface StellarRequest {
  field: string;
  stars: string;
  deep?: string;
}

async function unpack(url: string) {
  const response = await fetch(url);
  if (!response.ok || !response.body) throw new Error('M51 model unavailable');
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

async function load(files: StellarRequest) {
  const data = await unpack(files.field);
  const field = readField(data);
  const parent = { xyz: field.populations.xyz.slice(), light: field.populations.light.slice() };
  postMessage({ field }, { transfer: [data] });
  for (const url of [files.stars, files.deep]) {
    if (url === undefined) break;
    const stars = children(
      parent,
      new Int8Array(await unpack(url)),
      url === files.stars ? 5194 : 5195,
    );
    postMessage({ stars }, { transfer: [stars.xyz.buffer, stars.light.buffer] });
  }
}

addEventListener('message', (event: MessageEvent<StellarRequest>) => {
  void load(event.data)
    .then(() => {
      postMessage({ done: true });
    })
    .catch(() => {
      postMessage({ failed: true });
    });
});
