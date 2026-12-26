import { expect, test } from "vitest";
import { decodeText } from "./decodeText";

function decode(...bytes: number[]): string {
  return decodeText(new Uint8Array(bytes).buffer);
}

test("reads UTF-8 and drops its byte order mark", () => {
  expect(decode(0xef, 0xbb, 0xbf, 0x63, 0x61, 0x66, 0xc3, 0xa9)).toBe("café");
});

test("reads the Windows encoding Excel saves a plain CSV in", () => {
  expect(decode(0x49, 0x74, 0x92, 0x73, 0x20, 0x80, 0x35)).toBe("It’s €5");
});

test("reads UTF-16 in either byte order", () => {
  expect(decode(0xff, 0xfe, 0x48, 0x00, 0x69, 0x00)).toBe("Hi");
  expect(decode(0xfe, 0xff, 0x00, 0x48, 0x00, 0x69)).toBe("Hi");
});

test("refuses a file that is not text, such as a spreadsheet", () => {
  expect(() => decode(0x50, 0x4b, 0x03, 0x04, 0x14, 0x00)).toThrow("save it as a CSV");
});

test("reads an empty file as empty text", () => {
  expect(decode()).toBe("");
});

test("gives every kind of line ending as the same one", () => {
  const bytes = new TextEncoder().encode("Windows\r\nold Mac\rUnix\n");

  expect(decode(...bytes)).toBe("Windows\nold Mac\nUnix\n");
});
