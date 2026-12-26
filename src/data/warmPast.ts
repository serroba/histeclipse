/**
 * Two warm periods of the past as climate models simulate them (#533): the Last Interglacial,
 * 127,000 years ago (PMIP4), and the mid-Pliocene, 3.2 million (PlioMIP2). Each map is a change
 * from the models' pre-industrial climate, not a temperature.
 */

import type * as v from 'valibot';

import { getJson, type Fetch } from '../util/fetchJson';
import { WarmPastSchema } from './contracts/climateMaps';

export type WarmPast = v.InferOutput<typeof WarmPastSchema>;

export function loadWarmPast(url: string, fetchJson: Fetch): Promise<WarmPast> {
  return getJson(fetchJson, url, WarmPastSchema);
}
