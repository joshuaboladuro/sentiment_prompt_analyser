from __future__ import annotations

import csv
from pathlib import Path

import pytest

from spa.__main__ import main


@pytest.fixture()
def reviews(tmp_path: Path) -> Path:
    path = tmp_path / "reviews.csv"
    path.write_text("review\nThank you, I love it!\nIt broke and I am furious.\n", encoding="utf-8")
    return path


def _rows(path: Path) -> list[dict[str, str]]:
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def test_scores_a_file_and_writes_results_beside_it(
    reviews: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert main([str(reviews)]) == 0

    rows = _rows(reviews.with_suffix(".scored.csv"))
    assert [row["label"] for row in rows] == ["positive", "negative"]
    for row in rows:
        total = sum(float(row[f"{label}_percent"]) for label in ("positive", "neutral", "negative"))
        assert total == pytest.approx(100.0, abs=1e-9)
    assert "2 messages scored" in capsys.readouterr().out


def test_output_path_and_no_emotions(reviews: Path, tmp_path: Path) -> None:
    output = tmp_path / "out.csv"
    assert main([str(reviews), "-o", str(output), "--no-emotions"]) == 0
    assert [row["emotion"] for row in _rows(output)] == ["", ""]


def test_scores_one_message_from_the_command_line(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--text", "Thank you so much for your help!"]) == 0
    lines = capsys.readouterr().out.splitlines()
    assert [line.split()[0] for line in lines] == ["positive", "neutral", "negative", "emotion"]
    assert lines[3].split()[1] == "gratitude"


def test_missing_file_is_reported_without_a_traceback(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert main([str(tmp_path / "nope.csv")]) == 1
    assert capsys.readouterr().err.startswith("spa: ")


def test_empty_file_is_an_error(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    empty = tmp_path / "empty.txt"
    empty.write_text("\n\n", encoding="utf-8")
    assert main([str(empty)]) == 1
    assert "no messages to score" in capsys.readouterr().err


def test_missing_models_folder_is_an_error(
    reviews: Path, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert main([str(reviews), "--models", str(tmp_path)]) == 1
    assert "no models found" in capsys.readouterr().err
