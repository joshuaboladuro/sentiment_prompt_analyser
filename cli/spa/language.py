"""Whether a message is in English, the only language the sentiment model learned.

Has to split text up the same way as training/train_language_model.py, which
learned the weights, and frontend/src/analysis/language.ts.
"""

from __future__ import annotations

import base64
import json
import unicodedata
from pathlib import Path

import numpy as np

from .models import normalise

LONGEST_GROUP = 3
MIN_WORDS = 4


def _words_of(text: str) -> list[str]:
    """Lower case words, without user names, links or the words of a hashtag."""
    kept = [
        part
        for part in normalise(text).split()
        if part != "http" and not part.startswith(("@", "#"))
    ]
    text = unicodedata.normalize("NFC", " ".join(kept)).lower()
    return "".join(letter if letter.isalpha() else " " for letter in text).split()


def _is_mostly_latin(words: list[str]) -> bool:
    letters = "".join(words)
    latin = sum(unicodedata.name(letter, "").startswith("LATIN") for letter in letters)
    return latin * 2 >= len(letters)


class LanguageCheck:
    """A logistic regression over words and groups of up to three letters."""

    def __init__(self, models_dir: Path) -> None:
        model = json.loads((models_dir / "language" / "model.json").read_text())
        weights = np.frombuffer(base64.b64decode(model["weights"]), dtype=np.int8)
        self._weights = weights * model["scale"]
        self._bias: float = model["bias"]
        self._threshold: float = model["threshold"]

    def _bucket_of(self, group: str) -> int:
        """FNV-1a, the hash the weights were learned with."""
        code = 2166136261
        for letter in group:
            code = ((code ^ ord(letter)) * 16777619) & 0xFFFFFFFF
        return code % len(self._weights)

    def _leaning(self, words: list[str]) -> float:
        text = f" {' '.join(words)} "
        groups = [f" {word} " for word in words]
        groups += [
            text[start : start + length]
            for length in range(1, LONGEST_GROUP + 1)
            for start in range(len(text) - length + 1)
        ]
        total = sum(self._weights[self._bucket_of(group)] for group in groups)
        return total / len(groups) ** 0.5 + self._bias

    def looks_foreign(self, text: str) -> bool:
        words = _words_of(text)
        if not _is_mostly_latin(words):
            return True
        return len(words) >= MIN_WORDS and self._leaning(words) < self._threshold
