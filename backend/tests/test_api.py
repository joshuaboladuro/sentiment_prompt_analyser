"""API tests that stub the model so no weights are downloaded."""
from __future__ import annotations

import importlib
import sys
from types import ModuleType

import pytest
from fastapi import HTTPException
from pydantic import ValidationError

import sentiment

_SCORES = [
    {"label": "positive", "score": 0.9},
    {"label": "neutral", "score": 0.07},
    {"label": "negative", "score": 0.03},
]


def _fake_pipeline(*_args: object, **_kwargs: object):
    def run(texts: list[str]) -> list[list[dict[str, object]]]:
        return [_SCORES for _ in texts]

    return run


@pytest.fixture()
def api(monkeypatch: pytest.MonkeyPatch) -> ModuleType:
    monkeypatch.setattr(sentiment, "pipeline", _fake_pipeline)
    sys.modules.pop("api", None)
    module = importlib.import_module("api")
    yield module
    sys.modules.pop("api", None)


def test_health(api: ModuleType) -> None:
    assert api.health() == {"status": "ok", "service": "sentiment-prompt-analyser"}


def test_model_info(api: ModuleType) -> None:
    info = api.model_info()
    assert info["model"] == sentiment.DEFAULT_MODEL
    assert info["labels"] == ["positive", "neutral", "negative"]


def test_analyse_returns_top_label(api: ModuleType) -> None:
    resp = api.analyse(api.AnalyseRequest(text="Great work"))
    assert resp.label == "positive"
    assert resp.score == pytest.approx(0.9)
    assert resp.text == "Great work"


def test_analyse_returns_all_three_scores(api: ModuleType) -> None:
    resp = api.analyse(api.AnalyseRequest(text="Great work"))
    assert resp.scores.model_dump() == pytest.approx(
        {"positive": 0.9, "neutral": 0.07, "negative": 0.03}
    )


def test_analyse_whitespace_returns_400(api: ModuleType) -> None:
    with pytest.raises(HTTPException) as exc:
        api.analyse(api.AnalyseRequest(text="   "))
    assert exc.value.status_code == 400


@pytest.mark.parametrize("text", ["", "x" * 2001])
def test_request_length_limits(api: ModuleType, text: str) -> None:
    with pytest.raises(ValidationError):
        api.AnalyseRequest(text=text)


def test_request_accepts_max_length(api: ModuleType) -> None:
    req = api.AnalyseRequest(text="x" * 2000)
    assert len(req.text) == 2000


def test_batch_returns_one_result_per_text_in_order(api: ModuleType) -> None:
    resp = api.analyse_batch(api.BatchRequest(texts=["first", "second"]))
    assert [result.text for result in resp.results] == ["first", "second"]
    assert resp.results[0].scores.positive == pytest.approx(0.9)


def test_batch_whitespace_returns_400(api: ModuleType) -> None:
    with pytest.raises(HTTPException) as exc:
        api.analyse_batch(api.BatchRequest(texts=["fine", "   "]))
    assert exc.value.status_code == 400


@pytest.mark.parametrize("count", [0, 101])
def test_batch_size_limits(api: ModuleType, count: int) -> None:
    with pytest.raises(ValidationError):
        api.BatchRequest(texts=["x"] * count)


def test_batch_rejects_an_over_long_text(api: ModuleType) -> None:
    with pytest.raises(ValidationError):
        api.BatchRequest(texts=["ok", "x" * 2001])
