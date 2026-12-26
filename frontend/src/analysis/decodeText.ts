/**
 * Reads the text of a file whose encoding is not known. Excel on Windows saves a plain CSV
 * as Windows-1252, where a curly apostrophe is not valid UTF-8, and older versions of
 * Notepad save UTF-16, which starts with a byte order mark.
 */
export function decodeText(contents: ArrayBuffer): string {
  const [first, second] = new Uint8Array(contents);
  if (first === 0xff && second === 0xfe) return new TextDecoder("utf-16le").decode(contents);
  if (first === 0xfe && second === 0xff) return new TextDecoder("utf-16be").decode(contents);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(contents);
  } catch {
    return new TextDecoder("windows-1252").decode(contents);
  }
}
