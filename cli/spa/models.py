"""The small ONNX models the web app runs in the browser, loaded from the same files."""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

LABELS = ("positive", "neutral", "negative")
MAX_TOKENS = 512
NO_EMOTION = "neutral"

_USER = re.compile(r"@\w+")
_LINK = re.compile(r"https?://\S+")
# The bold, italic and script letters people paste into social posts.
_STYLED_LETTERS = re.compile(
    "[\U0001d400-\U0001d7ff\u2102\u210a-\u2113\u2115\u2119-\u211d"
    "\u2124\u2128\u212c\u212d\u212f-\u2131\u2133\u2134]"
)
_EMOJI = re.compile(
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55]"
    "[\U0001f000-\U0001faff\u2600-\u27bf\u2b50\u2b55\ufe0f\u200d]*"
)


def space_emoji(text: str) -> str:
    """Put spaces around emoji, because an unknown character hides the whole word it touches."""
    return _EMOJI.sub(lambda match: f" {match[0]} ", text)


def readable(text: str) -> str:
    """Rewrite the characters that would make the tokenizers give up on a whole word."""
    plain = _STYLED_LETTERS.sub(lambda match: unicodedata.normalize("NFKC", match[0]), text)
    return space_emoji(plain)


def normalise(text: str) -> str:
    """Mask user names and links the way the TweetEval training data does."""
    return readable(_LINK.sub("http", _USER.sub("@user", text)))


@dataclass(frozen=True)
class Emotion:
    label: str
    score: float


class _Encoder:
    """A tokenizer and an ONNX session that turn one text into model output.

    Texts go through one at a time on purpose. The 8 bit models pick their number
    ranges from the whole input, padding included, so a message scored in a batch
    would come out slightly different from the same message scored alone.
    """

    def __init__(self, model_dir: Path) -> None:
        self._tokenizer = Tokenizer.from_file(str(model_dir / "tokenizer.json"))
        # The files carry the shorter limits and fixed padding used in training.
        self._tokenizer.enable_truncation(max_length=MAX_TOKENS)
        self._tokenizer.no_padding()
        self._session = ort.InferenceSession(
            str(model_dir / "onnx" / "model_quantized.onnx"), providers=["CPUExecutionProvider"]
        )
        self._inputs = {node.name for node in self._session.get_inputs()}

    def run(self, text: str) -> np.ndarray:
        encoded = self._tokenizer.encode(text)
        arrays = {
            "input_ids": encoded.ids,
            "attention_mask": encoded.attention_mask,
            "token_type_ids": encoded.type_ids,
        }
        feeds = {
            name: np.array([values], dtype=np.int64)
            for name, values in arrays.items()
            if name in self._inputs
        }
        return self._session.run(None, feeds)[0][0]


class SentimentModel:
    def __init__(self, models_dir: Path) -> None:
        model_dir = models_dir / "sentiment"
        self._encoder = _Encoder(model_dir)
        id2label = json.loads((model_dir / "config.json").read_text())["id2label"]
        column = {label: int(index) for index, label in id2label.items()}
        self._columns = [column[label] for label in LABELS]
        calibration = json.loads((model_dir / "calibration.json").read_text())
        self._temperature: float = calibration["temperature"]

    def score(self, text: str) -> dict[str, float]:
        """Return the calibrated probability of each label."""
        logits = self._encoder.run(normalise(text))[self._columns] / self._temperature
        shifted = np.exp(logits - logits.max())
        probabilities = shifted / shifted.sum()
        return dict(zip(LABELS, map(float, probabilities), strict=True))


class Embedder:
    """MiniLM sentence embeddings, the vectors behind the emotions and the themes."""

    def __init__(self, models_dir: Path) -> None:
        self._encoder = _Encoder(models_dir / "embeddings")

    def embed(self, text: str) -> np.ndarray:
        """The mean of the token vectors, scaled to unit length."""
        pooled = self._encoder.run(readable(text)).mean(axis=0)
        return pooled / np.linalg.norm(pooled)


class EmotionHead:
    """28 logistic regressions over a sentence embedding."""

    def __init__(self, models_dir: Path) -> None:
        head = json.loads((models_dir / "emotions" / "head.json").read_text())
        self._labels: list[str] = head["labels"]
        self._thresholds = np.array(head["thresholds"])
        self._weights = np.array(head["weights"])
        self._biases = np.array(head["biases"])

    def clearest(self, embedding: np.ndarray) -> Emotion | None:
        """The strongest emotion that reaches its threshold and beats no emotion, if any does."""
        scores = 1 / (1 + np.exp(-(self._weights @ embedding + self._biases)))
        no_emotion = self._labels.index(NO_EMOTION)
        present = (scores >= self._thresholds) & (scores >= scores[no_emotion])
        present[no_emotion] = False
        if not present.any():
            return None
        best = int(np.where(present, scores, -1.0).argmax())
        return Emotion(self._labels[best], float(scores[best]))
