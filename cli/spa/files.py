"""Reading messages from a file and writing the scored results."""

from __future__ import annotations

import csv
import re
from pathlib import Path

HEADER_NAMES = {"text", "message", "review", "comment", "feedback", "content", "body", "tweet"}
_LINE_BREAKS = re.compile(r"\s*\n\s*")


def read_messages(path: Path, column: str | None = None) -> list[str]:
    """Read one message per line, or one per row for a .csv file.

    For a CSV the column whose header has a recognisable name is used, wherever
    it sits. With no such header the first column is read and every row counts
    as a message. These are the same rules as the web app. Pass ``column`` to
    pick a column by its header instead.
    """
    if path.suffix.lower() != ".csv":
        if column:
            raise ValueError("--column only applies to .csv files")
        lines = path.read_text(encoding="utf-8-sig").splitlines()
        return [line.strip() for line in lines if line.strip()]

    with path.open(newline="", encoding="utf-8-sig") as handle:
        rows = [row for row in csv.reader(handle) if row]
    cells = _named_column(rows, column) if column else _message_column(rows)
    return [_LINE_BREAKS.sub(" ", cell.strip()) for cell in cells if cell.strip()]


def _message_column(rows: list[list[str]]) -> list[str]:
    header = [name.strip().lower() for name in rows[0]] if rows else []
    named = next((index for index, name in enumerate(header) if name in HEADER_NAMES), None)
    if named is None:
        return [row[0] for row in rows]
    return [row[named] for row in rows[1:] if named < len(row)]


def _named_column(rows: list[list[str]], column: str) -> list[str]:
    header = [name.strip() for name in rows[0]] if rows else []
    if column not in header:
        raise ValueError(f"no column named {column!r}, the file has: {', '.join(header)}")
    index = header.index(column)
    return [row[index] for row in rows[1:] if index < len(row)]


def neutralise_formula(text: str) -> str:
    """Stop a spreadsheet running a message that starts like a formula."""
    return f"'{text}" if text[:1] in ("=", "+", "-", "@") else text


def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)
