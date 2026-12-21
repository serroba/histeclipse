/** A single replaceable M51 build. Disabled storage, blocked upgrades and quota errors
 * are cache misses. No connection or transaction is held during reconstruction. */
import type { PreparedBody } from './volumeMaps';

interface Entry {
  readonly key: string;
  readonly bodies: readonly PreparedBody[];
}

function store(entry?: Entry) {
  return new Promise<Entry | undefined>((resolve, reject) => {
    const open = indexedDB.open('histeclipse-m51', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('volume');
    open.onerror = open.onblocked = () => {
      reject(new Error('M51 cache unavailable'));
    };
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction('volume', entry ? 'readwrite' : 'readonly');
        const volumes = tx.objectStore('volume');
        const read = entry ? undefined : volumes.get('m51');
        if (entry) volumes.put(entry, 'm51');
        tx.oncomplete = () => {
          resolve(read?.result as Entry | undefined);
        };
        tx.onabort = () => {
          reject(new Error('M51 cache transaction failed'));
        };
      } catch (error) {
        reject(new Error('M51 cache transaction unavailable', { cause: error }));
      } finally {
        db.close();
      }
    };
  });
}

export async function cachedWhirlpool(
  key: string,
  build: () => Promise<readonly PreparedBody[]>,
  access = store,
): Promise<readonly PreparedBody[]> {
  const known = await access().catch(() => undefined);
  if (known?.key === key) return known.bodies;
  const bodies = await build();
  await access({ key, bodies }).catch(() => undefined);
  return bodies;
}
