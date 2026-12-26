"""Score the larger model behind the HTTP API, and check what its percentages are worth.

Uses the same tweets and the same method as evaluate.py and calibrate.py, on
cardiffnlp/twitter-roberta-base-sentiment-latest exactly as the API runs it.

    pip install -r ../backend/requirements.txt
    python evaluate_api.py --save
"""
from __future__ import annotations

import argparse
import json
import sys
from functools import cache
from pathlib import Path

import numpy as np
from datasets import load_dataset
from sklearn.metrics import accuracy_score, recall_score

from calibrate import calibrate
from common import DATASET, DATASET_CONFIG, LABELS

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))

from sentiment import DEFAULT_MODEL, SentimentAnalyser  # noqa: E402

OUTPUT = Path(__file__).parent / "api_metrics.json"


@cache
def log_scores(texts: tuple[str, ...]) -> np.ndarray:
    """The log of each score, which a softmax treats the same as the model's raw output."""
    results = SentimentAnalyser().analyse_many(list(texts))
    return np.log([[result.scores[label] for label in LABELS] for result in results])


def evaluate() -> dict[str, object]:
    test = load_dataset(DATASET, DATASET_CONFIG, split="test")
    picked = log_scores(tuple(test["text"])).argmax(axis=-1)
    return {
        "model": DEFAULT_MODEL,
        "accuracy": round(accuracy_score(test["label"], picked), 4),
        "macro_recall": round(recall_score(test["label"], picked, average="macro"), 4),
        **calibrate(lambda texts: log_scores(tuple(texts))),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--save", action="store_true", help="write the result to api_metrics.json")
    args = parser.parse_args()

    report = json.dumps(evaluate(), indent=2)
    print(report)
    if args.save:
        OUTPUT.write_text(report + "\n")
