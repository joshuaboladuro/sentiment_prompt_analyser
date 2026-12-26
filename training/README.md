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
python calibrate.py --model-dir ../frontend/public/models/sentiment --save
```

Training needs no GPU. Expect roughly an hour on two CPU cores.

## What each step does

| Script | What it does |
| --- | --- |
| `train.py` | Fine tunes the whole model for 3 epochs on the 45,615 training tweets (batch 32, learning rate 1e-4 with 6% warm up, max length 96, seed 0) and keeps the epoch with the best macro recall on the validation split. |
| `export.py` | Exports the checkpoint to ONNX (opset 14), applies dynamic 8 bit quantisation and writes the folder layout Transformers.js expects. |
| `evaluate.py` | Scores the exported file on the 12,284 test tweets, one at a time as the app does, and with `--save` writes `metrics.json` beside the model. The app reads its accuracy figures from that file. |
| `calibrate.py` | Fits one temperature on the 2,000 validation tweets, checks it on the test tweets and with `--save` writes `calibration.json` beside the model. The app and the command line tool divide by that temperature, and the app draws its confidence chart from the same file. |

User names are replaced with `@user` and links with `http` before training and
before scoring, the same masking TweetEval applies. Emoji get a space on each side,
because the tokenizer drops any word that touches one, and styled letters such as
𝗯𝗼𝗹𝗱 become plain ones. The browser does all of this too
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

### How far to trust a percentage

The test tweets are grouped by the model's top score. "Claimed" is the average
top score in the group and "right" is how often that label was correct.

| Top score | Tweets | Claimed | Right |
| --- | --- | --- | --- |
| 90% or more | 1,697 | 92.4% | 91.9% |
| 80 to 90% | 3,037 | 85.4% | 79.4% |
| 70 to 80% | 2,202 | 75.2% | 68.4% |
| 60 to 70% | 2,183 | 65.0% | 60.0% |
| 50 to 60% | 2,198 | 55.0% | 53.0% |
| Under 50% | 967 | 45.9% | 45.6% |

The average gap, weighted by group size, is 4.0 points. It was 13.9 points
before calibration, when 5,517 tweets were scored at 90% or more and 82.1% of
those were right. The temperature is 1.68, and because it divides every label's
logit by the same number, accuracy and macro recall stay exactly as above.

### The model behind the API

`evaluate_api.py` puts the larger model that the [HTTP API](../backend) runs
through the same tweets and the same calibration check, and writes
`api_metrics.json`.

```bash
pip install -r ../backend/requirements.txt
python evaluate_api.py --save
```

| Model | Download | Accuracy | Macro recall | Average gap | Temperature |
| --- | --- | --- | --- | --- | --- |
| MiniLM-L6 fine tuned, in the browser | 23.1 MB | 68.3% | 69.3% | 13.9 points, 4.0 after calibration | 1.68 |
| twitter-roberta-base-sentiment-latest, in the API | About 500 MB | 72.2% | 73.5% | 4.1 points, 4.0 after calibration | 1.01 |

The larger model is not too sure of itself the way the small one was. A
temperature of 1.01 changes next to nothing, so the API returns its scores as
they come. The script takes about a quarter of an hour on two CPU cores.

## The language check

The sentiment scores only mean something for English, so the app has a small model
that warns when a message is probably in another language: a logistic regression
over words and groups of up to three letters, stored as 8,192 one byte weights.

```bash
python train_language_model.py --save
python evaluate_languages.py --save
```

| Script | What it does |
| --- | --- |
| `train_language_model.py` | Trains on English tweets from TweetEval and on phrases in 51 languages from [MASSIVE](https://huggingface.co/datasets/mteb/amazon_massive_intent), sets the threshold on the validation tweets, tests it, and writes `model.json` and `metrics.json` to `frontend/public/models/language`. Takes about two minutes. |
| `evaluate_languages.py` | Scores tweets in eight languages with the sentiment model, to show how much worse it does outside English, and writes `sentiment.json` beside them. |

`frontend/src/analysis/language.ts` and `cli/spa/language.py` split text up the
same way, so a change to one has to be made in all three. The results are in
[`docs/evaluations.md`](../docs/evaluations.md#does-it-notice-when-a-message-is-not-in-english).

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
does not show: the other four topics are not measured (intent and tone have
[their own tests](../docs/evaluations.md#does-it-see-what-a-message-is-for)), and the
Bitext requests are short, generated support requests, so longer or messier
messages may do worse. The result is saved as
`frontend/public/models/labels/metrics.json` and the app reads its figure from
there.
