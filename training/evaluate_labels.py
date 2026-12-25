"""Measure how often the zero shot model picks the right topic on public data.

The app offers seven topics that the model was never trained on, so there is no
published accuracy for them. This script scores the same ONNX file the browser
loads on customer support requests from the Bitext dataset, a public set the
model has not seen. Only three of the seven topics have a matching Bitext
category, so the figure covers those three, with all seven still on offer as
answers.

    python evaluate_labels.py --save
"""
from __future__ import annotations

import argparse
import csv
import io
import json
import urllib.request
from collections import Counter
from pathlib import Path

import numpy as np
import onnxruntime as ort
from transformers import AutoTokenizer

DATASET = "bitext/Bitext-customer-support-llm-chatbot-training-dataset"
REVISION = "430d1a89bd93bd1fa23c16f29dd53e73f0087443"
DATA_FILE = "Bitext_Sample_Customer_Support_Training_Dataset_27K_responses-v11.csv"
MODEL_DIR = Path(__file__).parent.parent / "frontend/public/models/labels"

# Keep these in step with TOPIC in frontend/src/analysis/labels.ts. A test in
# the frontend fails if the saved result was measured with different labels.
TEMPLATE = "This example is about {}."
TOPICS = [
    "billing or payment",
    "delivery or shipping",
    "a faulty product",
    "customer service",
    "software or an app",
    "price or discounts",
    "meetings or schedules",
]
# Decided before running anything. The other Bitext categories (accounts,
# orders, feedback and so on) have no clear match among the topics.
TOPIC_OF_CATEGORY = {
    "INVOICE": "billing or payment",
    "PAYMENT": "billing or payment",
    "REFUND": "billing or payment",
    "DELIVERY": "delivery or shipping",
    "SHIPPING": "delivery or shipping",
    "CONTACT": "customer service",
}
ENTAILMENT = 0


def load_examples() -> list[tuple[str, str]]:
    """Every request whose category maps to a topic, as (text, topic) pairs."""
    url = f"https://huggingface.co/datasets/{DATASET}/resolve/{REVISION}/{DATA_FILE}"
    with urllib.request.urlopen(url) as response:
        rows = csv.DictReader(io.TextIOWrapper(response, encoding="utf-8", newline=""))
        return [
            (row["instruction"], TOPIC_OF_CATEGORY[row["category"]])
            for row in rows
            if row["category"] in TOPIC_OF_CATEGORY
        ]


def pick_topic(session: ort.InferenceSession, tokenizer, text: str) -> str:
    """The topic whose claim the model finds most entailed by the text, as in the app."""
    input_names = {node.name for node in session.get_inputs()}
    entailment = []
    for topic in TOPICS:
        encoded = tokenizer(text, TEMPLATE.format(topic), truncation=True, return_tensors="np")
        feeds = {name: encoded[name].astype(np.int64) for name in input_names}
        entailment.append(session.run(None, feeds)[0][0][ENTAILMENT])
    return TOPICS[int(np.argmax(entailment))]


def evaluate(model_dir: Path) -> dict[str, object]:
    examples = load_examples()
    tokenizer = AutoTokenizer.from_pretrained(model_dir)
    session = ort.InferenceSession(
        str(model_dir / "onnx" / "model.onnx"), providers=["CPUExecutionProvider"]
    )

    asked = Counter(topic for _, topic in examples)
    right = Counter(
        topic for text, topic in examples if pick_topic(session, tokenizer, text) == topic
    )
    recall = {topic: round(right[topic] / asked[topic], 4) for topic in asked}
    return {
        "dataset": f"{DATASET}, revision {REVISION[:7]}",
        "examples": len(examples),
        "accuracy": round(sum(right.values()) / len(examples), 4),
        "macro_recall": round(sum(recall.values()) / len(recall), 4),
        "recall_by_topic": recall,
        "examples_by_topic": dict(asked),
        "template": TEMPLATE,
        "labels": TOPICS,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--model-dir", type=Path, default=MODEL_DIR)
    parser.add_argument(
        "--save", action="store_true", help="write the result to metrics.json beside the model"
    )
    args = parser.parse_args()

    report = json.dumps(evaluate(args.model_dir), indent=2)
    print(report)
    if args.save:
        (args.model_dir / "metrics.json").write_text(report + "\n")
