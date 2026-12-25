import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { StoredUsage, Usage, UsageStore } from "./usage";

function pathFor(day: string): string {
  return `usage/${day}.json`;
}

/** Whether a Blob store is connected to this deployment. */
export function hasBlobStore(): boolean {
  return Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
}

/** Keeps each day's counts as one small private file, so they survive restarts and deployments. */
export const blobUsageStore: UsageStore = {
  async read(day): Promise<StoredUsage> {
    // The cache is skipped because a stale count would let calls through.
    const found = await get(pathFor(day), { access: "private", useCache: false });
    if (!found?.stream) return { usage: { total: 0, visitors: {} }, version: null };

    const usage: Usage = await new Response(found.stream).json();
    return { usage, version: found.blob.etag };
  },

  async write(day, usage, version) {
    // Without a version this is the day's first write, which fails if the file exists by now.
    const condition = version ? { allowOverwrite: true, ifMatch: version } : {};
    try {
      await put(pathFor(day), JSON.stringify(usage), {
        access: "private",
        contentType: "application/json",
        ...condition,
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return false;
      throw error;
    }
  },
};
