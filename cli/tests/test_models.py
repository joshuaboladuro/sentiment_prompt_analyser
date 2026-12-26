"""These run the real model files from the repo, the same ones the browser loads."""

from __future__ import annotations

import numpy as np
import pytest

from spa.__main__ import REPO_MODELS
from spa.models import LABELS, Embedder, EmotionHead, SentimentModel, normalise


@pytest.fixture(scope="module")
def sentiment() -> SentimentModel:
    return SentimentModel(REPO_MODELS)


@pytest.fixture(scope="module")
def embedder() -> Embedder:
    return Embedder(REPO_MODELS)


@pytest.fixture(scope="module")
def emotions() -> EmotionHead:
    return EmotionHead(REPO_MODELS)


def test_normalise_masks_names_and_links() -> None:
    assert normalise("@sam see https://example.com/a?b=1 now") == "@user see http now"


def test_normalise_keeps_emoji_apart_from_words() -> None:
    assert normalise("This is awful😡") == "This is awful 😡 "
    assert normalise("love❤️it") == "love ❤️ it"


def test_an_emoji_does_not_hide_the_word_it_touches(sentiment: SentimentModel) -> None:
    assert sentiment.score("This is awful😡")["negative"] > 0.9


def test_styled_letters_score_like_plain_ones(sentiment: SentimentModel) -> None:
    assert normalise("𝗟𝗼𝘃𝗲 it, 𝑤ℎ𝑦 not") == "Love it, why not"
    assert sentiment.score("𝗟𝗢𝗩𝗘 𝗜𝗧") == sentiment.score("LOVE IT")


def test_scores_cover_three_labels_and_add_up_to_one(sentiment: SentimentModel) -> None:
    scores = sentiment.score("The parcel arrived on Tuesday.")
    assert tuple(scores) == LABELS
    assert sum(scores.values()) == pytest.approx(1.0, abs=1e-6)


@pytest.mark.parametrize(
    ("text", "label"),
    [
        ("Thank you so much, this is brilliant!", "positive"),
        ("This is awful and I want my money back.", "negative"),
    ],
)
def test_clear_messages_get_the_obvious_label(
    sentiment: SentimentModel, text: str, label: str
) -> None:
    scores = sentiment.score(text)
    assert max(scores, key=scores.__getitem__) == label


def test_scores_are_calibrated(sentiment: SentimentModel) -> None:
    # The model on its own gives this 99.5% positive, more than it earns on the test tweets.
    scores = sentiment.score("Honestly, the food was incredible.")
    assert 0.5 < scores["positive"] < 0.97


def test_a_very_long_message_is_cut_to_the_model_limit(sentiment: SentimentModel) -> None:
    scores = sentiment.score("fine " * 2000)
    assert sum(scores.values()) == pytest.approx(1.0, abs=1e-6)


def test_embedding_has_unit_length(embedder: Embedder) -> None:
    embedding = embedder.embed("Where is my order?")
    assert embedding.shape == (384,)
    assert np.linalg.norm(embedding) == pytest.approx(1.0, abs=1e-5)


def test_thanks_reads_as_gratitude(embedder: Embedder, emotions: EmotionHead) -> None:
    emotion = emotions.clearest(embedder.embed("Thank you so much for your help!"))
    assert emotion is not None
    assert emotion.label == "gratitude"
    assert 0.5 < emotion.score <= 1.0


def test_a_flat_statement_has_no_clear_emotion(embedder: Embedder, emotions: EmotionHead) -> None:
    assert emotions.clearest(embedder.embed("The meeting is at 3pm in room 4.")) is None


def test_an_emotion_less_likely_than_none_is_not_named(
    embedder: Embedder, emotions: EmotionHead
) -> None:
    # Curiosity passes its own threshold here, with a lower score than no emotion.
    text = "The courier left the box in the rain and everything inside is soaked."
    assert emotions.clearest(embedder.embed(text)) is None
