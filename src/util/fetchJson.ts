/** Fetch a static data file and validate it against a runtime schema. */

import * as v from 'valibot';

/** How to treat the browser's copy of a file. */
interface CopyUse {
  readonly cache: NonNullable<RequestInit['cache']>;
}

/** Past the browser's copy, to the server, whose answer takes the copy's place. */
const PAST_COPY: CopyUse = { cache: 'reload' };

/** The slice of `fetch` used here. */
export type Fetch = (url: string, use?: CopyUse) => Promise<Response>;

/**
 * A data file fetched, asked once more past the browser's copy if the server failed (5xx). The
 * host can answer with a passing 503, and the browser can keep that answer for a while: asking
 * again with `cache: 'reload'` reaches the server, and puts the good answer in the copy's place.
 */
export function retryingFetch(raw: Fetch): Fetch {
  return async (url, use) => {
    const response = await (use === undefined ? raw(url) : raw(url, use));
    return response.status >= 500 ? raw(url, PAST_COPY) : response;
  };
}

export class CatalogError extends Error {
  override readonly name = 'CatalogError';
}

async function read<const Schema extends v.GenericSchema>(
  schema: Schema,
  url: string,
  answer: Promise<Response>,
): Promise<v.SafeParseResult<Schema>> {
  const response = await answer;
  if (!response.ok) {
    throw new CatalogError(`GET ${url} failed: HTTP ${String(response.status)}`);
  }
  const body: unknown = await response.json();
  return v.safeParse(schema, body);
}

/**
 * A file read and checked. The browser may hand over a copy up to a day old while it fetches a
 * new one (`stale-while-revalidate`), so after a deploy that changes a file's shape the copy of
 * an earlier visit does not fit the new code: one that does not fit is asked for once more, past
 * that copy.
 */
export async function getJson<const Schema extends v.GenericSchema>(
  fetchJson: Fetch,
  url: string,
  schema: Schema,
): Promise<v.InferOutput<Schema>> {
  let result = await read(schema, url, fetchJson(url));
  if (!result.success) result = await read(schema, url, fetchJson(url, PAST_COPY));
  if (!result.success) {
    const issue = result.issues[0];
    const path = v.getDotPath(issue) ?? '(root)';
    throw new CatalogError(`${url} does not match the catalog schema at ${path}: ${issue.message}`);
  }
  return result.output;
}
