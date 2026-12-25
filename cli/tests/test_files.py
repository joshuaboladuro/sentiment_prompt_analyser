from __future__ import annotations

from pathlib import Path

import pytest

from spa.files import neutralise_formula, read_messages, write_csv


def _write(tmp_path: Path, name: str, contents: str) -> Path:
    path = tmp_path / name
    path.write_text(contents, encoding="utf-8")
    return path


def test_text_file_gives_one_message_per_line(tmp_path: Path) -> None:
    path = _write(tmp_path, "messages.txt", "  first  \n\nsecond\r\n")
    assert read_messages(path) == ["first", "second"]


def test_csv_uses_the_first_column(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", '"Good, really",5\nBad,1\n')
    assert read_messages(path) == ["Good, really", "Bad"]


def test_csv_skips_a_recognised_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Review,stars\nGood,5\n")
    assert read_messages(path) == ["Good"]


def test_csv_finds_the_message_column_by_its_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,date,Comment\n1,2026-01-04,Good\n2,2026-01-05,\n3\n")
    assert read_messages(path) == ["Good"]


def test_csv_keeps_a_first_row_that_is_not_a_header(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "Great stuff\nNot for me\n")
    assert read_messages(path) == ["Great stuff", "Not for me"]


def test_csv_reads_a_named_column(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,body\n1,Good\n2,\n3,Bad\n")
    assert read_messages(path, column="body") == ["Good", "Bad"]


def test_csv_unknown_column_names_the_ones_that_exist(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", "id,body\n1,Good\n")
    with pytest.raises(ValueError, match="id, body"):
        read_messages(path, column="text")


def test_column_is_rejected_for_a_text_file(tmp_path: Path) -> None:
    path = _write(tmp_path, "messages.txt", "hello\n")
    with pytest.raises(ValueError, match="only applies to .csv"):
        read_messages(path, column="text")


def test_line_breaks_inside_a_cell_become_spaces(tmp_path: Path) -> None:
    path = _write(tmp_path, "data.csv", '"Good\n  but slow"\n')
    assert read_messages(path) == ["Good but slow"]


def test_byte_order_mark_from_a_spreadsheet_export_is_ignored(tmp_path: Path) -> None:
    path = tmp_path / "data.csv"
    path.write_bytes("\ufeffreview\nGood\n".encode())
    assert read_messages(path) == ["Good"]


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
