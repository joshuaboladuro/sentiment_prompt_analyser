"""Tests around the model that stub it, so no weights are downloaded."""
from __future__ import annotations

import pytest

import sentiment


def _stub(raw: list[dict[str, object]], seen: list[str] | None = None):
    def run(texts: list[str]) -> list[list[dict[str, object]]]:
        if seen is not None:
            seen.extend(texts)
        return [raw for _ in texts]

    return lambda *_args, **_kwargs: run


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


def test_user_names_and_links_are_hidden_from_the_model(monkeypatch: pytest.MonkeyPatch) -> None:
    seen: list[str] = []
    monkeypatch.setattr(sentiment, "pipeline", _stub([{"label": "neutral", "score": 1.0}], seen))
    result = sentiment.SentimentAnalyser().analyse("Thanks @sam, see https://example.com/a?b=1")
    assert seen == ["Thanks @user, see http"]
    assert result.text == "Thanks @sam, see https://example.com/a?b=1"
