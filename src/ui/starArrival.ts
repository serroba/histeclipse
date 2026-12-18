/** The globe and system viewer render in separate WebGL contexts. Keep the last
 * approach pose until the new scene covers it. Only a visit from a star has one. */
export interface StarArrival {
  readonly x: number;
  readonly y: number;
  readonly release: () => void;
}

const pending = new WeakMap<Document, StarArrival>();

export function holdStar(page: Document, arrival: StarArrival): void {
  pending.get(page)?.release();
  pending.set(page, arrival);
}

export function takeStar(page: Document): StarArrival | undefined {
  const star = pending.get(page);
  pending.delete(page);
  return star;
}
