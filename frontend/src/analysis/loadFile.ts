import { sortsIntoGroups, type GroupColumn } from "./breakdown";
import { parseCsv } from "./csv";
import { decodeText } from "./decodeText";
import { parseDay } from "./timeline";

const HEADER_NAMES = new Set([
  "text",
  "message",
  "review",
  "comment",
  "feedback",
  "content",
  "body",
  "tweet",
]);
const DATE_HEADER_NAMES = new Set([
  "date",
  "day",
  "created",
  "created_at",
  "posted",
  "posted_at",
  "submitted",
  "submitted_at",
  "time",
  "timestamp",
  "datetime",
]);

export interface DateColumn {
  /** The header of the column the dates came from. */
  column: string;
  /** The day of each message as YYYY-MM-DD, in the same order, null where it could not be read. */
  days: (string | null)[];
}

export interface LoadedFile {
  messages: string[];
  /** The header of the CSV column that was read, or null when no header was recognised. */
  column: string | null;
  /** Present when the CSV also has a column of dates beside the messages. */
  dates: DateColumn | null;
  /** The other columns that sort the messages into groups, such as a product or a region. */
  groups: GroupColumn[];
}

export function messagesFromLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Reads the messages from a CSV. A real export rarely has them first, so the column whose
 * header has a recognisable name is used wherever it sits. With no such header the first
 * column is read and every row counts as a message. A column of dates is picked up the
 * same way, and so are columns that group the messages, but only beside a named message
 * column, since they all rely on the header row.
 */
export function messagesFromCsv(text: string): LoadedFile {
  const rows = parseCsv(text);
  const header = (rows[0] ?? []).map((name) => name.trim());
  const named = header.findIndex((name) => HEADER_NAMES.has(name.toLowerCase()));
  if (named === -1) {
    const messages = rows.map((row) => row[0].trim()).filter(Boolean);
    return { messages, column: null, dates: null, groups: [] };
  }

  const kept = rows.slice(1).filter((row) => row[named]?.trim());
  const cells = (index: number) => kept.map((row) => (row[index] ?? "").trim());
  const dated = header.findIndex((name) =>
    DATE_HEADER_NAMES.has(name.toLowerCase().replace(/[ -]/g, "_")),
  );
  return {
    messages: cells(named),
    column: header[named],
    dates: dated === -1 ? null : { column: header[dated], days: cells(dated).map(parseDay) },
    groups: header
      .map((column, index) => ({ column, values: cells(index) }))
      .filter(
        ({ column }, index) =>
          index !== named && index !== dated && header.indexOf(column) === index,
      )
      .filter(sortsIntoGroups),
  };
}

/** Reads one message per line or per CSV row from a file the visitor picked. */
export async function messagesFromFile(file: File): Promise<LoadedFile> {
  const contents = decodeText(await file.arrayBuffer());
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return { messages: messagesFromLines(contents), column: null, dates: null, groups: [] };
  }
  const loaded = messagesFromCsv(contents);
  // Line breaks inside one CSV cell would otherwise split it into several messages.
  const messages = loaded.messages.map((message) => message.replace(/\s*\n\s*/g, " "));
  return { ...loaded, messages };
}

const EITHER = new Intl.ListFormat("en-GB", { type: "disjunction" });

/** A line or two telling the visitor what was taken from their file. */
export function describeLoad(
  fileName: string,
  { messages, column, dates, groups }: LoadedFile,
): string {
  const count = `${messages.length} ${messages.length === 1 ? "message" : "messages"}`;
  if (!fileName.toLowerCase().endsWith(".csv")) return `Read ${count} from ${fileName}.`;
  const read = `Read ${count} from the ${column ?? "first"} column of ${fileName}`;
  const split =
    groups.length > 0
      ? ` The results can be split by ${EITHER.format(groups.map((group) => group.column))}.`
      : "";
  if (!dates) return `${read}.${split}`;
  return dates.days.some((day) => day !== null)
    ? `${read}, with their dates from the ${dates.column} column.${split}`
    : `${read}. The ${dates.column} column could not be read as dates, which need the year first, like 2026-10-05.${split}`;
}
