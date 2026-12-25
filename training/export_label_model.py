"""Halve the download of the zero shot model without changing its answers.

The model behind intent, topic and tone is MoritzLaurer's xtremedistil zero
shot classifier (MIT licence). It was trained and saved in 16 bit floats, but
its ONNX export stores every weight as 32 bits, so the 51 MB file carries no
more information than 25 MB would. Its 8 bit file is small but gives poor
labels.

This script stores the weights as 16 bit again and adds a Cast back to 32 bit
in front of each one. The runtime folds those casts when it loads the file, so
the maths still runs in 32 bit and the scores match the original export.

    python export_label_model.py
"""

import urllib.request
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
from onnx import TensorProto, helper, numpy_helper

REPO = "MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33"
REVISION = "c07f66d9cbf781191bee66edfe8ad7856f045781"
OUTPUT = Path(__file__).parent.parent / "frontend/public/models/labels"
TOKENIZER_FILES = ["config.json", "tokenizer.json", "tokenizer_config.json"]
VOCABULARY_SIZE = 30522


def download(filename: str) -> bytes:
    url = f"https://huggingface.co/{REPO}/resolve/{REVISION}/{filename}"
    with urllib.request.urlopen(url) as response:
        return response.read()


def store_weights_as_half(model: onnx.ModelProto) -> None:
    """Swap each 32 bit weight for a 16 bit copy followed by a Cast to 32 bit."""
    casts = []
    for weight in model.graph.initializer:
        if weight.data_type != TensorProto.FLOAT:
            continue
        values = numpy_helper.to_array(weight)
        half = values.astype(np.float16)
        if not np.array_equal(half.astype(np.float32), values):
            raise ValueError(f"{weight.name} does not survive the round trip to 16 bit")

        name = weight.name
        weight.CopyFrom(numpy_helper.from_array(half, name=f"{name}_half"))
        casts.append(helper.make_node("Cast", [weight.name], [name], to=TensorProto.FLOAT))

    # Nodes must come after the values they read, so the casts go first.
    nodes = casts + list(model.graph.node)
    del model.graph.node[:]
    model.graph.node.extend(nodes)


def check_against_original(original: bytes, converted: bytes) -> None:
    """Make sure both files give the same logits on random token sequences."""
    rng = np.random.default_rng(0)
    shape = (16, 48)
    inputs = {
        "input_ids": rng.integers(1000, VOCABULARY_SIZE, size=shape, dtype=np.int64),
        "attention_mask": np.ones(shape, dtype=np.int64),
        "token_type_ids": np.zeros(shape, dtype=np.int64),
    }
    expected = ort.InferenceSession(original).run(None, inputs)[0]
    actual = ort.InferenceSession(converted).run(None, inputs)[0]
    np.testing.assert_allclose(actual, expected, atol=1e-5)


def main() -> None:
    original = download("onnx/model.onnx")
    model = onnx.load_from_string(original)
    store_weights_as_half(model)
    onnx.checker.check_model(model)
    converted = model.SerializeToString()
    check_against_original(original, converted)

    (OUTPUT / "onnx").mkdir(parents=True, exist_ok=True)
    (OUTPUT / "onnx/model.onnx").write_bytes(converted)
    for filename in TOKENIZER_FILES:
        (OUTPUT / filename).write_bytes(download(filename))

    megabytes = len(converted) / 1_000_000
    print(f"Wrote {megabytes:.1f} MB (was {len(original) / 1_000_000:.1f} MB) to {OUTPUT}")


if __name__ == "__main__":
    main()
