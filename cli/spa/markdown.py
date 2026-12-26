"""The scored messages written up as Markdown, in the layout the web app's report uses."""

from __future__ import annotations

import re
from collections import Counter

from .breakdown import Breakdown, worst_group_line
from .models import LABELS
from .percent import format_tenths, share_tenths
from .report import Scored, language_note
from .themes import theme_names

EMOTIONS_LISTED = 5
MESSAGES_QUOTED = 5
_WHITESPACE = re.compile(r"\s+")


def _capitalise(word: str) -> str:
    return word[:1].upper() + word[1:]


def _count_of(count: int) -> str:
    return f"{count} {'message' if count == 1 else 'messages'}"


def _on_one_line(text: str) -> str:
    """Line breaks and pipes would break a list item or a table cell."""
    return _WHITESPACE.sub(" ", text).replace("|", "\\|")


def _quote(text: str) -> str:
    return f'"{_on_one_line(text)}"'


def _split(results: list[Scored]) -> dict[str, tuple[int, str]]:
    """How many messages have each top label, and that as a share totalling 100.0%."""
    counts = Counter(result.label for result in results)
    tenths = share_tenths([counts[label] for label in LABELS])
    return {
        label: (counts[label], f"{format_tenths(value)}%")
        for label, value in zip(LABELS, tenths, strict=True)
    }


def _split_section(results: list[Scored]) -> list[str]:
    return [
        "## Split by top label",
        "",
        *(
            f"- {_capitalise(label)}: {share} ({count} of {len(results)})"
            for label, (count, share) in _split(results).items()
        ),
    ]


def _emotion_section(results: list[Scored]) -> list[str]:
    emotions = Counter(result.emotion.label for result in results if result.emotion)
    if not emotions:
        return []
    return [
        "## Most common emotions",
        "",
        *(
            f"- {_capitalise(label)}: {_count_of(count)}"
            for label, count in emotions.most_common(EMOTIONS_LISTED)
        ),
    ]


def _strongest_section(results: list[Scored], label: str) -> list[str]:
    matching = [result for result in results if result.label == label]
    strongest = sorted(matching, key=lambda result: result.scores[label], reverse=True)
    if not strongest:
        return []
    return [
        f"## Most {label} messages",
        "",
        *(
            f"{position}. {_quote(result.text)} ({label} {result.percents[label]}%)"
            for position, result in enumerate(strongest[:MESSAGES_QUOTED], start=1)
        ),
    ]


def _theme_section(results: list[Scored], themes: list[list[int]]) -> list[str]:
    names = theme_names([result.text for result in results], themes)
    lines = ["## Themes", ""]
    for position, (name, theme) in enumerate(zip(names, themes, strict=True), start=1):
        members = [results[member] for member in theme]
        split = ", ".join(f"{label} {share}" for label, (_, share) in _split(members).items())
        lines.append(
            f"{position}. **{_capitalise(name)}**: {_count_of(len(members))}, {split}. "
            f"Typical: {_quote(members[0].text)}"
        )
    if themes:
        lines.append("")
    grouped = sum(map(len, themes))
    lines.append(f"{grouped} of {_count_of(len(results))} fell into a theme.")
    return lines


def _group_section(breakdown: Breakdown) -> list[str]:
    column = _on_one_line(breakdown.column)
    lines = [
        f"## By {column}",
        "",
        f"| {_capitalise(column)} | Messages | {' | '.join(map(_capitalise, LABELS))} |",
        "| --- | ---: | ---: | ---: | ---: |",
    ]
    for group in breakdown.groups:
        shares = " | ".join(f"{percent}%" for percent in group.percents.values())
        lines.append(f"| {_on_one_line(group.name)} | {group.total} | {shares} |")
    notes = []
    if worst_line := worst_group_line(breakdown.groups):
        notes.append(worst_line)
    if breakdown.blank:
        notes.append(
            f"{_count_of(breakdown.blank)} left out because the {breakdown.column} was blank."
        )
    return [*lines, "", *notes] if notes else lines


def markdown_report(
    results: list[Scored],
    themes: list[list[int]] | None,
    breakdown: Breakdown | None = None,
) -> str:
    """Write the batch up as Markdown, leaving out any section there is nothing to say in."""
    note = language_note(results)
    sections = [
        [
            "# Sentiment report",
            "",
            f"{_count_of(len(results))} scored. "
            "Each one counts under its highest of positive, neutral and negative.",
            *(["", note] if note else []),
        ],
        _split_section(results),
        _emotion_section(results),
        _strongest_section(results, "negative"),
        _strongest_section(results, "positive"),
        _group_section(breakdown) if breakdown else [],
        _theme_section(results, themes) if themes is not None else [],
    ]
    return "\n\n".join("\n".join(section) for section in sections if section) + "\n"
