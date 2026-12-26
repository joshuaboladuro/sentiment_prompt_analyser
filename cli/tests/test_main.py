from __future__ import annotations

import csv
import json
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


def test_format_json_writes_objects_beside_the_file(tmp_path: Path) -> None:
    reviews = tmp_path / "reviews.csv"
    reviews.write_text(
        'date,product,review\n2026-10-05,=Mug,"=Thank you, I love it!"\n'
        "2026-10-06,Lamp,It broke and I am furious.\n",
        encoding="utf-8",
    )
    assert main([str(reviews), "--format", "json", "--by", "product"]) == 0

    records = json.loads(reviews.with_suffix(".scored.json").read_text(encoding="utf-8"))
    assert [record["label"] for record in records] == ["positive", "negative"]
    assert records[0]["text"] == "=Thank you, I love it!"
    assert [record["product"] for record in records] == ["=Mug", "Lamp"]
    assert [record["date"] for record in records] == ["2026-10-05", "2026-10-06"]
    assert list(records[0]) == [
        "text",
        "label",
        "positive_percent",
        "neutral_percent",
        "negative_percent",
        "emotion",
        "emotion_percent",
        "date",
        "product",
    ]
    assert not reviews.with_suffix(".scored.csv").exists()


def test_format_json_includes_the_theme(tmp_path: Path) -> None:
    messages = tmp_path / "messages.txt"
    messages.write_text(
        "My parcel arrived three days late\n"
        "The parcel still has not arrived\n"
        "Late again, where is my parcel?\n"
        "The kettle boils quickly\n",
        encoding="utf-8",
    )
    assert main([str(messages), "--format", "json", "--themes"]) == 0

    records = json.loads(messages.with_suffix(".scored.json").read_text(encoding="utf-8"))
    themes = [record["theme"] for record in records]
    assert themes[0] != ""
    assert themes == [themes[0]] * 3 + [""]


def test_format_json_needs_a_file(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--text", "Where is my parcel?", "--format", "json"]) == 1
    assert "--format needs a file" in capsys.readouterr().err


def test_output_path_and_no_emotions(reviews: Path, tmp_path: Path) -> None:
    output = tmp_path / "out.csv"
    assert main([str(reviews), "-o", str(output), "--no-emotions"]) == 0
    assert [row["emotion"] for row in _rows(output)] == ["", ""]


def test_themes_option_adds_a_theme_column_and_a_summary(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    messages = tmp_path / "messages.txt"
    messages.write_text(
        "My parcel arrived three days late\n"
        "The parcel still has not arrived\n"
        "Late again, where is my parcel?\n"
        "The kettle boils quickly\n",
        encoding="utf-8",
    )
    assert main([str(messages), "--themes"]) == 0

    themes = [row["theme"] for row in _rows(messages.with_suffix(".scored.csv"))]
    assert themes[0] != ""
    assert themes == [themes[0]] * 3 + [""]
    out = capsys.readouterr().out
    assert "Themes: 1, covering 3 of 4 messages" in out
    assert f"  {themes[0]}     3   75.0%" in out


def test_keeps_the_date_of_each_message_before_the_theme(tmp_path: Path) -> None:
    dated = tmp_path / "dated.csv"
    dated.write_text(
        "date,review\n2026-10-05,Thank you, I love it!\nlast week,It broke.\n", encoding="utf-8"
    )
    assert main([str(dated), "--themes"]) == 0

    rows = _rows(dated.with_suffix(".scored.csv"))
    assert list(rows[0])[-2:] == ["date", "theme"]
    assert [row["date"] for row in rows] == ["2026-10-05", ""]


def test_a_file_with_no_readable_dates_has_no_date_column(tmp_path: Path) -> None:
    dated = tmp_path / "dated.csv"
    dated.write_text("date,review\nlast week,It broke.\n", encoding="utf-8")
    assert main([str(dated)]) == 0
    assert "date" not in _rows(dated.with_suffix(".scored.csv"))[0]


def test_without_the_themes_option_the_file_has_no_theme_column(reviews: Path) -> None:
    assert main([str(reviews)]) == 0
    assert "theme" not in _rows(reviews.with_suffix(".scored.csv"))[0]


def test_by_option_splits_the_summary_and_the_report(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    reviews = tmp_path / "reviews.csv"
    reviews.write_text(
        'product,review\nMug,"Thank you, I love it!"\nLamp,It broke and I am furious.\n',
        encoding="utf-8",
    )
    report = tmp_path / "report.md"
    assert main([str(reviews), "--by", "product", "--report", str(report)]) == 0

    out = capsys.readouterr().out
    assert "By product\n" in out
    assert "  Lamp        1      0.0%      0.0%    100.0%" in out
    assert "| Lamp | 1 | 0.0% | 0.0% | 100.0% |" in report.read_text(encoding="utf-8")
    rows = _rows(reviews.with_suffix(".scored.csv"))
    assert [row["product"] for row in rows] == ["Mug", "Lamp"]


def test_by_option_names_the_columns_when_there_is_no_match(
    reviews: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert main([str(reviews), "--by", "product"]) == 1
    assert "no column named 'product'" in capsys.readouterr().err


def test_themes_option_needs_a_file(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--text", "Where is my parcel?", "--themes"]) == 1
    assert "--themes needs a file" in capsys.readouterr().err


def test_report_option_writes_the_summary_as_markdown(
    reviews: Path, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    report = tmp_path / "report.md"
    assert main([str(reviews), "--report", str(report)]) == 0

    written = report.read_text(encoding="utf-8")
    assert written.startswith("# Sentiment report\n\n2 messages scored.")
    assert "- Positive: 50.0% (1 of 2)" in written
    assert '1. "It broke and I am furious." (negative ' in written
    assert "## Themes" not in written
    assert f"Wrote {report}" in capsys.readouterr().out


def test_report_option_needs_a_file(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["--text", "Where is my parcel?", "--report", "report.md"]) == 1
    assert "--report needs a file" in capsys.readouterr().err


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


def test_warns_that_another_language_is_not_scored_well(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["--text", "C'est vraiment nul, je ne reviendrai jamais."]) == 0
    assert "This may not be in English" in capsys.readouterr().out
