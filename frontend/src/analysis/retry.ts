export const RETRY_DELAYS_MS = [1000, 3000];

/** Runs a download again after each delay if it fails, then gives up with the last error. */
export async function withRetries<T>(
  load: () => Promise<T>,
  delays: number[] = RETRY_DELAYS_MS,
): Promise<T> {
  for (const delay of delays) {
    try {
      return await load();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return load();
}

/** Shares one load between every caller. A failed load is forgotten, so the next call tries again. */
export function loadOnce<T>(load: () => Promise<T>): () => Promise<T> {
  let current: Promise<T> | undefined;
  return () => {
    if (!current) {
      current = load();
      current.catch(() => {
        current = undefined;
      });
    }
    return current;
  };
}
