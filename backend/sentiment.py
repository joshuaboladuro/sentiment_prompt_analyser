"""Sentiment analyser backed by a pre-trained transformer.

Wraps a Hugging Face pipeline and returns a structured ``SentimentResult``
with the score for each of the three classes (positive, neutral, negative).
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Literal

from transformers import pipeline

Sentiment = Literal["positive", "negative", "neutral"]
DEFAULT_MODEL = "cardiffnlp/twitter-roberta-base-sentiment-latest"
# The model has 512 places for tokens, and emoji or Chinese can fill them in far fewer characters
# than the API accepts. The tokenizer does not know the limit, so it has to be told.
MAX_TOKENS = 512

_LABEL_MAP: dict[str, Sentiment] = {
    "LABEL_0": "negative",
    "LABEL_1": "neutral",
    "LABEL_2": "positive",
    "negative": "negative",
    "neutral": "neutral",
    "positive": "positive",
}
_USER = re.compile(r"@\w+")
_LINK = re.compile(r"https?://\S+")


@dataclass(frozen=True)
class SentimentResult:
    text: str
    scores: dict[Sentiment, float]

    @property
    def label(self) -> Sentiment:
        return max(self.scores, key=self.scores.__getitem__)

    @property
    def score(self) -> float:
        return self.scores[self.label]


class SentimentAnalyser:
    def __init__(self, model_name: str = DEFAULT_MODEL) -> None:
        self._pipe = pipeline(
            "sentiment-analysis",
            model=model_name,
            top_k=None,
            truncation=True,
            max_length=MAX_TOKENS,
        )

    def analyse(self, text: str) -> SentimentResult:
        return self.analyse_many([text])[0]

    def analyse_many(self, texts: list[str]) -> list[SentimentResult]:
        for text in texts:
            if not isinstance(text, str) or not text.strip():
                raise ValueError("text must be a non-empty string")
        scored = self._pipe([_mask(text) for text in texts])
        return [
            SentimentResult(text=text, scores=_to_scores(raw))
            for text, raw in zip(texts, scored, strict=True)
        ]


def _mask(text: str) -> str:
    """Hide user names and links the way the model's training data does."""
    return _LINK.sub("http", _USER.sub("@user", text))


def _to_scores(raw: list[dict[str, object]]) -> dict[Sentiment, float]:
    return {_LABEL_MAP.get(r["label"], r["label"].lower()): float(r["score"]) for r in raw}
