"""Label mapping tests that stub the model so no weights are downloaded."""
from __future__ import annotations

import pytest

import sentiment


def _stub(raw: list[dict[str, object]]):
    def factory(*_args: object, **_kwargs: object):
        return lambda texts: [raw for _ in texts]

    return factory


@pytest.mark.parametrize(
    ("raw_label", "expected"),
    [
        ("LABEL_0", "negative"),
        ("LABEL_1", "neutral"),
        ("LABEL_2", "positive"),
        ("Positive", "positive"),
    ],
)
def test_label_mapping(
    monkeypatch: pytest.MonkeyPatch, raw_label: str, expected: str
) -> None:
    raw = [{"label": raw_label, "score": 0.8}, {"label": "other", "score": 0.2}]
    monkeypatch.setattr(sentiment, "pipeline", _stub(raw))
    result = sentiment.SentimentAnalyser().analyse("hello")
    assert result.label == expected
    assert result.score == pytest.approx(0.8)
