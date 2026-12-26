"""Score an exported ONNX model on the TweetEval sentiment test split.

Runs the same file the browser loads, so the reported numbers describe what
visitors actually get rather than the full precision checkpoint.

    python evaluate.py --model-dir ../frontend/public/models/sentiment --save
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np
import onnxruntime as ort
from datasets import load_dataset
from sklearn.metrics import accuracy_score, confusion_matrix, recall_score
from transformers import AutoTokenizer

from common import DATASET, DATASET_CONFIG, EMOJI, LABELS, MAX_LENGTH, normalise


def score_texts(model_dir: Path, onnx_file: str, texts: list[str]) -> np.ndarray:
    """Return one row of logits per text, scoring each text on its own as the app does.

    The 8 bit model sets its number ranges from the whole input, padding
    included, so scoring in padded batches gives slightly different answers.
    """
    tokenizer = AutoTokenizer.from_pretrained(model_dir)
    session = ort.InferenceSession(
        str(model_dir / "onnx" / onnx_file), providers=["CPUExecutionProvider"]
    )
    input_names = {node.name for node in session.get_inputs()}
    logits: list[np.ndarray] = []
    for text in texts:
        encoded = tokenizer(
            normalise(text), truncation=True, max_length=MAX_LENGTH, return_tensors="np"
        )
        feeds = {name: encoded[name].astype(np.int64) for name in input_names}
        logits.append(session.run(None, feeds)[0][0])
    return np.stack(logits)


def evaluate(model_dir: Path, onnx_file: str) -> dict[str, object]:
    test = load_dataset(DATASET, DATASET_CONFIG, split="test")
    predictions = score_texts(model_dir, onnx_file, test["text"]).argmax(axis=-1)
    right = predictions == np.array(test["label"])
    has_emoji = np.array([bool(EMOJI.search(text)) for text in test["text"]])
    return {
        "dataset": f"{DATASET} ({DATASET_CONFIG}), test split",
        "examples": len(predictions),
        "accuracy": round(accuracy_score(test["label"], predictions), 4),
        "macro_recall": round(recall_score(test["label"], predictions, average="macro"), 4),
        "confusion": {
            LABELS[given]: dict(zip(LABELS, counts))
            for given, counts in enumerate(confusion_matrix(test["label"], predictions).tolist())
        },
        "with_emoji": {
            "examples": int(has_emoji.sum()),
            "accuracy": round(float(right[has_emoji].mean()), 4),
        },
        "size_mb": round((model_dir / "onnx" / onnx_file).stat().st_size / 1_000_000, 1),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--model-dir", type=Path, required=True)
    parser.add_argument("--onnx-file", default="model_quantized.onnx")
    parser.add_argument(
        "--save", action="store_true", help="write the result to metrics.json beside the model"
    )
    args = parser.parse_args()

    report = json.dumps(evaluate(args.model_dir, args.onnx_file), indent=2)
    print(report)
    if args.save:
        (args.model_dir / "metrics.json").write_text(report + "\n")
