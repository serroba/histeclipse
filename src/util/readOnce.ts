/**
 * A file a card reads when it is first asked for (#1656, #1657): read once and kept, and read
 * again only after a failure, so a card asked for again after one tries again.
 */
export function readOnce<T>(load: () => Promise<T>): () => Promise<T> {
  let loading: Promise<T> | null = null;
  return () => {
    if (loading === null) {
      const started = load();
      loading = started;
      started.catch(() => {
        loading = null;
      });
    }
    return loading;
  };
}
