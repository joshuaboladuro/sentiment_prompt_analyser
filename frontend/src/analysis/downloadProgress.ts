import type { ModelName } from "./protocol";

/**
 * Bytes of every file each model needs. The host compresses these files and sends no length
 * with them, so without this the browser cannot tell how much is left to download.
 */
export const DOWNLOAD_BYTES: Record<ModelName, number> = {
  sentiment: 23_789_708,
  embeddings: 23_685_047,
  labels: 26_362_172,
};

export interface DownloadProgress {
  loadedBytes: number;
  totalBytes: number;
}

/** Adds up the bytes of every file a model downloads, keeping only the latest count for each file. */
export function trackDownload(expectedBytes: number) {
  const files = new Map<string, number>();

  return (file: string, loaded: number): DownloadProgress => {
    files.set(file, loaded);
    let loadedBytes = 0;
    for (const bytes of files.values()) loadedBytes += bytes;
    return { loadedBytes, totalBytes: Math.max(expectedBytes, loadedBytes) };
  };
}
