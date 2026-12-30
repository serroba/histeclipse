/** Keep the sky visible while the constellation and its depth data load. */
export interface SkyDeparture {
  readonly box: DOMRect;
  readonly top: number;
  readonly bottom: number;
  readonly restore: () => void;
  readonly release: () => void;
}
const pending = new WeakMap<Document, SkyDeparture>();
export function holdSky(page: Document, sky: SkyDeparture): void {
  pending.set(page, sky);
}
export function takeSky(page: Document): SkyDeparture | undefined {
  const held = pending.get(page);
  pending.delete(page);
  return held;
}
