"""Make the percentages mean what they say.

A fine tuned classifier is usually too sure of itself. This fits one number, the
temperature, on the TweetEval validation split and then checks on the test split
how often the top label is right at each level of confidence, before and after.
Dividing the logits by a temperature never changes which label comes first.

    python calibrate.py --model-dir ../frontend/public/models/sentiment --save
"""
from __future__ import annotations

import argparse
import json
from collections.abc import Callable
from pathlib import Path

import numpy as np
from datasets import load_dataset
from scipy.optimize import minimize_scalar
from scipy.special import log_softmax, softmax

from common import DATASET, DATASET_CONFIG
from evaluate import score_texts

# With three labels the top one is always above a third, and few messages sit below a half.
BAND_EDGES = [0.0, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]


def fit_temperature(logits: np.ndarray, labels: np.ndarray) -> float:
    """The temperature that makes the true labels most likely."""

    def loss(temperature: float) -> float:
        log_probabilities = log_softmax(logits / temperature, axis=-1)
        return -log_probabilities[np.arange(len(labels)), labels].mean()

    return float(minimize_scalar(loss, bounds=(0.5, 5.0), method="bounded").x)


def confidence_bands(probabilities: np.ndarray, labels: np.ndarray) -> list[dict[str, float]]:
    """For each band of confidence, what the model claimed and how often it was right."""
    confidence = probabilities.max(axis=-1)
    right = probabilities.argmax(axis=-1) == labels
    bands = []
    for low, high in zip(BAND_EDGES[:-1], BAND_EDGES[1:], strict=True):
        inside = (confidence > low) & (confidence <= high)
        bands.append(
            {
                "from": low,
                "to": high,
                "examples": int(inside.sum()),
                "claimed": round(float(confidence[inside].mean()), 4),
                "right": round(float(right[inside].mean()), 4),
            }
        )
    return bands


def average_gap(bands: list[dict[str, float]]) -> float:
    """Expected calibration error: the gap between claimed and right, weighted by band size."""
    total = sum(band["examples"] for band in bands)
    gap = sum(band["examples"] * abs(band["claimed"] - band["right"]) for band in bands)
    return round(gap / total, 4)


def calibrate(score: Callable[[list[str]], np.ndarray]) -> dict[str, object]:
    """Fit the temperature for a model, given a function that returns its logits for some texts."""
    validation = load_dataset(DATASET, DATASET_CONFIG, split="validation")
    test = load_dataset(DATASET, DATASET_CONFIG, split="test")

    temperature = round(
        fit_temperature(score(validation["text"]), np.array(validation["label"])), 2
    )
    logits = score(test["text"])
    labels = np.array(test["label"])
    before = confidence_bands(softmax(logits, axis=-1), labels)
    after = confidence_bands(softmax(logits / temperature, axis=-1), labels)
    return {
        "temperature": temperature,
        "fitted_on": f"{DATASET} ({DATASET_CONFIG}), validation split",
        "measured_on": f"{DATASET} ({DATASET_CONFIG}), test split",
        "examples": len(labels),
        "gap_before": average_gap(before),
        "gap_after": average_gap(after),
        "bands_before": before,
        "bands_after": after,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--model-dir", type=Path, required=True)
    parser.add_argument("--onnx-file", default="model_quantized.onnx")
    parser.add_argument(
        "--save", action="store_true", help="write the result to calibration.json beside the model"
    )
    args = parser.parse_args()

    result = calibrate(lambda texts: score_texts(args.model_dir, args.onnx_file, list(texts)))
    report = json.dumps(result, indent=2)
    print(report)
    if args.save:
        (args.model_dir / "calibration.json").write_text(report + "\n")
