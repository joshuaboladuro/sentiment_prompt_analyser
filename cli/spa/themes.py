"""Grouping messages by meaning, the same way the Batch tab of the web app does."""

from __future__ import annotations

import re
from collections import Counter

import numpy as np

# Two groups merge while the average similarity between their messages is at least one of these.
SIMILARITY_LINES = (0.55, 0.5, 0.45, 0.4, 0.35, 0.3)
# How much better the groups at a stricter line have to fit before a batch is split that finely.
CLEARLY_BETTER = 0.05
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
    """Group unit length vectors by meaning.

    Messages about one subject are all fairly alike, and messages about many
    are not, so no single line suits every batch. The broadest line is where it
    starts, and a stricter one takes over only when its groups are clearly
    better set apart. Each theme is the positions of its messages, the most
    typical one first, and the largest theme comes first.
    """
    if not embeddings:
        return []
    vectors = np.stack(embeddings)
    # 32 bit like the web app, so near ties between pairs break the same way.
    table = (vectors @ vectors.T).astype(np.float32)
    np.fill_diagonal(table, 0)

    cuts = [
        [group for group in groups if len(group) >= MIN_THEME_SIZE]
        for groups in groups_at_each_line(table, SIMILARITY_LINES)
    ]
    *stricter, best = cuts
    best_fit = fit(best, table)
    for themes in reversed(stricter):
        themes_fit = fit(themes, table)
        if themes_fit > best_fit + CLEARLY_BETTER:
            best, best_fit = themes, themes_fit

    return [_most_typical_first(group, vectors) for group in sorted(best, key=len, reverse=True)]


def groups_at_each_line(table: np.ndarray, lines: tuple[float, ...]) -> list[list[list[int]]]:
    """Average linkage clustering, stopped at each line on the way down.

    Every message starts alone and the two closest groups merge, for as long as
    they are alike enough. A lower line only carries on merging, so one pass
    serves them all. The strictest line comes first.
    """
    between = table.copy()
    np.fill_diagonal(between, -np.inf)
    groups: dict[int, list[int]] = {position: [position] for position in range(len(table))}
    cuts = []
    for line in lines:
        while len(groups) > 1:
            a, b = divmod(int(between.argmax()), len(table))
            if between[a, b] < line:
                break
            _merge(groups, between, a, b)
        cuts.append(list(groups.values()))
    return cuts


def fit(groups: list[list[int]], table: np.ndarray) -> float:
    """How well a set of groups fits the messages, from -1 to 1.

    A message counts for more the closer it is to its own group than to the
    next nearest one, and a message left out counts as nothing. This is the
    silhouette score. With fewer than two groups there is nothing to compare,
    so 0.
    """
    if len(groups) < 2:
        return 0.0
    # The table holds 0 for a message beside itself, so only the size has to leave it out.
    totals = np.stack([table[:, group].sum(axis=1, dtype=np.float64) for group in groups])
    sizes = np.array([len(group) for group in groups])
    total = 0.0
    for index, group in enumerate(groups):
        inside = 1 - totals[index, group] / (len(group) - 1)
        others = np.arange(len(groups)) != index
        outside = (1 - totals[others][:, group] / sizes[others, None]).min(axis=0)
        widest = np.maximum(np.maximum(inside, outside), np.finfo(np.float64).eps)
        total += float(((outside - inside) / widest).sum())
    return total / len(table)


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
