import { loadGaiaStars, type GaiaStars } from '../../data/gaiaStars';
import type { Fetch } from '../../util/fetchJson';

// Both observers share one verified sample, even if the reader switches views
// during the download. A failure leaves the next explicit request free to retry.
const samples = new WeakMap<Fetch, Promise<GaiaStars | null>>();
export function gaiaSample(request: Fetch): Promise<GaiaStars | null> {
  const pending = samples.get(request);
  if (pending) return pending;
  const sample = loadGaiaStars(request).catch(() => {
    samples.delete(request);
    return null;
  });
  samples.set(request, sample);
  return sample;
}
