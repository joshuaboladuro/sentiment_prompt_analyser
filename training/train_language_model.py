"""Train the small check that tells whether a message is in English.

The sentiment model only learned from English tweets, so the app has to notice
other languages. General language detectors take short, informal English for
something else far too often, so this answers one narrower question: a logistic
regression over words and groups of one to three letters, with weights that take
up 11 KB.

    python train_language_model.py --save
"""
from __future__ import annotations

import argparse
import base64
import csv
import gzip
import json
import random
import unicodedata
from collections import defaultdict
from pathlib import Path

import numpy as np
from datasets import load_dataset
from huggingface_hub import hf_hub_download, snapshot_download
from scipy.sparse import csr_matrix
from sklearn.linear_model import LogisticRegression

from common import DATASET, DATASET_CONFIG, normalise

PHRASES = "mteb/amazon_massive_intent"
PHRASES_REVISION = "940fd47a81eaa7f2cc7b129674d945d618ac38c2"
REVIEWS = "papluca/language-identification"
REVIEWS_REVISION = "aa56583bf2bc52b0565770607d6fc3faebecf9e2"
OUTPUT = Path(__file__).parent.parent / "frontend/public/models/language"

BUCKETS = 8192
LONGEST_GROUP = 3
MIN_WORDS = 4
TRAINING_PHRASES_PER_LANGUAGE = 3000
PIECE_WORDS = (4, 10)
# The share of short pieces of English validation tweets the check may wrongly question.
FALSE_ALARMS_ALLOWED = 0.005


def words_of(text: str) -> list[str]:
    """Lower case words, without user names, links or the words of a hashtag."""
    kept = [
        part
        for part in normalise(text).split()
        if part != "http" and not part.startswith(("@", "#"))
    ]
    text = unicodedata.normalize("NFC", " ".join(kept)).lower()
    return "".join(letter if letter.isalpha() else " " for letter in text).split()


def is_mostly_latin(words: list[str]) -> bool:
    letters = "".join(words)
    latin = sum(unicodedata.name(letter, "").startswith("LATIN") for letter in letters)
    return latin * 2 >= len(letters)


def bucket_of(group: str) -> int:
    """FNV-1a, because it takes one line in both Python and TypeScript."""
    code = 2166136261
    for letter in group:
        code = ((code ^ ord(letter)) * 16777619) & 0xFFFFFFFF
    return code % BUCKETS


def buckets_of(words: list[str]) -> list[int]:
    text = f" {' '.join(words)} "
    groups = [
        text[start : start + length]
        for length in range(1, LONGEST_GROUP + 1)
        for start in range(len(text) - length + 1)
    ]
    whole = [f" {word} " for word in words]
    return [bucket_of(group) for group in groups + whole]


def to_matrix(messages: list[list[str]]) -> csr_matrix:
    """One row per message, counting how many of its words and letter groups fall in each bucket.

    Dividing by the square root of the total keeps a long message from swamping a short one,
    while still letting more text count as more evidence.
    """
    rows, columns, counts = [], [], []
    for row, words in enumerate(messages):
        buckets = buckets_of(words)
        rows += [row] * len(buckets)
        columns += buckets
        counts += [len(buckets) ** -0.5] * len(buckets)
    return csr_matrix((counts, (rows, columns)), shape=(len(messages), BUCKETS))


def read_phrases(split: str) -> dict[str, list[str]]:
    """What people say to a voice assistant, translated by people into 51 languages."""
    folder = snapshot_download(
        PHRASES,
        repo_type="dataset",
        revision=PHRASES_REVISION,
        allow_patterns=f"{split}/*.json.gz",
        max_workers=2,
    )
    phrases = {}
    for path in sorted(Path(folder, split).glob("*.json.gz")):
        lines = gzip.decompress(path.read_bytes()).decode().splitlines()
        phrases[path.name.split(".")[0]] = [json.loads(line)["text"] for line in lines]
    return phrases


def read_reviews() -> dict[str, list[str]]:
    """Longer texts in twenty languages, mostly shop reviews. Only ever used for testing."""
    path = hf_hub_download(REVIEWS, "test.csv", repo_type="dataset", revision=REVIEWS_REVISION)
    reviews = defaultdict(list)
    with open(path, encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            reviews[row["labels"]].append(row["text"])
    return reviews


def read_tweets(split: str) -> list[str]:
    return load_dataset(DATASET, DATASET_CONFIG, split=split)["text"]


def long_enough(texts: list[str]) -> list[list[str]]:
    """The messages the app checks. One word in another alphabet is already plain to see."""
    messages = map(words_of, texts)
    return [words for words in messages if len(words) >= MIN_WORDS or not is_mostly_latin(words)]


def short_piece(words: list[str], rng: random.Random) -> list[str]:
    """A few words in a row, because short messages are where the check goes wrong."""
    length = rng.randint(*PIECE_WORDS)
    start = rng.randint(0, max(0, len(words) - length))
    return words[start : start + length]


def train(rng: random.Random) -> tuple[np.ndarray, float]:
    """The weight of each bucket and the bias, where above zero leans towards English."""
    phrases = read_phrases("train")
    tweets = [words_of(text) for text in read_tweets("train")]
    english = [words_of(text) for text in phrases.pop("en")]
    english += tweets + [short_piece(words, rng) for words in tweets]
    foreign = [
        words_of(text)
        for texts in phrases.values()
        for text in rng.sample(texts, TRAINING_PHRASES_PER_LANGUAGE)
    ]
    # Other alphabets are settled by counting letters, so the model never sees them.
    english, foreign = (
        [words for words in messages if words and is_mostly_latin(words)]
        for messages in (english, foreign)
    )
    labels = [True] * len(english) + [False] * len(foreign)
    model = LogisticRegression(C=20, max_iter=1000, class_weight="balanced")
    model.fit(to_matrix(english + foreign), labels)
    return model.coef_[0], float(model.intercept_[0])


def pack(weights: np.ndarray, bias: float) -> dict[str, object]:
    """Store each weight in one byte."""
    scale = float(np.abs(weights).max()) / 127
    small = np.round(weights / scale).astype(np.int8)
    return {
        "scale": round(scale, 6),
        "bias": round(bias, 4),
        "weights": base64.b64encode(small.tobytes()).decode(),
    }


def leanings(model: dict[str, object], messages: list[list[str]]) -> np.ndarray:
    """How far each message leans towards English. Other alphabets are as far from it as can be."""
    weights = np.frombuffer(base64.b64decode(model["weights"]), dtype=np.int8) * model["scale"]
    scores = to_matrix(messages) @ weights + model["bias"]
    return np.where([is_mostly_latin(words) for words in messages], scores, -np.inf)


def questioned(model: dict[str, object], messages: list[list[str]]) -> float:
    return round(float((leanings(model, messages) < model["threshold"]).mean()), 4)


def measure(model: dict[str, object]) -> dict[str, object]:
    """How often each set of texts gets the note, over the ones long enough to be checked."""
    tweets = long_enough(read_tweets("test"))
    sets = {"phrases": read_phrases("test"), "reviews": read_reviews()}
    report: dict[str, object] = {
        "tweets": {"texts": len(tweets), "questioned": questioned(model, tweets)}
    }
    for name, texts in sets.items():
        checked = {language: long_enough(list_of) for language, list_of in texts.items()}
        english = checked.pop("en")
        shares = {language: questioned(model, found) for language, found in checked.items()}
        report[name] = {
            "english": {"texts": len(english), "questioned": questioned(model, english)},
            "texts": sum(len(found) for found in checked.values()),
            "languages": len(checked),
            "caught": round(float(np.mean(list(shares.values()))), 4),
            "byLanguage": dict(sorted(shares.items(), key=lambda item: item[1])),
        }
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--save", action="store_true", help="write the model and its figures")
    args = parser.parse_args()

    rng = random.Random(0)
    model = pack(*train(rng))
    validation = leanings(
        model, [short_piece(words, rng) for words in long_enough(read_tweets("validation"))]
    )
    model["threshold"] = round(float(np.quantile(validation, FALSE_ALARMS_ALLOWED)), 4)
    metrics = measure(model)
    print(json.dumps(metrics, indent=2))
    if args.save:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        (OUTPUT / "model.json").write_text(json.dumps(model) + "\n")
        (OUTPUT / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")


if __name__ == "__main__":
    main()
