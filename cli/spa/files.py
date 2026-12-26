"""Reading messages from a file and writing the scored results."""

from __future__ import annotations

import codecs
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
_DATE_WORDS = {"date", "time", "timestamp"}
_WRITING_WORDS = {"created", "posted", "published", "submitted"}
# Longer cells are more likely to be a message about a review than a header such as "Review Text".
_LONGEST_HEADER_WORDS = 3
# Ids, dates and ratings hold one word a row, so a column of messages has to beat this on average.
_MIN_WORDS_A_ROW = 2
_LINE_BREAKS = re.compile(r"\s*\n\s*")
# Databases fill in a missing date with one far off, such as 1900-01-01, 1970-01-01 or 9999-12-31.
_FIRST_YEAR = 1971
_LAST_YEAR = 2100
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
    on the country it was written in, and so are dates that only stand in for
    a missing one.
    """
    match = _YEAR_FIRST.match(cell.strip())
    if not match:
        return None
    try:
        day = date(*map(int, match.groups()))
    except ValueError:
        return None
    return day.isoformat() if _FIRST_YEAR <= day.year <= _LAST_YEAR else None


def _encoding(path: Path) -> str:
    """Tell UTF-8 from UTF-16 and from the Windows encoding Excel saves a plain CSV in."""
    contents = path.read_bytes()
    if contents.startswith((codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE)):
        return "utf-16"
    if b"\0" in contents:
        raise ValueError(f"{path} is not plain text, save a spreadsheet as a CSV first")
    try:
        contents.decode("utf-8")
    except UnicodeDecodeError:
        return "cp1252"
    return "utf-8-sig"


def read_file(path: Path, column: str | None = None, by: str | None = None) -> Loaded:
    """Read one message per line, or one per row for a .csv file.

    For a CSV the column whose header has a recognisable name is used, wherever
    it sits, and failing that the column with the most words. A date column
    beside it is read too. When nothing in the first row looks like a header,
    every row counts as a message. These are the same rules as the web app.
    Pass ``column`` to pick a column by its header instead, and ``by`` to read
    the column the messages should be split by.
    """
    if path.suffix.lower() != ".csv":
        for option, value in (("--column", column), ("--by", by)):
            if value:
                raise ValueError(f"{option} only applies to .csv files")
        lines = path.read_text(encoding=_encoding(path)).splitlines()
        return Loaded([line.strip() for line in lines if line.strip()])

    rows = _read_rows(path)
    header = [name.strip() for name in rows[0]] if rows else []
    named = _named_column(header, column) if column else _message_column(header, rows)
    if named is None:
        if by:
            raise ValueError(
                "--by needs a header row, use --column to say which one has the messages"
            )
        wordiest = _wordiest_column(header, rows)
        return Loaded(_clean(_cell(row, wordiest) for row in rows))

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


def _read_rows(path: Path) -> list[list[str]]:
    try:
        with path.open(newline="", encoding=_encoding(path)) as handle:
            return [row for row in csv.reader(handle) if row]
    except csv.Error as error:
        # A quote that is never closed takes in the rest of the file, past the longest cell allowed.
        raise ValueError(
            f"{path} could not be read as a CSV, check for a quote that is never closed ({error})"
        ) from error


def _cell(row: list[str], index: int) -> str:
    return row[index].strip() if index < len(row) else ""


def _clean(cells: Iterable[str]) -> list[str]:
    return [_LINE_BREAKS.sub(" ", cell.strip()) for cell in cells if cell.strip()]


def _message_column(header: list[str], rows: list[list[str]]) -> int | None:
    """The position of the column of messages, or None when the first row is not a header."""
    lowered = [name.lower() for name in header]
    exact = next((index for index, name in enumerate(lowered) if name in HEADER_NAMES), None)
    if exact is not None:
        return exact
    looks_like_header = _date_column(header) is not None or any(map(_mentions_messages, header))
    if len(header) < 2 or not looks_like_header:
        return None
    return _wordiest_column(header, rows[1:])


def _header_words(name: str) -> set[str]:
    """The words of a short header, so that "Review Text" and "reviewText" are alike."""
    spaced = re.sub(r"([a-z])([A-Z])", r"\1 \2", name)
    words = re.findall(r"[a-z]+", spaced.lower())
    return set(words) if len(words) <= _LONGEST_HEADER_WORDS else set()


def _mentions_messages(name: str) -> bool:
    return any(
        word in HEADER_NAMES or word.removesuffix("s") in HEADER_NAMES
        for word in _header_words(name)
    )


def _wordiest_column(header: list[str], rows: list[list[str]]) -> int:
    """The column with the most words, looking first at those whose header mentions messages."""
    counts = [
        0 if _is_date_header(name) else sum(len(_cell(row, index).split()) for row in rows)
        for index, name in enumerate(header)
    ]
    likely = [
        count if _mentions_messages(name) and count > len(rows) * _MIN_WORDS_A_ROW else 0
        for name, count in zip(header, counts, strict=True)
    ]
    choices = likely if any(likely) else counts
    return choices.index(max(choices)) if choices else 0


def _named_column(header: list[str], column: str) -> int:
    if column not in header:
        raise ValueError(f"no column named {column!r}, the file has: {', '.join(header)}")
    return header.index(column)


def _date_column(header: list[str]) -> int | None:
    return next((index for index, name in enumerate(header) if _is_date_header(name)), None)


def _is_date_header(name: str) -> bool:
    """Take "Review Date" and "date_posted", but not a birth date or the date of an order."""
    if re.sub(r"[ -]", "_", name.lower()) in DATE_HEADER_NAMES:
        return True
    words = _header_words(name)
    return bool(words & _DATE_WORDS) and (
        _mentions_messages(name) or bool(words & _WRITING_WORDS)
    )


def neutralise_formula(text: str) -> str:
    """Stop a spreadsheet running a message that starts like a formula."""
    return f"'{text}" if text[:1] in ("=", "+", "-", "@") else text


def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    # The mark this encoding starts with stops Excel reading accents and emoji as gibberish.
    with path.open("w", newline="", encoding="utf-8-sig") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)
