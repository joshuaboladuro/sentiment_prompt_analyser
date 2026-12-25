"""FastAPI server that exposes the sentiment analyser over HTTP.

Endpoints:
    GET  /            health check
    GET  /model-info  model name and label list
    POST /analyse     accepts {"text": str}, returns the label and all three scores

Run locally:
    uvicorn api:app --reload --port 8000
"""
from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from sentiment import DEFAULT_MODEL, SentimentAnalyser, SentimentResult

app = FastAPI(title="Sentiment Prompt Analyser API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

analyser = SentimentAnalyser()


class AnalyseRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)


class Scores(BaseModel):
    positive: float
    neutral: float
    negative: float


class AnalyseResponse(BaseModel):
    text: str
    label: str
    score: float
    scores: Scores


def _to_response(result: SentimentResult) -> AnalyseResponse:
    return AnalyseResponse(
        text=result.text,
        label=result.label,
        score=result.score,
        scores=Scores(**result.scores),
    )


@app.get("/")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "sentiment-prompt-analyser"}


@app.get("/model-info")
def model_info() -> dict[str, object]:
    return {
        "model": DEFAULT_MODEL,
        "labels": ["positive", "neutral", "negative"],
    }


@app.post("/analyse", response_model=AnalyseResponse)
def analyse(req: AnalyseRequest) -> AnalyseResponse:
    try:
        return _to_response(analyser.analyse(req.text))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

