"""The same cases as the web app's themes tests, so the two stay in step."""

from __future__ import annotations

import math

import numpy as np

from spa.themes import (
    distinctive_words,
    find_themes,
    theme_name,
    theme_names,
    theme_of_each_message,
)


def at(degrees: float) -> np.ndarray:
    """A unit vector at the given angle, so the similarity of two is the cosine of the gap."""
    radians = math.radians(degrees)
    return np.array([math.cos(radians), math.sin(radians)])


def test_groups_messages_that_point_the_same_way_and_leaves_the_rest_out() -> None:
    embeddings = [at(0), at(90), at(10), at(180), at(95), at(5), at(100), at(85)]

    assert [sorted(theme) for theme in find_themes(embeddings)] == [[1, 4, 6, 7], [0, 2, 5]]


def test_puts_the_most_typical_message_of_a_theme_first() -> None:
    [theme] = find_themes([at(0), at(40), at(20)])

    assert theme[0] == 2


def test_does_not_call_a_pair_of_alike_messages_a_theme() -> None:
    assert find_themes([at(0), at(5), at(120)]) == []


def test_stops_merging_once_groups_are_less_alike_than_the_threshold() -> None:
    # 75 degrees apart is a similarity of 0.26, just under the 0.3 needed.
    embeddings = [at(0), at(1), at(2), at(75), at(76), at(77)]

    assert len(find_themes(embeddings)) == 2


def test_finds_no_themes_in_an_empty_batch() -> None:
    assert find_themes([]) == []


MESSAGES = [
    "The parcel arrived late again",
    "My parcel has still not arrived",
    "Late parcel, and the box was torn",
    "The app is great",
    "Great app, the parcel tracking is handy",
]


def test_names_a_theme_by_the_words_it_uses_more_than_the_other_messages_do() -> None:
    assert distinctive_words(MESSAGES, [0, 1, 2], 3) == ["arrived", "late", "parcel"]


def test_ignores_words_used_once_and_words_the_other_messages_use_as_much() -> None:
    assert distinctive_words(MESSAGES, [3, 4], 3) == ["app", "great"]
    assert distinctive_words(["good good", "bad", "good"], [0, 1], 3) == []


def test_names_a_theme_by_its_distinctive_words_or_plainly_when_it_has_none() -> None:
    messages = ["Parcel late", "Late parcel again", "My parcel was late", "Lovely colour"]

    assert theme_name(messages, [0, 1, 2]) == "late, parcel"
    assert theme_name(["Fine", "Good", "Okay"], [0, 1, 2]) == "Similar messages"


def test_gives_each_message_the_name_of_its_theme_and_leaves_the_rest_without_one() -> None:
    messages = ["Parcel late", "Lovely colour", "Late parcel again", "My parcel was late"]

    assert theme_of_each_message(messages, [[0, 2, 3]]) == [
        "late, parcel",
        None,
        "late, parcel",
        "late, parcel",
    ]


def test_numbers_themes_that_would_otherwise_share_a_name() -> None:
    messages = ["Fine", "Good", "Okay", "Parcel late", "Late parcel", "Hm", "Right", "Sure"]
    themes = [[0, 1, 2], [3, 4], [5, 6, 7]]

    assert theme_names(messages, themes) == [
        "Similar messages 1",
        "late, parcel",
        "Similar messages 2",
    ]
    assert theme_of_each_message(messages, themes)[7] == "Similar messages 2"
