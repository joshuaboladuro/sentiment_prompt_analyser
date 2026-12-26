"""Turning scored messages into CSV rows and a short summary."""

from __future__ import annotations

from collections import Counter
from dataclasses import dataclass

from .files import neutralise_formula
from .models import LABELS, Emotion
from .percent import format_tenths, share_tenths
from .themes import MIN_THEME_SIZE, theme_names

CSV_HEADER = [
    "text",
    "label",
    *(f"{label}_percent" for label in LABELS),
    "emotion",
    "emotion_percent",
]
# Written after the ones above when a file has dates or its messages were grouped.
EXTRA_COLUMNS = ("date", "theme")
HIGHLIGHTS = 3
PREVIEW_LENGTH = 80


@dataclass(frozen=True)
class Scored:
    text: str
    scores: dict[str, float]
    emotion: Emotion | None = None
    foreign: bool = False

    @property
    def label(self) -> str:
        return max(LABELS, key=self.scores.__getitem__)

    @property
    def percents(self) -> dict[str, str]:
        """Each label's score to one decimal place, totalling 100.0."""
        tenths = share_tenths([self.scores[label] for label in LABELS])
        return {label: format_tenths(value) for label, value in zip(LABELS, tenths, strict=True)}


def language_note(results: list[Scored]) -> str | None:
    """Says so when some of the scores are for a language the model never learned."""
    foreign = sum(result.foreign for result in results)
    if foreign == 0:
        return None
    return f"{foreign} of {len(results)} may not be in English, where the scores are close to a guess."


def to_row(result: Scored, neutralise_text: bool = True) -> list[str]:
    emotion = result.emotion
    return [
        neutralise_formula(result.text) if neutralise_text else result.text,
        result.label,
        *result.percents.values(),
        emotion.label if emotion else "",
        f"{emotion.score * 100:.1f}" if emotion else "",
    ]


def kept_column_name(column: str, neutralise: bool = True) -> str:
    """A column of the file being read can share a name with one written here, such as label."""
    taken = column in CSV_HEADER or column in EXTRA_COLUMNS
    name = f"original_{column}" if taken else column
    return neutralise_formula(name) if neutralise else name


def _preview(text: str) -> str:
    return text if len(text) <= PREVIEW_LENGTH else text[: PREVIEW_LENGTH - 3] + "..."


def _strongest(results: list[Scored], label: str) -> list[Scored]:
    matching = [result for result in results if result.label == label]
    return sorted(matching, key=lambda result: result.scores[label], reverse=True)[:HIGHLIGHTS]


def summarise(results: list[Scored]) -> str:
    """A plain text summary: the split by label, common emotions and the strongest messages."""
    counts = Counter(result.label for result in results)
    shares = share_tenths([counts[label] for label in LABELS])
    noun = "message" if len(results) == 1 else "messages"
    lines = [f"{len(results)} {noun} scored", ""]
    for label, tenths in zip(LABELS, shares, strict=True):
        lines.append(f"  {label:<9}{counts[label]:>6}  {format_tenths(tenths):>5}%")

    if note := language_note(results):
        lines += ["", note]

    emotions = Counter(result.emotion.label for result in results if result.emotion)
    if emotions:
        common = ", ".join(f"{label} {count}" for label, count in emotions.most_common(5))
        lines += ["", f"Clearest emotions: {common}"]

    for label in ("negative", "positive"):
        strongest = _strongest(results, label)
        if strongest:
            lines += ["", f"Most {label}:"]
            lines += [
                f"  {result.percents[label]:>5}%  {_preview(result.text)}" for result in strongest
            ]
    return "\n".join(lines)


def summarise_themes(texts: list[str], themes: list[list[int]]) -> str:
    """One line per theme: its name, its size and its share of all the messages."""
    if not themes:
        return f"No themes found. A theme needs at least {MIN_THEME_SIZE} messages that are alike."

    names = theme_names(texts, themes)
    width = max(map(len, names))
    grouped = sum(map(len, themes))
    lines = [f"Themes: {len(themes)}, covering {grouped} of {len(texts)} messages", ""]
    lines += [
        f"  {name:<{width}}{len(theme):>6}  {len(theme) / len(texts) * 100:>5.1f}%"
        for name, theme in zip(names, themes, strict=True)
    ]
    return "\n".join(lines)
