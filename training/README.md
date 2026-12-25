# Training the sentiment model

The app's default model is `sentence-transformers/all-MiniLM-L6-v2` fine tuned
on the [TweetEval](https://huggingface.co/datasets/cardiffnlp/tweet_eval)
sentiment task and shrunk to 8 bit weights, so it is small enough to download
to a phone and run in the browser. These scripts rebuild it from scratch.

```bash
cd training
python -m venv .venv
source .venv/bin/activate
pip install torch --index-url https://download.pytorch.org/whl/cpu
pip install -r requirements.txt

python train.py --out checkpoint
python export.py --checkpoint checkpoint --out ../frontend/public/models/sentiment
python evaluate.py --model-dir ../frontend/public/models/sentiment --save
```

Training needs no GPU. Expect roughly an hour on two CPU cores.

## What each step does

| Script | What it does |
| --- | --- |
| `train.py` | Fine tunes the whole model for 3 epochs on the 45,615 training tweets (batch 32, learning rate 1e-4 with 6% warm up, max length 96, seed 0) and keeps the epoch with the best macro recall on the validation split. |
| `export.py` | Exports the checkpoint to ONNX (opset 14), applies dynamic 8 bit quantisation and writes the folder layout Transformers.js expects. |
| `evaluate.py` | Scores the exported file on the 12,284 test tweets, one at a time as the app does, and with `--save` writes `metrics.json` beside the model. The app reads its accuracy figures from that file. |

User names are replaced with `@user` and links with `http` before training and
before scoring, the same masking TweetEval applies. The browser applies it too
(`frontend/src/analysis/normalise.ts`).

## Results

Scored on the TweetEval sentiment test split. Macro recall is the official
measure for this task.

| Model | Download | Accuracy | Macro recall |
| --- | --- | --- | --- |
| MiniLM-L6 fine tuned, 8 bit ONNX | 23.1 MB | 68.3% | 69.3% |

These are the figures in `frontend/public/models/sentiment/metrics.json`. A new
training run can differ slightly from them, because data order and weight
initialisation vary between library versions.

## The emotion head

Emotions come from a separate, much smaller model: 28 logistic regressions over
`all-MiniLM-L6-v2` sentence embeddings, published by
[SamLowe](https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx)
under the MIT licence. Nothing is trained here. `export_emotion_head.py`
downloads it at a pinned revision, writes the weights to
`frontend/public/models/emotions/head.json` and checks that the JSON gives the
same probabilities as the original file.

```bash
python export_emotion_head.py
```

## The label model

Intent, topic and tone come from a zero shot classifier,
[MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33](https://huggingface.co/MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33)
(MIT licence). Nothing is trained here either. The model was trained in 16 bit
floats, but its ONNX export stores them as 32 bit, which doubles the download
for no gain. `export_label_model.py` downloads it at a pinned revision, stores
the weights as 16 bit with a cast back to 32 bit in front of each one, and
checks that the logits match the original file.

```bash
python export_label_model.py
```

| File | Download |
| --- | --- |
| Original 32 bit export | 51.1 MB |
| 16 bit weights, cast on load | 25.6 MB |

### How often it picks the right topic

The model card has no accuracy for labels the model was not trained on, and the
seven topics in the app are labels of my own. `evaluate_labels.py` measures
them on the
[Bitext customer support dataset](https://huggingface.co/datasets/bitext/Bitext-customer-support-llm-chatbot-training-dataset),
which is public and was not part of the model's training data. It runs the same
ONNX file the browser loads, one request at a time, with all seven topics on
offer.

```bash
python evaluate_labels.py --save
```

Only three topics have a Bitext category that clearly means the same thing, so
the figure covers those three. I fixed the mapping before running anything:
INVOICE, PAYMENT and REFUND count as billing or payment, DELIVERY and SHIPPING
as delivery or shipping, and CONTACT as customer service.

| Topic | Requests | Picked correctly |
| --- | --- | --- |
| Billing or payment | 6,989 | 70.5% |
| Delivery or shipping | 3,964 | 75.7% |
| Customer service | 1,999 | 73.6% |
| All three | 12,952 | 72.5% (macro recall 73.2%) |

Guessing between seven topics would be right about 14% of the time. What this
does not show: the other four topics, intent and tone are not measured, and the
Bitext requests are short, generated support requests, so longer or messier
messages may do worse. The result is saved as
`frontend/public/models/labels/metrics.json` and the app reads its figure from
there.
