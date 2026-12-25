const PARAMETER = "text";

/**
 * The text travels in the part of the link after the #, which browsers never
 * send to a server, so sharing a result stores nothing anywhere.
 */
export function buildShareLink(text: string, pageUrl: string): string {
  const url = new URL(pageUrl);
  url.hash = new URLSearchParams({ [PARAMETER]: text }).toString();
  return url.toString();
}

export function readSharedText(hash: string, maxLength: number): string | null {
  const text = new URLSearchParams(hash.replace(/^#/, "")).get(PARAMETER);
  return text ? text.slice(0, maxLength) : null;
}
