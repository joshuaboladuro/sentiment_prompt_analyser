"""Grouping messages by meaning, the same way the Batch tab of the web app does."""

from __future__ import annotations

import re
from collections import Counter

import numpy as np

# Two groups merge while the average similarity between their messages is at least this.
MIN_SIMILARITY = 0.3
# Smaller groups are left out, since two alike messages are not yet a theme.
MIN_THEME_SIZE = 3
WORDS_IN_NAME = 3
UNNAMED = "Similar messages"

_WORD = re.compile(r"[a-z][a-z']*")
_MIN_WORD_LENGTH = 3
_STOP_WORDS = frozenset(
    (
        "the and for but not you your yours with this that these those have has had was were are "
        "its it's i'm i've can could would should will just very really all any been being from "
        "they them their there here what when which who how why than then too also into out about "
        "after before again still even every some more most much our ours she her his him did does "
        "doing done got get one two"
    ).split()
)


def find_themes(embeddings: list[np.ndarray]) -> list[list[int]]:
    """Group unit length vectors with average linkage clustering.

    Every message starts alone and the two closest groups merge until no pair
    is close enough. Each theme is the positions of its messages, the most
    typical one first, and the largest theme comes first.
    """
    if not embeddings:
        return []
    vectors = np.stack(embeddings)
    # 32 bit like the web app, so near ties between pairs break the same way.
    between = (vectors @ vectors.T).astype(np.float32)
    np.fill_diagonal(between, -np.inf)
    groups: dict[int, list[int]] = {position: [position] for position in range(len(embeddings))}

    while len(groups) > 1:
        a, b = divmod(int(between.argmax()), len(embeddings))
        if between[a, b] < MIN_SIMILARITY:
            break
        _merge(groups, between, a, b)

    themes = [group for group in groups.values() if len(group) >= MIN_THEME_SIZE]
    themes.sort(key=len, reverse=True)
    return [_most_typical_first(group, vectors) for group in themes]


def _merge(groups: dict[int, list[int]], between: np.ndarray, a: int, b: int) -> None:
    """Fold group b into group a. The average to any other group is the size weighted mean."""
    first, second = groups[a], groups.pop(b)
    others = [other for other in groups if other != a]
    average = (
        len(first) * between[a, others].astype(np.float64)
        + len(second) * between[b, others].astype(np.float64)
    ) / (len(first) + len(second))
    between[a, others] = between[others, a] = average
    between[b, :] = between[:, b] = -np.inf
    groups[a] = first + second


def _most_typical_first(group: list[int], vectors: np.ndarray) -> list[int]:
    members = vectors[group]
    closeness = (members @ members.T).sum(axis=1)
    return [group[index] for index in np.argsort(-closeness, kind="stable")]


def _words_in(message: str) -> set[str]:
    words = _WORD.findall(message.lower())
    return {word for word in words if len(word) >= _MIN_WORD_LENGTH and word not in _STOP_WORDS}


def distinctive_words(messages: list[str], theme: list[int], count: int) -> list[str]:
    """The words that set a theme apart.

    Those found in at least two of its messages, ranked by how much more often
    they turn up inside the theme than in the rest of the messages.
    """
    members = set(theme)
    inside: Counter[str] = Counter()
    outside: Counter[str] = Counter()
    for position, message in enumerate(messages):
        (inside if position in members else outside).update(_words_in(message))

    outside_total = max(len(messages) - len(members), 1)
    leads = {
        word: uses / len(members) - outside[word] / outside_total
        for word, uses in inside.items()
        if uses >= 2
    }
    ahead = [word for word, lead in leads.items() if lead > 0]
    return sorted(ahead, key=lambda word: (-leads[word], word))[:count]


def theme_name(messages: list[str], theme: list[int]) -> str:
    """A short name made from the words that set the theme apart."""
    return ", ".join(distinctive_words(messages, theme, WORDS_IN_NAME)) or UNNAMED


def theme_names(messages: list[str], themes: list[list[int]]) -> list[str]:
    """A name for every theme, in order.

    Themes that would share a name are numbered, so each one can still be told
    apart in the summary and in the CSV column.
    """
    names = [theme_name(messages, theme) for theme in themes]
    uses: Counter[str] = Counter()
    unique = []
    for name in names:
        if names.count(name) == 1:
            unique.append(name)
        else:
            uses[name] += 1
            unique.append(f"{name} {uses[name]}")
    return unique


def theme_of_each_message(messages: list[str], themes: list[list[int]]) -> list[str | None]:
    """The name of the theme each message fell into, or None for one outside every theme."""
    of_each: list[str | None] = [None] * len(messages)
    for name, theme in zip(theme_names(messages, themes), themes, strict=True):
        for member in theme:
            of_each[member] = name
    return of_each
