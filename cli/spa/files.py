"""Reading messages from a file and writing the scored results."""

from __future__ import annotations

import csv
import re
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date
from pathlib import Path

HEADER_NAMES = {"text", "message", "review", "comment", "feedback", "content", "body", "tweet"}
DATE_HEADER_NAMES = {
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
}
_LINE_BREAKS = re.compile(r"\s*\n\s*")
_YEAR_FIRST = re.compile(r"(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?!\d)")


@dataclass(frozen=True)
class Loaded:
    messages: list[str]
    # The day of each message as YYYY-MM-DD, when the CSV has a date column.
    days: list[str | None] | None = None
    # The value beside each message in the column asked for with ``by``, empty where blank.
    groups: list[str] | None = None


def parse_day(cell: str) -> str | None:
    """Read the day from a date that puts the year first, such as 2026-10-05.

    Other orders are refused, because 04/05/2026 is a different day depending
    on the country it was written in.
    """
    match = _YEAR_FIRST.match(cell.strip())
    if not match:
        return None
    try:
        return date(*map(int, match.groups())).isoformat()
    except ValueError:
        return None


def _delimiter(lines: Iterable[str]) -> str:
    """Prefer commas for ambiguous files. Only inspect the first nonempty record."""
    quoted = False
    semicolon = False
    for line in lines:
        if not quoted and not line.rstrip("\r\n"):
            continue
        for char in line:
            if char == '"':
                quoted = not quoted
            elif not quoted and char == ",":
                return ","
            elif not quoted and char == ";":
                semicolon = True
        if not quoted:
            break
    return ";" if semicolon else ","


def read_file(path: Path, column: str | None = None, by: str | None = None) -> Loaded:
    """Read one message per line, or one per row for a .csv file.

    For a CSV the column whose header has a recognisable name is used, wherever
    it sits, and a date column beside it is read too. With no such header the
    first column is read and every row counts as a message. These are the same
    rules as the web app. Pass ``column`` to pick a column by its header instead,
    and ``by`` to read the column the messages should be split by.
    """
    if path.suffix.lower() != ".csv":
        for option, value in (("--column", column), ("--by", by)):
            if value:
                raise ValueError(f"{option} only applies to .csv files")
        lines = path.read_text(encoding="utf-8-sig").splitlines()
        return Loaded([line.strip() for line in lines if line.strip()])

    with path.open(newline="", encoding="utf-8-sig") as handle:
        delimiter = _delimiter(handle)
        handle.seek(0)
        rows = [row for row in csv.reader(handle, delimiter=delimiter) if row]
    header = [name.strip() for name in rows[0]] if rows else []
    named = _named_column(header, column) if column else _message_column(header)
    if named is None:
        if by:
            raise ValueError(
                "--by needs a header row, use --column to say which one has the messages"
            )
        return Loaded(_clean(row[0] for row in rows))

    kept = [row for row in rows[1:] if named < len(row) and row[named].strip()]
    dated = _date_column(header)
    days = None
    if dated is not None:
        days = [parse_day(_cell(row, dated)) for row in kept]
    groups = None
    if by:
        grouped = _named_column(header, by)
        groups = [_cell(row, grouped) for row in kept]
    return Loaded(_clean(row[named] for row in kept), days, groups)


def _cell(row: list[str], index: int) -> str:
    return row[index].strip() if index < len(row) else ""


def _clean(cells: Iterable[str]) -> list[str]:
    return [_LINE_BREAKS.sub(" ", cell.strip()) for cell in cells if cell.strip()]


def _message_column(header: list[str]) -> int | None:
    lowered = [name.lower() for name in header]
    return next((index for index, name in enumerate(lowered) if name in HEADER_NAMES), None)


def _named_column(header: list[str], column: str) -> int:
    if column not in header:
        raise ValueError(f"no column named {column!r}, the file has: {', '.join(header)}")
    return header.index(column)


def _date_column(header: list[str]) -> int | None:
    names = [re.sub(r"[ -]", "_", name.lower()) for name in header]
    return next((index for index, name in enumerate(names) if name in DATE_HEADER_NAMES), None)


def neutralise_formula(text: str) -> str:
    """Stop a spreadsheet running a message that starts like a formula."""
    return f"'{text}" if text[:1] in ("=", "+", "-", "@") else text


def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)
