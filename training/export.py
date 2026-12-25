"""Export the fine tuned checkpoint to the 8 bit ONNX files the browser loads.

    python export.py --checkpoint checkpoint --out ../frontend/public/models/sentiment
"""
from __future__ import annotations

import argparse
import shutil
import tempfile
from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import AutoModelForSequenceClassification, AutoTokenizer

OPSET = 14
INPUT_NAMES = ["input_ids", "attention_mask", "token_type_ids"]
TOKENIZER_FILES = ["tokenizer.json", "tokenizer_config.json"]


def export_onnx(checkpoint: Path, target: Path) -> None:
    tokenizer = AutoTokenizer.from_pretrained(checkpoint)
    model = AutoModelForSequenceClassification.from_pretrained(checkpoint)
    model.eval()
    model.config.return_dict = False

    example = tokenizer("An example sentence", return_tensors="pt")
    dynamic = {0: "batch", 1: "sequence"}
    torch.onnx.export(
        model,
        tuple(example[name] for name in INPUT_NAMES),
        str(target),
        input_names=INPUT_NAMES,
        output_names=["logits"],
        dynamic_axes={**{name: dynamic for name in INPUT_NAMES}, "logits": {0: "batch"}},
        opset_version=OPSET,
        dynamo=False,
    )


def export(checkpoint: Path, out_dir: Path) -> None:
    (out_dir / "onnx").mkdir(parents=True, exist_ok=True)
    quantised = out_dir / "onnx" / "model_quantized.onnx"

    with tempfile.TemporaryDirectory() as scratch:
        full_precision = Path(scratch) / "model.onnx"
        export_onnx(checkpoint, full_precision)
        quantize_dynamic(str(full_precision), str(quantised), weight_type=QuantType.QInt8)

    for name in ["config.json", *TOKENIZER_FILES]:
        shutil.copy(checkpoint / name, out_dir / name)

    size_mb = quantised.stat().st_size / 1_000_000
    print(f"wrote {quantised} ({size_mb:.1f} MB)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--checkpoint", type=Path, default=Path("checkpoint"))
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    export(args.checkpoint, args.out)
