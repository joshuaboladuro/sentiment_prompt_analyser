"""Convert the GoEmotions linear head to the JSON file the browser loads.

The head is 28 logistic regressions over all-MiniLM-L6-v2 sentence embeddings,
published as ONNX by SamLowe (MIT licence). A linear layer is a few lines of
arithmetic, so the app reads the weights as JSON rather than starting a second
ONNX session for a 0.1 MB model.

    pip install onnx onnxruntime numpy
    python scripts/export_emotion_head.py
"""

import json
import urllib.request
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort

REPO = "SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx"
REVISION = "2cc4559b85bcaa7758cf2926805f2d954bcb37be"
OUTPUT = Path(__file__).parent.parent / "frontend/public/models/emotions/head.json"
EMBEDDING_SIZE = 384
DECIMALS = 5


def download(filename: str) -> bytes:
    url = f"https://huggingface.co/{REPO}/resolve/{REVISION}/{filename}"
    with urllib.request.urlopen(url) as response:
        return response.read()


def read_classifiers(model: onnx.ModelProto) -> dict[str, tuple[np.ndarray, float]]:
    """Return the weights and bias of the positive class for each label."""
    classifiers = {}
    for node in model.graph.node:
        if node.op_type != "LinearClassifier":
            continue
        label = node.output[0].removeprefix("label_")
        attributes = {attribute.name: attribute for attribute in node.attribute}
        # Each binary classifier stores the negative class first, then the positive class.
        weights = np.array(attributes["coefficients"].floats).reshape(2, EMBEDDING_SIZE)[1]
        bias = attributes["intercepts"].floats[1]
        classifiers[label] = (weights, bias)
    return classifiers


def check_against_onnx(model_bytes: bytes, head: dict) -> None:
    """Make sure the rounded weights give the same probabilities as the original model."""
    rng = np.random.default_rng(0)
    embeddings = rng.normal(size=(64, EMBEDDING_SIZE)).astype(np.float32)
    embeddings /= np.linalg.norm(embeddings, axis=1, keepdims=True)

    session = ort.InferenceSession(model_bytes)
    names = [output.name for output in session.get_outputs()]
    expected = dict(zip(names, session.run(names, {"logits": embeddings})))

    logits = embeddings @ np.array(head["weights"]).T + np.array(head["biases"])
    probabilities = 1 / (1 + np.exp(-logits))
    for index, label in enumerate(head["labels"]):
        np.testing.assert_allclose(probabilities[:, index], expected[label][:, 1], atol=1e-4)


def main() -> None:
    model_bytes = download("model.onnx")
    thresholds = json.loads(download("thresholds.json"))
    classifiers = read_classifiers(onnx.load_from_string(model_bytes))

    labels = list(thresholds)
    head = {
        "labels": labels,
        "thresholds": [thresholds[label] for label in labels],
        "biases": [round(float(classifiers[label][1]), DECIMALS) for label in labels],
        "weights": [np.round(classifiers[label][0], DECIMALS).tolist() for label in labels],
    }
    check_against_onnx(model_bytes, head)

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(head, separators=(",", ":")) + "\n")
    print(f"Wrote {len(labels)} labels to {OUTPUT}")


if __name__ == "__main__":
    main()
