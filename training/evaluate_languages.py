"""Measure how much worse the sentiment scores are when a message is not in English.

The sentiment model learned from English tweets only. This scores tweets that
people labelled in eight languages, 870 of each with the three labels in equal
numbers, and counts how often the language check would have shown its warning.

    python evaluate_languages.py --save
"""
from __future__ import annotations

import argparse
import json
import urllib.request

import numpy as np

from evaluate import score_texts
from train_language_model import OUTPUT, long_enough, questioned

TWEETS_URL = (
    "https://raw.githubusercontent.com/cardiffnlp/xlm-t"
    "/874214d64d96599eb869a033c22ec2cc57d19256/data/sentiment"
)
LANGUAGES = [
    "arabic", "english", "french", "german", "hindi", "italian", "portuguese", "spanish",
]  # fmt: skip
SENTIMENT_MODEL = OUTPUT.parent / "sentiment"


def read_lines(language: str, kind: str) -> list[str]:
    with urllib.request.urlopen(f"{TWEETS_URL}/{language}/test_{kind}.txt") as response:
        return response.read().decode().rstrip("\n").split("\n")


def measure(language: str, check: dict[str, object]) -> dict[str, float]:
    tweets = read_lines(language, "text")
    labels = np.array(read_lines(language, "labels"), dtype=int)
    picked = score_texts(SENTIMENT_MODEL, "model_quantized.onnx", tweets).argmax(axis=-1)
    return {
        "tweets": len(tweets),
        "right": round(float((picked == labels).mean()), 4),
        "questioned": questioned(check, long_enough(tweets)),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--save", action="store_true", help="write the figures beside the model")
    args = parser.parse_args()

    check = json.loads((OUTPUT / "model.json").read_text())
    report = json.dumps({language: measure(language, check) for language in LANGUAGES}, indent=2)
    print(report)
    if args.save:
        (OUTPUT / "sentiment.json").write_text(report + "\n")


if __name__ == "__main__":
    main()
