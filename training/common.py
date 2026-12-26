"""Shared settings for training, exporting and scoring the sentiment model."""
from __future__ import annotations

import re
import unicodedata

BASE_MODEL = "sentence-transformers/all-MiniLM-L6-v2"
DATASET = "cardiffnlp/tweet_eval"
DATASET_CONFIG = "sentiment"
LABELS = ["negative", "neutral", "positive"]
MAX_LENGTH = 96

_USER = re.compile(r"@\w+")
_LINK = re.compile(r"https?://\S+")
# The bold, italic and script letters people paste into social posts.
_STYLED_LETTERS = re.compile(
    "[\U0001d400-\U0001d7ff\u2102\u210a-\u2113\u2115\u2119-\u211d"
    "\u2124\u2128\u212c\u212d\u212f-\u2131\u2133\u2134]"
)
EMOJI = re.compile(
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55]"
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55\ufe0f\u200d]*"
)


def space_emoji(text: str) -> str:
    """Put spaces around emoji, because an unknown character hides the whole word it touches."""
    return EMOJI.sub(lambda match: f" {match[0]} ", text)


def readable(text: str) -> str:
    """Rewrite the characters that would make the tokenizer give up on a whole word."""
    plain = _STYLED_LETTERS.sub(lambda match: unicodedata.normalize("NFKC", match[0]), text)
    return space_emoji(plain)


def normalise(text: str) -> str:
    """Mask user names and links the way TweetEval does, so any text matches the training data."""
    return readable(_LINK.sub("http", _USER.sub("@user", text)))
