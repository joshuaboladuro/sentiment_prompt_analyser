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


def normalise(text: str) -> str:
    """Mask user names and links the way TweetEval does, so any text matches the training data."""
    return _LINK.sub("http", _USER.sub("@user", text))
