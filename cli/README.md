# Command line tool

Scores a file of messages for sentiment and emotion from a terminal, using the
same small model files the web app runs in the browser. Nothing is downloaded
and nothing leaves your machine.

## Install

You need Python 3.10 or newer. From the root of the repo:

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -e cli
```

That installs `onnxruntime`, `tokenizers` and `numpy`. There is no PyTorch to
install and no GPU needed.

## Use

```bash
spa examples/reviews.csv
```

```
30 messages scored

  positive     13   43.4%
  neutral      10   33.3%
  negative      7   23.3%

Clearest emotions: admiration 8, disappointment 1, gratitude 1

Most negative:
   94.3%  Stopped working after two days. Really disappointed.
   ...

Wrote examples/reviews.scored.csv
```

The results file has one row per message with the columns `text`, `label`,
`positive_percent`, `neutral_percent`, `negative_percent`, `emotion` and
`emotion_percent`, the same layout the Batch tab of the web app downloads. The
three percentages always add up to 100.0.

Add `--by` with a column header to split the results by it, with the largest
negative share first. The results file keeps that column beside the scores:

```bash
spa examples/reviews.csv --by product
```

```
By product

                    positive   neutral  negative
  headphones    10     50.0%     20.0%     30.0%
  kettle        10     30.0%     40.0%     30.0%
  backpack      10     50.0%     40.0%     10.0%
```

Add `--themes` to group the messages by meaning as well. The summary gains a
list of themes and the results file gains a `theme` column, blank for a message
that sits in no theme:

```bash
spa examples/reviews.csv --themes
```

```
Themes: 4, covering 13 of 30 messages

  Similar messages 1     4   13.3%
  Similar messages 2     3   10.0%
  lid                    3   10.0%
  colour                 3   10.0%
```

A theme is named with the words it uses more than the other messages do. When
no word stands out it is called "Similar messages", with a number if there is
more than one.

| Option | What it does |
| --- | --- |
| `spa messages.txt` | One message per line |
| `spa reviews.csv` | The CSV column headed text, message, review, comment, feedback, content, body or tweet, wherever it sits. With no such header, the first column, and every row counts. A date column beside the messages is carried into the results as a `date` column, for dates with the year first such as 2026-10-05 |
| `--column NAME` | Read the CSV column with this header instead |
| `--by NAME` | Split the summary and the report by the CSV column with this header, such as product or region, and keep that column in the results |
| `--format csv\|json` | Format for the results file. Default: `csv`. With `json`, the file holds one object per message with the same fields as the CSV, and text is written as it was, without the quote mark the CSV adds in front of text that starts like a spreadsheet formula |
| `-o PATH`, `--output PATH` | Where to write the results. Default: the input name with `.scored.csv`, or `.scored.json` with `--format json` |
| `--no-emotions` | Skip the emotion model |
| `--themes` | Group the messages by meaning and add a `theme` column |
| `--report FILE` | Also write the summary as a Markdown report: the split, the most common emotions, the five most negative and most positive messages, and the split and the themes when `--by` and `--themes` are given. [Here is one](../examples/reviews.report.md) for the example reviews |
| `--text "..."` | Score one message and print it, without writing a file |
| `--models DIR` | Folder holding the model files. Default: `frontend/public/models` in this repo, or the `SPA_MODELS` environment variable |

## How it matches the web app

- It loads the same ONNX files from `frontend/public/models`, so there is one copy of each model in the repo.
- User names and links are masked before scoring, and percentages are rounded with the same largest remainder rule.
- The scores are calibrated with the same temperature, read from `calibration.json` beside the model.
- A message that may not be in English gets the same warning, in the summary and the report. The check gives the same answer as the web app's.
- Messages are scored one at a time. An 8 bit model sets its number ranges from everything it is given at once, padding included, so the same message can score differently inside a batch than on its own.
- The emotion column holds the strongest of 28 emotions that reaches the threshold from the model card and scores above the label for no emotion. It is blank when none does.
- Themes use the same average linkage clustering, choice of how finely to split and naming as the Batch tab.
- The report has the same sections and wording as the one the Batch tab downloads, apart from the table over time, which only the web app writes.

8 bit arithmetic is not identical on every runtime, so a score here can differ
slightly from the one the browser shows for the same message. On the 45
messages in [`examples/`](../examples), every label matched Chromium's when I
last compared them. The sentiment percentages were within 1.0 point and the
emotion percentages within 3.3, and two messages had an emotion just over its
threshold on one side and just under it on the other.
The themes came out the same for every message.

## Tests

```bash
pip install -e "cli[dev]"
cd cli
ruff check .
pytest
```

The tests run the real model files, which takes about a second.
