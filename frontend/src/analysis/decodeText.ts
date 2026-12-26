const NOT_TEXT =
  "That file is not plain text. If it is a spreadsheet, save it as a CSV and upload that.";

/**
 * Reads the text of a file whose encoding is not known. Excel on Windows saves a plain CSV
 * as Windows-1252, where a curly apostrophe is not valid UTF-8, and older versions of
 * Notepad save UTF-16, which starts with a byte order mark. Outside UTF-16 text never holds
 * a zero byte, while spreadsheets, PDFs and pictures nearly always do.
 */
function decode(contents: ArrayBuffer): string {
  const bytes = new Uint8Array(contents);
  const [first, second] = bytes;
  if (first === 0xff && second === 0xfe) return new TextDecoder("utf-16le").decode(contents);
  if (first === 0xfe && second === 0xff) return new TextDecoder("utf-16be").decode(contents);
  if (bytes.includes(0)) throw new Error(NOT_TEXT);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(contents);
  } catch {
    return new TextDecoder("windows-1252").decode(contents);
  }
}

/** Reads an uploaded file, with every line ending as \n. Excel's "CSV (Macintosh)" ends lines with a lone \r. */
export function decodeText(contents: ArrayBuffer): string {
  return decode(contents).replace(/\r\n?/g, "\n");
}
