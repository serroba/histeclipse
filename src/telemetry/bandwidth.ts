/** Annotate existing fetch spans only. Browser timing sizes are zero for our cross-origin
 * releases. Content-Length is CORS-readable, including on a browser cache hit. It measures
 * the encoded response body represented by a fetch, not bytes billed by the origin.
 */
import providers from '../data/scientificProviders.json' with { type: 'json' };
import type { Attributes } from './attributes';

const sites = [
  ['viewer', 'https://histeclipse.limits.world/'],
  ['earth', providers.earth.root + 'releases/'],
  ['universe', providers.universe.root + 'releases/'],
] as const;

export function bandwidthAttributes(
  response: Pick<Response, 'url' | 'headers' | 'status' | 'redirected'>,
): Attributes {
  if (response.status !== 200 || response.redirected) return {};
  const site = sites.find(([, prefix]) => response.url.startsWith(prefix));
  if (!site) return {};
  // Never export the requested path, query, or arbitrary response headers here.
  const type = response.url.split(/[?#]/, 1)[0]?.split('.').at(-1);
  const format =
    type !== undefined && ['json', 'bin', 'png', 'webp', 'onnx'].includes(type) ? type : 'other';
  const attrs = { 'bandwidth.site': site[0], 'bandwidth.format': format };
  const header = response.headers.get('content-length');
  const bytes = Number(header);
  return header !== null && /^\d+$/.test(header) && Number.isSafeInteger(bytes)
    ? { ...attrs, 'bandwidth.body_bytes': bytes }
    : attrs;
}
