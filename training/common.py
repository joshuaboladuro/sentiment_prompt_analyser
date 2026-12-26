"""Shared settings for training, exporting and scoring the sentiment model."""
from __future__ import annotations

import re

BASE_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
DATASET = "cardiffnlp/tweet_eval"
DATASET_CONFIG = "sentiment"
LABELS = ["negative", "neutral", "positive"]
MAX_LENGTH = 96

_USER = re.compile(r"@\w+")
_LINK = re.compile(r"https?://\S+")
EMOJI = re.compile(
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55]"
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55\ufe0f\u200d]*"
)


def space_emoji(text: str) -> str:
    """Put spaces around emoji, because an unknown character hides the whole word it touches."""
    return EMOJI.sub(lambda match: f" {match[0]} ", text)


def normalise(text: str) -> str:
    """Mask user names and links the way TweetEval does, so any text matches the training data."""
    return space_emoji(_LINK.sub("http", _USER.sub("@user", text)))
