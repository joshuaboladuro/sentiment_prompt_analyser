from __future__ import annotations

import codecs
from pathlib import Path

import pytest

from spa.files import neutralise_formula, parse_day, read_file, write_csv


def _write(tmp_path: Path, name: str, contents: str) -> Path:
    path = tmp_path / name
    path.write_text(contents, encoding="utf-8")
    return path


def test_text_file_gives_one_message_per_line(tmp_path: Path) -> None:
    path = _write(tmp_path, "messages.txt", "  first  \n\nsecond\r\n")
    assert read_file(path).messages == ["first", "second"]


def test_csv_with_no_header_uses_the_column_with_the_most_words(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", '1,"Good, really",5\n2,Bad,1\n')
    assert read_file(path).messages == ["Good, really", "Bad"]


def test_empty_csv_has_no_messages(tmp_path: Path) -> None:
    assert read_file(_write(tmp_path, "data.csv", "")).messages == []


def test_csv_skips_a_recognised_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Review,stars\nGood,5\n")
    assert read_file(path).messages == ["Good"]


def test_csv_finds_the_message_column_by_its_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,date,Comment\n1,2026-01-04,Good\n2,2026-01-05,\n3\n")
    assert read_file(path).messages == ["Good"]


@pytest.mark.parametrize(
    "contents",
    [
        "Review ID,Review Title,Review Text\n71,Never again,It broke on the first day\n",
        "reviewerID,summary,reviewText\nA2,Broken,It broke on the first day\n",
        "Timestamp,How was your visit?\n2026-10-05,It broke on the first day\n",
        "Date,Verdict\n2026-10-05 09:12 UTC,It broke on the first day\n",
        "review_id,Product Description\n71,It broke on the first day\n",
    ],
)
def test_csv_finds_the_messages_under_other_headers(tmp_path: Path, contents: str) -> None:
    path = _write(tmp_path, "data.csv", contents)
    assert read_file(path).messages == ["It broke on the first day"]


def test_csv_reads_the_day_of_each_message_kept(tmp_path: Path) -> None:
    path = _write(
        tmp_path,
        "data.csv",
        "Created At,comment\n2026-01-04 09:30,Good\n2026-01-05,\n04/05/2026,Bad\n,Fine\n",
    )
    loaded = read_file(path)
    assert loaded.messages == ["Good", "Bad", "Fine"]
    assert loaded.days == ["2026-01-04", None, None]


@pytest.mark.parametrize("header", ["Review Date", "date_posted", "reviewTime"])
def test_csv_reads_the_days_under_other_headers(tmp_path: Path, header: str) -> None:
    contents = f"Birth Date,{header},review\n1990-01-01,2026-10-05,Awful\n"
    assert read_file(_write(tmp_path, "data.csv", contents)).days == ["2026-10-05"]


def test_csv_without_a_date_column_has_no_days(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "review,stars\nGood,5\n")
    assert read_file(path).days is None


@pytest.mark.parametrize(
    ("cell", "day"),
    [
        ("2026-10-05", "2026-10-05"),
        (" 2026/1/5 14:30 ", "2026-01-05"),
        ("2026-02-30", None),
        ("05/10/2026", None),
        ("2026-10-051", None),
        ("1970-01-01 00:00:00", None),
        ("9999-12-31", None),
        ("", None),
    ],
)
def test_parse_day_only_accepts_a_real_date_with_the_year_first(cell: str, day: str | None) -> None:
    assert parse_day(cell) == day


def test_csv_keeps_a_first_row_that_is_not_a_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Great stuff\nNot for me\n")
    assert read_file(path).messages == ["Great stuff", "Not for me"]


def test_csv_with_a_quote_left_open_is_an_error(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", 'review\n"Never closed\n' + "Good\n" * 30_000)
    with pytest.raises(ValueError, match="a quote that is never closed"):
        read_file(path)


def test_csv_reads_a_named_column(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,body\n1,Good\n2,\n3,Bad\n")
    assert read_file(path, column="body").messages == ["Good", "Bad"]


def test_csv_unknown_column_names_the_ones_that_exist(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,body\n1,Good\n")
    with pytest.raises(ValueError, match="id, body"):
        read_file(path, column="text")


def test_csv_reads_the_group_beside_each_message_kept(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "product,review\nMug,Good\nLamp,\n,Bad\n Lamp ,Fine\n")
    assert read_file(path, by="product").groups == ["Mug", "", "Lamp"]


def test_by_needs_a_header_row(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Good,Mug\nBad,Lamp\n")
    with pytest.raises(ValueError, match="--by needs a header row"):
        read_file(path, by="product")


def test_by_is_rejected_for_a_text_file(tmp_path: Path) -> None:
    path = _write(tmp_path, "messages.txt", "hello\n")
    with pytest.raises(ValueError, match="--by only applies to .csv"):
        read_file(path, by="product")


def test_column_is_rejected_for_a_text_file(tmp_path: Path) -> None:
    path = _write(tmp_path, "messages.txt", "hello\n")
    with pytest.raises(ValueError, match="only applies to .csv"):
        read_file(path, column="text")


def test_line_breaks_inside_a_cell_become_spaces(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", '"Good\n  but slow"\n')
    assert read_file(path).messages == ["Good but slow"]


def test_byte_order_mark_from_a_spreadsheet_export_is_ignored(tmp_path: Path) -> None:
    path = tmp_path / "data.csv"
    path.write_bytes("\ufeffreview\nGood\n".encode())
    assert read_file(path).messages == ["Good"]


@pytest.mark.parametrize("encoding", ["utf-8", "cp1252", "utf-16"])
@pytest.mark.parametrize("name", ["reviews.csv", "reviews.txt"])
def test_files_saved_by_excel_and_notepad_are_read(
    tmp_path: Path, encoding: str, name: str
) -> None:
    path = tmp_path / name
    path.write_bytes("It’s broken\nCafé was lovely\n".encode(encoding))
    assert read_file(path).messages == ["It’s broken", "Café was lovely"]


def test_a_file_that_is_not_text_is_refused(tmp_path: Path) -> None:
    path = tmp_path / "reviews.csv"
    path.write_bytes(b"PK\x03\x04\x14\x00")
    with pytest.raises(ValueError, match="not plain text"):
        read_file(path)


@pytest.mark.parametrize("text", ["=SUM(A1)", "+44 7700", "-1", "@name"])
def test_formula_like_text_is_made_safe(text: str) -> None:
    assert neutralise_formula(text) == f"'{text}"


def test_ordinary_text_is_left_alone() -> None:
    assert neutralise_formula("All good") == "All good"


def test_written_csv_opens_in_excel_with_its_accents(tmp_path: Path) -> None:
    path = tmp_path / "out.csv"
    write_csv(path, ["text"], [["Très bien 😀"]])
    assert path.read_bytes().startswith(codecs.BOM_UTF8)
    assert read_file(path).messages == ["Très bien 😀"]


def test_written_csv_quotes_commas(tmp_path: Path) -> None:
    path = tmp_path / "out.csv"
    write_csv(path, ["text", "label"], [["Good, really", "positive"]])
    assert path.read_text(encoding="utf-8-sig").splitlines() == [
        "text,label",
        '"Good, really",positive',
    ]
