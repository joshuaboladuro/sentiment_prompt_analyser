from __future__ import annotations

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


def test_csv_uses_the_first_column(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", '"Good, really",5\nBad,1\n')
    assert read_file(path).messages == ["Good, really", "Bad"]


def test_csv_skips_a_recognised_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Review,stars\nGood,5\n")
    assert read_file(path).messages == ["Good"]


def test_csv_finds_the_message_column_by_its_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,date,Comment\n1,2026-01-04,Good\n2,2026-01-05,\n3\n")
    assert read_file(path).messages == ["Good"]


def test_csv_reads_the_day_of_each_message_kept(tmp_path: Path) -> None:
    path = _write(
        tmp_path,
        "data.csv",
        "Created At,comment\n2026-01-04 09:30,Good\n2026-01-05,\n04/05/2026,Bad\n,Fine\n",
    )
    loaded = read_file(path)
    assert loaded.messages == ["Good", "Bad", "Fine"]
    assert loaded.days == ["2026-01-04", None, None]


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
        ("", None),
    ],
)
def test_parse_day_only_accepts_a_real_date_with_the_year_first(cell: str, day: str | None) -> None:
    assert parse_day(cell) == day


def test_csv_keeps_a_first_row_that_is_not_a_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Great stuff\nNot for me\n")
    assert read_file(path).messages == ["Great stuff", "Not for me"]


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


@pytest.mark.parametrize("text", ["=SUM(A1)", "+44 7700", "-1", "@name"])
def test_formula_like_text_is_made_safe(text: str) -> None:
    assert neutralise_formula(text) == f"'{text}"


def test_ordinary_text_is_left_alone() -> None:
    assert neutralise_formula("All good") == "All good"


def test_written_csv_quotes_commas(tmp_path: Path) -> None:
    path = tmp_path / "out.csv"
    write_csv(path, ["text", "label"], [["Good, really", "positive"]])
    assert path.read_text(encoding="utf-8").splitlines() == [
        "text,label",
        '"Good, really",positive',
    ]


def test_semicolon_csv_preserves_dates_and_commas_in_reviews(tmp_path: Path) -> None:
    path = _write(
        tmp_path,
        "semi.csv",
        "date;product;review\r\n"
        "2026-10-05;kettle;Stopped working after two days\r\n"
        "2026-10-06;kettle;Boils fast, lovely to use\r\n",
    )
    loaded = read_file(path, by="product")
    assert loaded.messages == ["Stopped working after two days", "Boils fast, lovely to use"]
    assert loaded.days == ["2026-10-05", "2026-10-06"]
    assert loaded.groups == ["kettle", "kettle"]


@pytest.mark.parametrize(
    "contents",
    ['\n"name, ""id""";review\n1;"Good; really"', '"name; id",review\n1,"Good; really"'],
)
def test_csv_ignores_quoted_separators_in_header(tmp_path: Path, contents: str) -> None:
    assert read_file(_write(tmp_path, "reviews.csv", contents)).messages == ["Good; really"]
