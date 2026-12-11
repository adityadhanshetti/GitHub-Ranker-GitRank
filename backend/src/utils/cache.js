// Small TTL cache with in-flight de-duplication. Swap for Redis when running multiple instances.
const store = new Map();
const inflight = new Map();

export async function cached(key, ttlMs, loader) {
  const hit = store.get(key);
  if (hit && hit.exp > Date.now()) return hit.value;
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    try {
      const value = await loader();
      store.set(key, { value, exp: Date.now() + ttlMs });
      if (store.size > 2000) store.delete(store.keys().next().value);
      return value;
    } finally { inflight.delete(key); }
  })();
  inflight.set(key, p);
  return p;
}
export const invalidate = (prefix = '') => {
  for (const k of store.keys()) if (k.startsWith(prefix)) store.delete(k);
};
