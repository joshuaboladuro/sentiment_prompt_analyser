"""Fine tune all-MiniLM-L6-v2 on the TweetEval sentiment training split.

Keeps the epoch with the best macro recall on the validation split, which is
the official TweetEval measure for this task.

    python train.py --out checkpoint
"""
from __future__ import annotations

import argparse
from pathlib import Path

import torch
from datasets import load_dataset
from sklearn.metrics import recall_score
from torch.utils.data import DataLoader
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    DataCollatorWithPadding,
    get_linear_schedule_with_warmup,
)

from common import BASE_MODEL, DATASET, DATASET_CONFIG, LABELS, MAX_LENGTH, normalise

EPOCHS = 3
BATCH_SIZE = 32
LEARNING_RATE = 1e-4
WARMUP_FRACTION = 0.06
SEED = 0


def build_loader(split, tokenizer, shuffle: bool) -> DataLoader:
    def encode(batch: dict) -> dict:
        texts = [normalise(text) for text in batch["text"]]
        return tokenizer(texts, truncation=True, max_length=MAX_LENGTH)

    encoded = split.map(encode, batched=True, remove_columns=["text"])
    return DataLoader(
        encoded,
        batch_size=BATCH_SIZE,
        shuffle=shuffle,
        collate_fn=DataCollatorWithPadding(tokenizer),
    )


@torch.no_grad()
def macro_recall(model, loader: DataLoader) -> float:
    model.eval()
    predicted: list[int] = []
    actual: list[int] = []
    for batch in loader:
        labels = batch.pop("labels")
        predicted += model(**batch).logits.argmax(dim=-1).tolist()
        actual += labels.tolist()
    return recall_score(actual, predicted, average="macro")


def train(out_dir: Path) -> None:
    torch.manual_seed(SEED)
    data = load_dataset(DATASET, DATASET_CONFIG)
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL)
    model = AutoModelForSequenceClassification.from_pretrained(
        BASE_MODEL,
        num_labels=len(LABELS),
        id2label=dict(enumerate(LABELS)),
        label2id={label: index for index, label in enumerate(LABELS)},
    )

    train_loader = build_loader(data["train"], tokenizer, shuffle=True)
    validation_loader = build_loader(data["validation"], tokenizer, shuffle=False)

    total_steps = EPOCHS * len(train_loader)
    optimiser = torch.optim.AdamW(model.parameters(), lr=LEARNING_RATE)
    schedule = get_linear_schedule_with_warmup(
        optimiser, int(WARMUP_FRACTION * total_steps), total_steps
    )

    best = 0.0
    for epoch in range(1, EPOCHS + 1):
        model.train()
        for step, batch in enumerate(train_loader, start=1):
            loss = model(**batch).loss
            loss.backward()
            optimiser.step()
            schedule.step()
            optimiser.zero_grad()
            if step % 200 == 0:
                progress = f"epoch {epoch} step {step}/{len(train_loader)}"
                print(f"{progress} loss {loss.item():.4f}", flush=True)

        score = macro_recall(model, validation_loader)
        print(f"epoch {epoch} validation macro recall {score:.4f}", flush=True)
        if score > best:
            best = score
            model.save_pretrained(out_dir)
            tokenizer.save_pretrained(out_dir)

    print(f"best validation macro recall {best:.4f}, saved to {out_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--out", type=Path, default=Path("checkpoint"))
    train(parser.parse_args().out)
