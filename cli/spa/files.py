"""Reading messages from a file and writing the scored results."""

from __future__ import annotations

import csv
import re
from pathlib import Path

HEADER_NAMES = {"text", "message", "review", "comment", "feedback"}
_LINE_BREAKS = re.compile(r"\s*\n\s*")


def read_messages(path: Path, column: str | None = None) -> list[str]:
    """Read one message per line, or one per row for a .csv file.

    For a CSV the first column is used and a header row with a recognisable
    name is skipped, the same rules as the web app. Pass ``column`` to pick a
    column by its header instead.
    """
    if path.suffix.lower() != ".csv":
        if column:
            raise ValueError("--column only applies to .csv files")
        lines = path.read_text(encoding="utf-8-sig").splitlines()
        return [line.strip() for line in lines if line.strip()]

    with path.open(newline="", encoding="utf-8-sig") as handle:
        rows = [row for row in csv.reader(handle) if row]
    cells = _named_column(rows, column) if column else _first_column(rows)
    return [_LINE_BREAKS.sub(" ", cell.strip()) for cell in cells if cell.strip()]


def _first_column(rows: list[list[str]]) -> list[str]:
    cells = [row[0] for row in rows]
    if cells and cells[0].strip().lower() in HEADER_NAMES:
        return cells[1:]
    return cells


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
