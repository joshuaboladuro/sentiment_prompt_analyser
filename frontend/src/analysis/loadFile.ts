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
const DATE_WORDS = ["date", "time", "timestamp"];
const WRITING_WORDS = ["created", "posted", "published", "submitted"];

/** Longer cells are more likely to be a message about a review than a header such as "Review Text". */
const LONGEST_HEADER_WORDS = 3;
/** Ids, dates and ratings hold one word a row, so a column of messages has to beat this on average. */
const MIN_WORDS_A_ROW = 2;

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

/** The words of a short header, so that "Review Text", "reviewText" and "review_text" are alike. */
function headerWords(name: string): string[] {
  const words =
    name
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .toLowerCase()
      .match(/[a-z]+/g) ?? [];
  return words.length <= LONGEST_HEADER_WORDS ? words : [];
}

function mentionsMessages(name: string): boolean {
  return headerWords(name).some(
    (word) => HEADER_NAMES.has(word) || HEADER_NAMES.has(word.replace(/s$/, "")),
  );
}

/** Takes "Review Date" and "date_posted", but not a date about something else, such as a birth date. */
function isDateHeader(name: string): boolean {
  if (DATE_HEADER_NAMES.has(name.toLowerCase().replace(/[ -]/g, "_"))) return true;
  const words = headerWords(name);
  return (
    DATE_WORDS.some((word) => words.includes(word)) &&
    (mentionsMessages(name) || WRITING_WORDS.some((word) => words.includes(word)))
  );
}

function countWords(rows: string[][], column: number): number {
  return rows.reduce((total, row) => total + (row[column]?.match(/\S+/g)?.length ?? 0), 0);
}

/** The column with the most words, looking first at those whose header mentions messages. */
function wordiestColumn(header: string[], rows: string[][]): number {
  const counts = header.map((name, column) => (isDateHeader(name) ? 0 : countWords(rows, column)));
  const likely = counts.map((count, column) =>
    mentionsMessages(header[column]) && count > rows.length * MIN_WORDS_A_ROW ? count : 0,
  );
  const choices = likely.some(Boolean) ? likely : counts;
  return choices.indexOf(Math.max(...choices));
}

/**
 * Reads the messages from a CSV. A real export rarely has them first, so the column whose
 * header has a recognisable name is used wherever it sits, and failing that the column with
 * the most words. When nothing in the first row looks like a header, every row counts as a
 * message. A column of dates and columns that group the messages are picked up too, but only
 * under a header row, since they rely on it.
 */
export function messagesFromCsv(text: string): LoadedFile {
  const rows = parseCsv(text).filter((row) => row.length > 1 || row[0] !== "");
  const header = (rows[0] ?? []).map((name) => name.trim());
  const exact = header.findIndex((name) => HEADER_NAMES.has(name.toLowerCase()));
  const dated = header.findIndex(isDateHeader);
  const hasHeader =
    exact !== -1 || (header.length > 1 && (dated !== -1 || header.some(mentionsMessages)));
  if (!hasHeader) {
    const column = wordiestColumn(header, rows);
    const messages = rows.map((row) => row[column]?.trim() ?? "").filter(Boolean);
    return { messages, column: null, dates: null, groups: [] };
  }

  const body = rows.slice(1);
  const named = exact === -1 ? wordiestColumn(header, body) : exact;
  const kept = body.filter((row) => row[named]?.trim());
  const cells = (index: number) => kept.map((row) => (row[index] ?? "").trim());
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
  if (messages.length === 0) return `No messages were found in ${fileName}.`;
  const count = `${messages.length} ${messages.length === 1 ? "message" : "messages"}`;
  if (!fileName.toLowerCase().endsWith(".csv")) return `Read ${count} from ${fileName}.`;
  const read = column
    ? `Read ${count} from the ${column} column of ${fileName}`
    : `Read ${count} from the column with the most words in ${fileName}`;
  const split =
    groups.length > 0
      ? ` The results can be split by ${EITHER.format(groups.map((group) => group.column))}.`
      : "";
  if (!dates) return `${read}.${split}`;
  return dates.days.some((day) => day !== null)
    ? `${read}, with their dates from the ${dates.column} column.${split}`
    : `${read}. The ${dates.column} column could not be read as dates, which need the year first, like 2026-10-05.${split}`;
}
