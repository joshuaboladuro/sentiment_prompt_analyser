from __future__ import annotations

from spa.models import Emotion
from spa.report import CSV_HEADER, Scored, kept_column_name, summarise, summarise_themes, to_row

GOOD = Scored(
    "Loved it", {"positive": 0.9, "neutral": 0.07, "negative": 0.03}, Emotion("love", 0.8123)
)
BAD = Scored("Broke in a day", {"positive": 0.02, "neutral": 0.08, "negative": 0.9})
FLAT = Scored("It is a kettle", {"positive": 0.1, "neutral": 0.8, "negative": 0.1})


def test_label_is_the_highest_score() -> None:
    assert [GOOD.label, BAD.label, FLAT.label] == ["positive", "negative", "neutral"]


def test_row_matches_the_header() -> None:
    assert CSV_HEADER == [
        "text",
        "label",
        "positive_percent",
        "neutral_percent",
        "negative_percent",
        "emotion",
        "emotion_percent",
    ]
    assert to_row(GOOD) == ["Loved it", "positive", "90.0", "7.0", "3.0", "love", "81.2"]


def test_row_leaves_emotion_blank_when_none_was_clear() -> None:
    assert to_row(BAD)[-2:] == ["", ""]


def test_kept_column_is_renamed_when_the_results_already_use_its_name() -> None:
    names = ["product", "label", "theme", "=product"]
    assert [kept_column_name(name) for name in names] == [
        "product",
        "original_label",
        "original_theme",
        "'=product",
    ]


def test_percentages_total_one_hundred() -> None:
    thirds = Scored("Hm", {"positive": 1 / 3, "neutral": 1 / 3, "negative": 1 / 3})
    assert list(thirds.percents.values()) == ["33.4", "33.3", "33.3"]


def test_summary_counts_each_label() -> None:
    summary = summarise([GOOD, GOOD, BAD, FLAT])
    assert "4 messages scored" in summary
    assert "positive      2   50.0%" in summary
    assert "neutral       1   25.0%" in summary
    assert "negative      1   25.0%" in summary


def test_summary_lists_emotions_and_strongest_messages() -> None:
    summary = summarise([GOOD, BAD, FLAT])
    assert "Clearest emotions: love 1" in summary
    assert "Most negative:\n   90.0%  Broke in a day" in summary
    assert "Most positive:\n   90.0%  Loved it" in summary


def test_summary_shortens_long_messages() -> None:
    long = Scored("word " * 40, {"positive": 0.9, "neutral": 0.05, "negative": 0.05})
    line = summarise([long]).splitlines()[-1]
    assert line.endswith("...")
    assert len(line) < 100


def test_summary_of_one_message_is_singular() -> None:
    assert summarise([FLAT]).startswith("1 message scored")


PARCELS = ["Parcel late", "Lovely colour", "Late parcel again", "My parcel was late"]


def test_theme_summary_gives_each_theme_its_size_and_share() -> None:
    assert summarise_themes(PARCELS, [[0, 2, 3]]).splitlines() == [
        "Themes: 1, covering 3 of 4 messages",
        "",
        "  late, parcel     3   75.0%",
    ]


def test_theme_summary_says_so_when_nothing_groups() -> None:
    assert summarise_themes(PARCELS, []).startswith("No themes found.")
