/**
 * Wraps a loader in a per-process memory cache. Concurrent callers share one in-flight request,
 * and failures aren't cached, so the next call retries.
 */
export function cachedFor<T>(ttlMs: number, load: () => Promise<T>): () => Promise<T> {
  let cached: { at: number; value: T } | null = null;
  let pending: Promise<T> | null = null;

  return () => {
    if (cached && Date.now() - cached.at < ttlMs) return Promise.resolve(cached.value);
    if (!pending) {
      pending = load()
        .then((value) => {
          cached = { at: Date.now(), value };
          return value;
        })
        .finally(() => {
          pending = null;
        });
    }
    return pending;
  };
}

export const SIX_HOURS = 6 * 60 * 60 * 1000;
