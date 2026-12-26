"""Train the check that tells English messages from the rest.

The sentiment model learned from English tweets, so its scores mean little for
other languages. This fits a logistic regression over the letter groups in a
message (one to three letters at a time, and whole words) and writes its weights
as JSON, so the app can run it in a few lines with nothing else to download.

English comes from Tatoeba and from tweets, so slang is not mistaken for another
language. The rest is 24 languages from Tatoeba (CC BY 2.0).

    python train_language_check.py --save
"""
from __future__ import annotations

import argparse
import bz2
import csv
import io
import json
import random
import re
import unicodedata
import urllib.request
from collections.abc import Iterable
from pathlib import Path

import numpy as np
from datasets import load_dataset
from scipy.sparse import csr_matrix, diags
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.linear_model import LogisticRegression

from common import DATASET, DATASET_CONFIG

TATOEBA = "https://downloads.tatoeba.org/exports/per_language/{0}/{0}_sentences.tsv.bz2"
OTHER_LANGUAGES = (
    "cat ces dan deu est fin fra hrv hun ind ita lit nld nob pol por ron slk spa swe swh tgl tur vie"
).split()
TEST_SET = "papluca/language-identification"
TEST_REVISION = "aa56583bf2bc52b0565770607d6fc3faebecf9e2"
COMMENTS_URL = (
    "https://raw.githubusercontent.com/google-research/google-research/"
    "b58316bfe718ba898b4a6f332624186b17140061/goemotions/data/test.tsv"
)
FRONTEND = Path(__file__).parent.parent / "frontend/src"
MODEL_FILE = FRONTEND / "analysis/english.json"
RESULTS_FILE = FRONTEND / "evals/english.json"

ENGLISH_SENTENCES = 25_000
ENGLISH_TWEETS = 25_000
OTHER_SENTENCES = 3_000
WEIGHTS_KEPT = 2_000
DECIMALS = 2
# Names and slang make a word or two impossible to call, so the app says nothing about them.
FEWEST_WORDS = 4
# The share of the held back English tweets that may be mistaken for another language.
MISTAKES_ALLOWED = 0.005

MASKED = re.compile(r"[@#]\w+|https?://\S+")
WORD = re.compile(r"[^\W\d_]+(?:'[^\W\d_]+)*")


def words(text: str) -> list[str]:
    return WORD.findall(MASKED.sub(" ", text).lower().replace("’", "'"))


def letter_groups(text: str) -> set[str]:
    """Every run of one to three letters, with a space for each end of a word, and the words."""
    groups = set()
    for word in words(text):
        padded = f" {word} "
        groups.add(padded)
        for size in (1, 2, 3):
            groups.update(padded[i : i + size] for i in range(len(padded) - size + 1))
    return groups


def sample_sentences(language: str, wanted: int) -> list[str]:
    with urllib.request.urlopen(TATOEBA.format(language)) as response:
        lines = bz2.decompress(response.read()).decode().splitlines()
    chosen = random.sample(lines, min(wanted, len(lines)))
    return [line.split("\t")[2] for line in chosen]


def to_unit_length(counts: csr_matrix) -> csr_matrix:
    lengths = np.sqrt(np.asarray(counts.sum(axis=1)).ravel())
    return csr_matrix(diags(1 / np.maximum(lengths, 1)) @ counts)


def fit(texts: list[str], is_english: list[bool]) -> dict:
    vectoriser = CountVectorizer(
        analyzer=letter_groups, min_df=20, binary=True, dtype=np.float32
    )
    counts = vectoriser.fit_transform(texts)
    everything = LogisticRegression(C=5, solver="liblinear")
    everything.fit(to_unit_length(counts), is_english)

    # A rare group can carry a large weight and still hardly ever matter.
    use = np.abs(everything.coef_[0]) * np.sqrt(np.asarray(counts.sum(axis=0)).ravel())
    kept = np.sort(np.argsort(-use)[:WEIGHTS_KEPT])
    model = LogisticRegression(C=5, solver="liblinear")
    model.fit(to_unit_length(counts[:, kept]), is_english)

    groups = vectoriser.get_feature_names_out()[kept]
    weights = np.round(model.coef_[0], DECIMALS).tolist()
    return {
        "bias": round(float(model.intercept_[0]), DECIMALS),
        "weights": dict(zip(groups, weights, strict=True)),
    }


def score(model: dict, text: str) -> float:
    """How English a text looks. The app does the same sum in frontend/src/analysis/english.ts."""
    known = [model["weights"][group] for group in letter_groups(text) if group in model["weights"]]
    return model["bias"] + sum(known) / max(1.0, len(known) ** 0.5)


def in_another_alphabet(text: str) -> bool:
    letters = [letter for letter in text if letter.isalpha()]
    others = sum(not unicodedata.name(letter, "").startswith("LATIN") for letter in letters)
    return others > len(letters) / 2


def long_enough(texts: Iterable[str]) -> list[str]:
    return [
        text for text in texts if in_another_alphabet(text) or len(words(text)) >= FEWEST_WORDS
    ]


def is_flagged(model: dict, text: str) -> bool:
    return in_another_alphabet(text) or score(model, text) < model["threshold"]


def download_rows(url: str, delimiter: str) -> list[list[str]]:
    with urllib.request.urlopen(url) as response:
        text = io.TextIOWrapper(response, encoding="utf-8", newline="")
        quoting = csv.QUOTE_NONE if delimiter == "\t" else csv.QUOTE_MINIMAL
        return list(csv.reader(text, delimiter=delimiter, quoting=quoting))


def evaluate(model: dict) -> dict:
    """How often it speaks up, on messages that played no part in training or in the threshold."""

    def flagged(texts: Iterable[str]) -> dict:
        read = long_enough(texts)
        count = sum(is_flagged(model, text) for text in read)
        return {"messages": len(read), "flagged": round(count / len(read), 4)}

    comments = [row[0] for row in download_rows(COMMENTS_URL, "\t")]
    url = f"https://huggingface.co/datasets/{TEST_SET}/resolve/{TEST_REVISION}/test.csv"
    by_language: dict[str, list[str]] = {}
    for language, text in download_rows(url, ",")[1:]:
        by_language.setdefault(language, []).append(text)
    return {
        "englishComments": flagged(comments),
        "englishReviews": flagged(by_language.pop("en")),
        "others": flagged(text for texts in by_language.values() for text in texts),
        "byLanguage": {name: flagged(texts) for name, texts in sorted(by_language.items())},
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save", action="store_true", help="write the weights for the app")
    save = parser.parse_args().save

    random.seed(0)
    tweets = load_dataset(DATASET, DATASET_CONFIG)
    english = sample_sentences("eng", ENGLISH_SENTENCES)
    english += random.sample(list(tweets["train"]["text"]), ENGLISH_TWEETS)
    others = [
        text for language in OTHER_LANGUAGES for text in sample_sentences(language, OTHER_SENTENCES)
    ]
    model = fit(english + others, [True] * len(english) + [False] * len(others))

    held_back = [score(model, text) for text in long_enough(tweets["test"]["text"])]
    model["threshold"] = round(float(np.quantile(held_back, MISTAKES_ALLOWED)), DECIMALS)
    result = evaluate(model)
    print(json.dumps(result, indent=2))
    if save:
        MODEL_FILE.write_text(json.dumps(model, indent=2, ensure_ascii=False) + "\n")
        RESULTS_FILE.write_text(json.dumps(result, indent=2) + "\n")


if __name__ == "__main__":
    main()
