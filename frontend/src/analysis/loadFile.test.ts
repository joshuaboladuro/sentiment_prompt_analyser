import { expect, test } from "vitest";
import { describeLoad, messagesFromCsv, messagesFromFile, messagesFromLines } from "./loadFile";

test("takes one message per line and drops blank lines", () => {
  expect(messagesFromLines("first\r\n\n  second  \n")).toEqual(["first", "second"]);
});

test("takes the first CSV column and skips a recognisable header", () => {
  const csv = 'Review,stars\n"Loved it, truly",5\nNever again,1\n';

  expect(messagesFromCsv(csv)).toEqual({
    messages: ["Loved it, truly", "Never again"],
    column: "Review",
    dates: null,
    groups: [],
  });
});

test("finds the message column by its header wherever it sits", () => {
  const csv = 'id,date,Comment,stars\n1,2026-01-04,"Loved it, truly",5\n2,2026-01-05,,3\n3\n';

  expect(messagesFromCsv(csv)).toEqual({
    messages: ["Loved it, truly"],
    column: "Comment",
    dates: { column: "date", days: ["2026-01-04"] },
    groups: [],
  });
});

test("keeps the first CSV row when no header is recognised", () => {
  expect(messagesFromCsv("Loved it,5\nNever again,1\n")).toEqual({
    messages: ["Loved it", "Never again"],
    column: null,
    dates: null,
    groups: [],
  });
});

test("reads a CSV file and keeps each cell on one line", async () => {
  const file = new File(['review\n"Loved it,\ntruly"\nNever again\n'], "Reviews.CSV");

  expect(await messagesFromFile(file)).toEqual({
    messages: ["Loved it, truly", "Never again"],
    column: "review",
    dates: null,
    groups: [],
  });
});

test("reads a CSV saved by Excel in the Windows encoding", async () => {
  const bytes = Uint8Array.from("review\nIt\x92s broken\n", (char) => char.charCodeAt(0));

  expect((await messagesFromFile(new File([bytes], "reviews.csv"))).messages).toEqual([
    "It’s broken",
  ]);
});

test("reads any other file one message per line", async () => {
  const file = new File(["review\n\nsecond\n"], "notes.txt");

  expect(await messagesFromFile(file)).toEqual({
    messages: ["review", "second"],
    column: null,
    dates: null,
    groups: [],
  });
});

test("keeps each date beside its message and drops the rows with no message", () => {
  const csv = "Created At,text\n2026-10-05 09:12,Loved it\n2026-10-06,\n05/10/2026,Awful\n";

  expect(messagesFromCsv(csv).dates).toEqual({
    column: "Created At",
    days: ["2026-10-05", null],
  });
});

test("says where the dates came from, or that they could not be read", () => {
  const loaded = { messages: ["a", "b"], column: "review", groups: [] };

  expect(
    describeLoad("r.csv", { ...loaded, dates: { column: "date", days: ["2026-10-05", null] } }),
  ).toBe("Read 2 messages from the review column of r.csv, with their dates from the date column.");
  expect(describeLoad("r.csv", { ...loaded, dates: { column: "date", days: [null, null] } })).toBe(
    "Read 2 messages from the review column of r.csv. The date column could not be read as dates, which need the year first, like 2026-10-05.",
  );
});

test("says which column of which file the messages came from", () => {
  const two = ["a", "b"];

  expect(
    describeLoad("reviews.csv", { messages: two, column: "review", dates: null, groups: [] }),
  ).toBe("Read 2 messages from the review column of reviews.csv.");
  expect(
    describeLoad("export.csv", { messages: ["a"], column: null, dates: null, groups: [] }),
  ).toBe("Read 1 message from the first column of export.csv.");
  expect(describeLoad("notes.txt", { messages: two, column: null, dates: null, groups: [] })).toBe(
    "Read 2 messages from notes.txt.",
  );
});

test("picks up the columns that sort the messages into groups", () => {
  const csv =
    "id,product,review,date,region\n1,Mug,Loved it,2026-10-05,North\n2, Lamp ,Awful,2026-10-05,\n3,Mug,,2026-10-05,North\n4,Mug,Fine,2026-10-05,South\n5,Lamp,Great,2026-10-05,North\n";

  expect(messagesFromCsv(csv).groups).toEqual([
    { column: "product", values: ["Mug", "Lamp", "Mug", "Lamp"] },
  ]);
});

test("offers a repeated header once", () => {
  const csv = "review,tag,tag\na,x,x\nb,y,y\nc,x,x\nd,y,y\n";

  expect(messagesFromCsv(csv).groups.map(({ column }) => column)).toEqual(["tag"]);
});

test("says which columns the results can be split by", () => {
  const groups = ["product", "region", "stars"].map((column) => ({ column, values: [] }));

  expect(describeLoad("r.csv", { messages: ["a"], column: "review", dates: null, groups })).toBe(
    "Read 1 message from the review column of r.csv. The results can be split by product, region or stars.",
  );
});
