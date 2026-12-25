"""Sentiment analyser backed by a pre-trained transformer.

Wraps a Hugging Face pipeline and returns a structured ``SentimentResult``
with the score for each of the three classes (positive, neutral, negative).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

from transformers import pipeline

Sentiment = Literal["positive", "negative", "neutral"]
DEFAULT_MODEL = "cardiffnlp/twitter-roberta-base-sentiment-latest"

_LABEL_MAP: dict[str, Sentiment] = {
    "LABEL_0": "negative",
    "LABEL_1": "neutral",
    "LABEL_2": "positive",
    "negative": "negative",
    "neutral": "neutral",
    "positive": "positive",
}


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
        self._pipe = pipeline("sentiment-analysis", model=model_name, top_k=None)

    def analyse(self, text: str) -> SentimentResult:
        return self.analyse_many([text])[0]

    def analyse_many(self, texts: list[str]) -> list[SentimentResult]:
        for text in texts:
            if not isinstance(text, str) or not text.strip():
                raise ValueError("text must be a non-empty string")
        return [
            SentimentResult(text=text, scores=_to_scores(raw))
            for text, raw in zip(texts, self._pipe(texts), strict=True)
        ]


def _to_scores(raw: list[dict[str, object]]) -> dict[Sentiment, float]:
    return {_LABEL_MAP.get(r["label"], r["label"].lower()): float(r["score"]) for r in raw}
