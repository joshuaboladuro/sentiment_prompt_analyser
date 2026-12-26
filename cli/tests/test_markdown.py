from __future__ import annotations

from spa.breakdown import break_down
from spa.markdown import markdown_report
from spa.models import Emotion
from spa.report import Scored


def scored(text: str, positive: float, negative: float, emotion: str | None = None) -> Scored:
    scores = {"positive": positive, "neutral": 1 - positive - negative, "negative": negative}
    return Scored(text, scores, Emotion(emotion, 0.7) if emotion else None)


RESULTS = [
    scored("Parcel is late", 0.05, 0.8, "annoyance"),
    scored("Love the phone", 0.9, 0.03, "love"),
    scored("Late parcel again", 0.02, 0.95, "annoyance"),
    scored("My parcel never came", 0.1, 0.6),
]


def test_opens_with_the_split_by_top_label() -> None:
    report = markdown_report(RESULTS, None)

    assert report.split("\n")[:9] == [
        "# Sentiment report",
        "",
        "4 messages scored. Each one counts under its highest of positive, neutral and negative.",
        "",
        "## Split by top label",
        "",
        "- Positive: 25.0% (1 of 4)",
        "- Neutral: 0.0% (0 of 4)",
        "- Negative: 75.0% (3 of 4)",
    ]


def test_lists_the_emotions_and_quotes_the_strongest_messages() -> None:
    report = markdown_report(RESULTS, None)

    assert "## Most common emotions\n\n- Annoyance: 2 messages\n- Love: 1 message" in report
    assert (
        "## Most negative messages\n\n"
        '1. "Late parcel again" (negative 95.0%)\n'
        '2. "Parcel is late" (negative 80.0%)\n'
        '3. "My parcel never came" (negative 60.0%)'
    ) in report
    assert '## Most positive messages\n\n1. "Love the phone" (positive 90.0%)' in report


def test_leaves_out_the_sections_it_has_nothing_to_say_in() -> None:
    report = markdown_report([scored("It arrived", 0.2, 0.1)], None)

    headings = [line for line in report.split("\n") if line.startswith("## ")]
    assert headings == ["## Split by top label"]
    assert "1 message scored." in report


def test_describes_each_theme_with_its_size_split_and_typical_message() -> None:
    report = markdown_report(RESULTS, [[0, 2, 3]])

    assert (
        "## Themes\n\n"
        "1. **Parcel, late**: 3 messages, positive 0.0%, neutral 0.0%, negative 100.0%. "
        'Typical: "Parcel is late"\n\n'
        "3 of 4 messages fell into a theme."
    ) in report


def test_says_so_when_no_theme_was_found() -> None:
    assert "## Themes\n\n0 of 4 messages fell into a theme." in markdown_report(RESULTS, [])


def test_tabulates_the_split_of_each_group() -> None:
    values = ["Post | parcels", "Phones", "", "Phones"]
    report = markdown_report(RESULTS, None, break_down(RESULTS, "team", values))

    assert (
        "## By team\n\n"
        "| Team | Messages | Positive | Neutral | Negative |\n"
        "| --- | ---: | ---: | ---: | ---: |\n"
        "| Post \\| parcels | 1 | 0.0% | 0.0% | 100.0% |\n"
        "| Phones | 2 | 50.0% | 0.0% | 50.0% |\n\n"
        "The largest negative share was in Post | parcels: 1 of 1 (100.0%).\n"
        "1 message left out because the team was blank."
    ) in report


def test_keeps_a_message_with_a_line_break_or_a_pipe_on_one_line() -> None:
    report = markdown_report([scored("Late | again\nand again", 0.02, 0.95)], None)

    assert '1. "Late \\| again and again" (negative 95.0%)' in report


def test_says_how_many_messages_may_not_be_in_english() -> None:
    foreign = Scored("Llegó tarde", {"positive": 0.04, "neutral": 0.92, "negative": 0.04}, None, True)

    report = markdown_report([*RESULTS, foreign], None)

    assert (
        "\n\n1 of 5 may not be in English, where the scores are close to a guess.\n\n## Split" in report
    )
