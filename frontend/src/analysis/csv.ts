// Prefer commas for ambiguous files. Only inspect the first nonempty record.
function headerDelimiter(text: string): string {
  let quoted = false;
  let semicolon = false;
  let started = false;
  for (const char of text) {
    if (!quoted && (char === "\n" || char === "\r")) {
      if (started) break;
      continue;
    }
    started = true;
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === ",") return ",";
    else if (!quoted && char === ";") semicolon = true;
  }
  return semicolon ? ";" : ",";
}

/** Parses CSV text, including quoted fields that contain commas, quotes or line breaks. */
export function parseCsv(text: string): string[][] {
  const delimiter = headerDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    rows.push(row);
    row = [];
  };

  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      endField();
    } else if (char === "\n") {
      endRow();
    } else if (char !== "\r") {
      field += char;
    }
  }
  if (field !== "" || row.length > 0) endRow();

  return rows;
}

function escapeField(field: string): string {
  return /[",\r\n]/.test(field) ? `"${field.replace(/"/g, '""')}"` : field;
}

export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(escapeField).join(",")).join("\r\n") + "\r\n";
}
