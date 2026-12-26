# Sentiment Prompt Analyser

[![Live app](https://img.shields.io/badge/Live_app-sentiment.joshuaboladuro.com-1fa971)](https://sentiment.joshuaboladuro.com)
[![CI](https://github.com/joshuaboladuro/sentiment_prompt_analyser/actions/workflows/ci.yml/badge.svg)](https://github.com/joshuaboladuro/sentiment_prompt_analyser/actions/workflows/ci.yml)

A project about language semantics: what words mean, what they leave unsaid, and
how much of that small and large models pick up.

Type a message and see how positive, neutral and negative it reads, with exact
percentages for all three, which words drove the score and how each sentence
scored. A small open model does the work inside your browser, so there is no
server to wait for and scoring never sends your text anywhere.

Then open the Model lab, add your own reviews, notes or documents, and race open
and closed language models on the same question to see which one reads your text
best, how fast, and for how much.

**Try it: https://sentiment.joshuaboladuro.com**

Built with React 19, Next.js 16, TypeScript, Tailwind CSS 4, Transformers.js,
Postgres with pgvector in the browser, and FastAPI.

[![Typing a message and watching it being scored, then the face following the pointer, each share being picked out on the ring and the words lifting as they are pointed at](docs/screenshots/demo.gif)](https://sentiment.joshuaboladuro.com)

## What it does

- **Exact scores.** Positive, neutral and negative to one decimal place, always adding up to 100.0%.
- **Percentages you can check.** The scores are calibrated, and "How accurate is it?" at the foot of the page shows how often the model was right at each level of confidence on 12,284 public test tweets.
- **Live.** Scores update as you type.
- **In short.** A line or two in plain words above the detail: how it reads, the clearest emotion, and the best fit for intent, topic and tone. It only repeats figures already on the page, names two labels when neither leads by ten points, and has a button to copy it.
- **Word impact.** Each word is removed in turn and the text is scored again, so you can see which words pushed the result and by how many points. A point is a change in positive minus negative, so one word can move it by up to 200. Pick any word to see all three scores without it.
- **Sentence by sentence.** Longer messages are broken down so mixed feedback is easy to read. When one sentence reads positive and another negative, a note says so, because a single overall label would hide it.
- **Emotions.** The strongest of 28 emotions for each message, from a GoEmotions classifier head on MiniLM sentence embeddings. It names one only when that beats the score for no emotion. The note beside the heading says how often people [agreed with the one it names](#do-people-see-the-same-emotion).
- **Intent, topic and tone.** A zero shot model reads what a message is doing, what it is about and how it sounds, sharing 100.0% between the labels of each group. You can type your own labels too. It only downloads when you ask for it. On 12,952 public customer support requests it picked the right topic 72.5% of the time with all seven on offer, measured by [`training/evaluate_labels.py`](training/README.md#how-often-it-picks-the-right-topic). Intent and tone are not measured yet.
- **Compare.** Put two versions of a message side by side and see the change in points for each label, the words that were taken out and put in, and how much of the meaning the rewrite kept, as cosine similarity between the two sentence embeddings.
- **Batch mode.** Paste up to 1,000 lines or upload a CSV, which is read from its text, message, review or comment column wherever that sits. Get the split by label, filter the table to one label, sort it by any score and download the results as a CSV. A run shows its progress and can be stopped part way, keeping what was scored. A long batch starts with ten messages on show, so the charts under the table stay within reach.
- **Report.** Download or copy a scored batch as a Markdown write up: the split, the most common emotions, the five most negative and most positive messages with their scores, and the split by column, the themes and the table over time when the batch has them. It only repeats figures the page already shows.
- **Over time.** When an uploaded CSV has a date column beside the messages, the batch gets a chart with a bar per day, week or month: its height is how many messages arrived and its colours how they read, with the period that had the largest negative share named underneath. Dates need the year first, like 2026-10-05, because 04/05/2026 is a different day depending on the country. The downloaded CSV keeps each message's date in a date column.
- **Split by any column.** When an uploaded CSV has a column that sorts the messages into groups, such as product, region or star rating, the batch is split by it, with the largest negative share first. A menu switches between columns when there are several. Columns with an id, free text or more than twenty values are left out. The downloaded CSV keeps the grouping columns beside the scores, ready for a pivot table.
- **Themes.** Group the messages in a batch by meaning, with average linkage clustering over their embeddings. Each theme shows its size, the words that set it apart, its most typical message and its own sentiment split. A map under the themes places every message by meaning, coloured by sentiment, using the two principal components of the embeddings and stating how much of the spread they keep. Once grouped, the downloaded CSV gains a theme column. The grouping runs in the web worker with the models, so a thousand messages do not freeze the page.
- **Search by meaning.** Paste a set of messages and find the ones closest to a description, using embeddings made in your browser. Each result shows its cosine similarity and its own sentiment, and a summary counts the messages close to the search and splits them by label, with the line for what counts as close yours to move.
- **Model lab.** Add text to a library, ask a question, and up to three models answer it side by side from the same passages. Each answer shows its time, what a thousand like it would cost, and how many of its sentences are backed by the passages, with the ones that are not listed for you to check. Under the answers, each passage says which models cited it. Pick the best one and a table builds up of how each model does on your own text. Eight of the models have open weights and three are closed, for comparison.
- **RAG with a real vector database.** The library lives in Postgres with pgvector, compiled to WebAssembly and running inside your browser. Each passage is stored with a 384 number vector of its meaning, and a question is matched by meaning through an HNSW index and by its words through full text search, with the two rankings added up. It is still there when you come back, and it never leaves your device as a whole: only the few passages a question needs are sent to a model.
- **Memory.** An answer you keep is remembered with the meaning of its question, so a similar question later starts from it. You can see and forget each one.
- **A language study.** Twenty models, thirteen of them with open weights, answered the same 64 questions about sarcasm, idioms, what a word refers to and what is left unsaid. See every score by skill, with time and cost, then try the questions yourself.
- **Chat with tools.** Ask in plain English for an explanation, a rewrite or a summary, and pick the model that answers. It chooses which tools to run, the tools run on the small models in your browser, and every step is shown with its numbers, with scores drawn as bars. A rewrite is scored beside the original in one step, with how much of the meaning it kept, and one that reads worse gets another try. If an answer holds a score or percentage that no step measured, a note under it says so. It can also search the messages loaded in Search, your library and the answers you kept. With nothing loaded yet, the two examples about messages load made up reviews first. When the daily allowance is used, a Measure without AI button runs the same tools on the text you put in quotes, with nothing sent anywhere.
- **Share links.** A link to a result carries the text after the `#`, which browsers never send to a server.
- **History and dark mode.** Recent results are kept in your browser only, and the theme is remembered.
- **It moves with you.** The face watches the pointer and reacts when you click it. Point at a share to pick it out on the ring and see how that reading would look, or at a word to find its row below. It all stays still when the device asks for less motion.
- **Keyboard and screen reader friendly.** Tabs move with the arrow keys, every control shows its focus, text contrast is checked against WCAG AA in both themes, and motion is cut back when the device asks for that.
- **Private by design.** No account, no API key, no tracking of what you type. Only the Chat and Model lab tabs send text to a server, and this app stores none of it there.
- **From the command line.** `spa reviews.csv` scores a file of messages with the same model files and writes a CSV, with no PyTorch to install. Add `--by product` to split the results by a column and `--themes` to group them by meaning. `--report report.md` writes the same kind of report the Batch tab downloads. [`examples/reviews.report.md`](examples/reviews.report.md) is one it wrote for the example reviews.
- **An HTTP API too.** A FastAPI backend serves a larger model for anyone who wants scores from code.

One message with its scores and emotions:

![One message scored as positive, neutral and negative and summed up in plain words, with the words that drove the score and each sentence beside it](docs/screenshots/one-message.png)

The chat asked for a more positive rewrite, with both versions measured in one step:

![A chat request, the step that draws the original at 57.3% negative and the rewrite at 75.5% positive, and the answer quoting both](docs/screenshots/chat.png)

One question put to two open models and a closed one in the Model lab, with the passages they were given:

![Three answers side by side with their time, cost and how many sentences are backed, above the passages and which models cited each one](docs/screenshots/model-lab.png)

Batch mode on the made up example reviews, and the themes found in them:

![A ring with the split by label, the most common emotions and the first ten rows of the table of scored messages](docs/screenshots/batch.png)

![Five themes, each with its size, typical message and sentiment split, above a map of the messages with one theme picked out](docs/screenshots/themes.png)

The same example reviews over time, with their made up dates:

![Six weekly bars, each as tall as the number of messages that week and split into positive, neutral and negative, with the week that had the largest negative share named underneath](docs/screenshots/over-time.png)

Two versions of the same feedback in Compare, and a search by meaning over the made up example messages:

![A blunt and a kind version side by side, with the change in points for each label, the words taken out and put in, and how much of the meaning was kept](docs/screenshots/compare.png)

![A search for billing problem that counts three close messages, all negative, above the five closest results with their similarity and sentiment](docs/screenshots/search.png)

## How it works

```mermaid
flowchart LR
  V["Your browser"] --> UI["Next.js app"]
  UI --> W["Web worker<br/>Transformers.js"]
  W --> M["Sentiment<br/>fine tuned MiniLM, 23.1 MB"]
  W --> E["Emotions and search<br/>MiniLM embeddings, 23.0 MB"]
  W -.->|"on request"| L["Intent, topic and tone<br/>zero shot xtremedistil, 25.6 MB"]
  UI --> DB["Postgres with pgvector<br/>PGlite, saved in the browser"]
  UI -.->|"Chat and Model lab"| R["/api/agent and /api/answer<br/>limits and daily cap"]
  R --> CL["Any model provider<br/>open and closed models"]
  API["FastAPI backend<br/>twitter-roberta-base"] -.->|"optional, for use from code"| C["Your scripts"]
```

The page starts a web worker as soon as it opens. The worker downloads the
sentiment model first, then the embedding model (the browser caches both after
that), and scores text on request. The zero shot model is only fetched when a
visitor asks for intent, topic and tone. Typing never blocks because the models
run off the main thread, and the app itself is a static site. When the text
changes, the page tells the worker to drop what it was still scoring for the
old text, so editing a long message does not queue up work nobody will see.

A model that fails to download is tried twice more on its own. If it still
fails, the page says so and offers another try, which starts a new worker and
keeps the text already typed.

## The model

The default model is `sentence-transformers/all-MiniLM-L6-v2` fine tuned on the
[TweetEval](https://huggingface.co/datasets/cardiffnlp/tweet_eval) sentiment
task and quantised to 8 bit weights.

| Model | Download | Accuracy | Macro recall |
| --- | --- | --- | --- |
| MiniLM-L6 fine tuned, 8 bit ONNX | 23.1 MB | 68.3% | 69.3% |

Measured on the TweetEval sentiment test split with the same file the browser
loads, one tweet at a time, which is how the app scores. Macro recall is the
official measure for the task. The scripts in
[`training/`](training) rebuild and score the model from scratch.

Most of its mistakes involve a neutral tweet. It took positive for negative, or
the other way round, in 190 of the 12,284, which is 1.5%.

| People said | Read as positive | Read as neutral | Read as negative |
| --- | --- | --- | --- |
| Positive | 69.9% | 26.9% | 3.2% |
| Neutral | 14.6% | 63.8% | 21.6% |
| Negative | 2.9% | 23.0% | 74.1% |

On its own the model is too sure of itself: when it claimed 90% or more, it was
right 82.0% of the time. One number, a temperature of 1.68 fitted on the
separate validation split, evens that out without changing any label.

| Top score | Right, model on its own | Right, calibrated |
| --- | --- | --- |
| 90% or more | 82.0% | 91.6% |
| 80 to 90% | 65.9% | 79.5% |
| 70 to 80% | 58.7% | 68.0% |
| 60 to 70% | 51.8% | 60.1% |
| 50 to 60% | 50.1% | 53.2% |
| Under 50% | 44.6% | 45.6% |

Weighted by how many tweets fall in each row, the gap between what the model
claimed and how often it was right fell from 13.9 points to 4.1 on the test
split. It still claims a little too much between 60% and 90%. The HTTP API uses
a different model, and its scores are not calibrated.

![The model figures with a bar for each level of confidence showing how often the label was right, beside a line for what the model claimed](docs/screenshots/confidence.png)

It was trained on English tweets, so it is at its best on short, informal
English and can miss sarcasm. Scores for other languages are not reliable: an
angry message in French, "C'est vraiment nul, je ne reviendrai jamais.", comes
out 91.5% neutral.

## Evaluations

Every number the app shows about itself comes from a test in this repo. Open
"How accurate is it?" at the foot of the page to see them all.

![Six figures side by side, with the sentiment one picked and a table under it of what the model said for each label people gave](docs/screenshots/evals.png)

| What is tested | How | Result |
| --- | --- | --- |
| Sentiment | 12,284 public test tweets the model never saw | 68.3% accuracy, 69.3% macro recall |
| Honest percentages | Claimed confidence against how often it was right, on the same tweets | Average gap cut from 13.9 points to 4.1 |
| Emotions | 5,427 public comments labelled by people | The emotion it names matched theirs 61.4% of the time ([details](#do-people-see-the-same-emotion)) |
| Topic | 12,952 public customer support requests, seven topics | 72.5% right |
| Language understanding | 64 questions on eight skills, put to 20 open and closed models | [The language study](#the-language-study) |
| Finding the right passage | 5,928 public questions about 35 documents, one document in the library at a time | A passage with the answer in the first five for 94.7% ([details](#does-the-library-find-the-right-passage)) |
| Spotting a made up sentence | 5,552 sentences from 875 answers, marked by people | 56.2% of the made up ones flagged, and 13.6% of the sound ones ([details](#does-the-backed-count-notice-a-made-up-sentence)) |
| Answers from your text | Each sentence of a Model lab answer against the passages it was given | Shown on every answer |
| Made up citations | Citations to a passage that was never given | Pointed out on the answer |
| Rewrites | The rewrite scored beside the original, with how much meaning it kept | Shown on every rewrite |
| Made up scores | Any score in a chat answer that no step measured | Gets a note under it |

The first seven can be repeated from [`training/`](training), `npm run study`
and the `npm run eval:` scripts named below. The rest run live on each answer.

### Do people see the same emotion?

The page names the strongest emotion that reaches its threshold and beats the
score for no emotion. This checks that one word against people, on the 5,427 test
comments of
[GoEmotions](https://github.com/google-research/google-research/tree/master/goemotions)
(CC BY 4.0), which come from Reddit and carry one or more of 28 labels each. It
runs the app's own code on the model files the browser loads.

| Rule for naming an emotion | Comments given one | People had picked the same | Right one named, where people saw any |
| --- | --- | --- | --- |
| Reaches its threshold, as the app used to do it | 3,365 | 47.4% | 41.7% |
| Also beats no emotion, as it does now | 2,020 | 61.4% | 32.5% |

The thresholds come from the model card, and on their own they let through
emotions the model itself finds less likely than none. Leaving those out makes a
named emotion more often right. The cost is in the last column: it misses more.

| Agreed most | | Agreed least | |
| --- | --- | --- | --- |
| Gratitude | 89.7% | Annoyance | 38.3% |
| Love | 78.1% | Curiosity | 44.2% |
| Amusement | 75.7% | Approval | 44.4% |
| Disgust | 62.9% | Remorse | 49.0% |

So thanks and laughter can be trusted far more than annoyance. The second table
leaves out emotions it named fewer than 50 times. Macro F1 over all 28 counts a
miss as much as a mistake, so it falls from 0.384 to 0.348 with the new rule. The
[model card](https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx)
gives 0.397. The people who labelled the comments often disagreed with each other
too, so nothing could score 100% here.

```bash
cd frontend
npm run eval:emotions
```

### Does the library find the right passage?

An answer can only be as good as the passages it is given, so this measures the
search on its own, with no language model involved. The questions are the 5,928
answerable ones in the development set of
[SQuAD 2.0](https://rajpurkar.github.io/SQuAD-explorer/) (CC BY-SA 4.0), about 35
Wikipedia articles. The script splits, embeds and stores each article with the
same code and model the app uses. A result counts as right when it comes from
the question's own paragraph and holds one of the listed answers.

| One document in the library | Came first | In the first 3 | In the first 5 | Mean reciprocal rank |
| --- | --- | --- | --- | --- |
| Meaning alone | 69.0% | 85.4% | 90.5% | 0.782 |
| Meaning and words | 77.4% | 91.6% | 94.7% | 0.850 |

| 28 documents, 1,973 passages, 4,449 questions | Came first | In the first 3 | In the first 5 | Mean reciprocal rank |
| --- | --- | --- | --- | --- |
| Meaning alone | 66.2% | 81.9% | 87.0% | 0.752 |
| Meaning and words | 75.1% | 89.0% | 92.7% | 0.827 |

The library used to search by meaning alone. This test showed it missing
passages that share an exact name or number with the question, so the search
now adds a second ranking by shared words. The two are combined with reciprocal
rank fusion at its usual setting of 60, which I did not tune on these questions.

How far to trust it: people wrote these questions while looking at the passage,
so they share more words with it than a real question might, and that favours
word search. The embedding model saw other SQuAD questions in its training,
though not this set. The larger library uses an approximate index, so its
figures move by about 0.1 points between runs.

```bash
cd frontend
npm run eval:retrieval
```

### Does the backed count notice a made up sentence?

Beside each answer the Model lab counts how many sentences the passages back.
This checks that count against people. [RAGTruth](https://github.com/ParticleMedia/RAGTruth)
(MIT) holds answers that six language models wrote from three passages each,
with every made up stretch marked by hand. The script takes the 875 test answers
to questions, splits them as the app does, and calls a sentence made up when any
part of it was marked.

| 5,552 sentences, 365 made up | Made up, flagged | Sound, flagged | Made up when flagged |
| --- | --- | --- | --- |
| Closeness in meaning, at 0.5 | 32.1% | 19.7% | 10.3% |
| Shared words, at half, and no new numbers | 56.2% | 13.6% | 22.5% |

The lab used to flag a sentence when its embedding was not close to any passage.
This test showed that was only a little better than guessing: an invented detail
about the right subject still sits close in meaning. The lab now flags a sentence
when under half of its words are in the passages, whatever their endings, or when
it gives a number they do not. That catches more made up sentences with fewer
false alarms. Words about the passages themselves, such as "based on the
information given", are left out of the count. It also leaves out the
bare list numbers it used to count as sentences.

An earlier version asked for half of the words in one single passage. It caught
more, 73.2%, but it also flagged 28.4% of the sound sentences. On short reviews it was worse still, because
a good answer there sums up several of them at once, so I gave up some catches for
fewer needless flags.

How far to trust it: a flag is a reason to look, not a verdict. Most flagged
sentences are sound, because made up ones are rare and a good paraphrase uses
its own words. A sentence can also use the right words and get the facts wrong.
I settled on this way of counting from the other split of the dataset, where the
test answers do not appear, and from real answers in the app. The models are all
from 2023, and newer ones may slip in other ways.

```bash
cd frontend
npm run eval:backed
```

## The language study

The rest of the app reads tone from words. The Study tab asks how well language
models do with the parts of meaning that are not in the words. It puts 64
short multiple choice questions, eight for each of eight skills, to twenty
models. They were asked on 26 December 2026.

![A table of twenty models by score, with the misses shaded under each of the eight skills, and the time and cost of each model](docs/screenshots/study.png)

What stood out:

- **Sarcasm was hardest.** Ten of the twenty models read "Great service as always from the 8:15, only cancelled twice this week" as something other than a complaint about an unreliable train.
- **Open weights can keep up.** Ten models got all 64 right and four of them have open weights: Llama 3.3 70B, Qwen4 35B, Muse Glimmer 1.5 and DeepSeek V4.1 Flash.
- **New small models are close behind.** Mistral 5 Nano and Gemma 4 26B each missed one question, the same one that caught Claude Haiku 5.5.
- **The smallest models find the traps.** Ministral 3B got 49 and Llama 3.1 8B got 53. They lost marks across sarcasm, what a word refers to and what is left unsaid.

How far to trust it: this is one run of a small set written for this project,
so a gap of one or two questions means nothing. Ten models scored full
marks, so the questions are too easy to rank the best ones. The times include
the gateway and change with how busy each provider is.

The [questions](frontend/src/study/questions.json) and
[every answer](frontend/src/study/results.json) are in the repo. To run it again
with [your own provider](#bring-your-own-models), which costs well under a dollar:

```bash
cd frontend
MODEL_API_URL=https://openrouter.ai/api/v1 MODEL_API_KEY=your-key npm run study
```

Set the ids in [`models.json`](frontend/src/study/models.json) to the names your
provider uses. The published run also set `REASONING_EFFORT=low`, for providers
that take it.

## Run it locally

You need Node.js 20.9 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The model file is in the repo, so scoring, batches,
themes and search work with nothing else to set up. The Chat and Model lab tabs
also need a [model provider](#bring-your-own-models).

Or with Docker, and no Node.js on your machine:

```bash
docker compose up
```

That builds the web app and serves it on http://localhost:3000. Add
`--profile api` to start the HTTP API on http://localhost:8000 as well.

### The command line tool (optional)

You need Python 3.10 or newer.

```bash
pip install -e cli
spa examples/reviews.csv
```

It prints the split by label, the most common emotions and the strongest
messages, and writes `examples/reviews.scored.csv` in the same layout the Batch
tab downloads. Everything runs on your machine with the model files already in
the repo. See [`cli/README.md`](cli/README.md) for the options, and
[`examples/`](examples) for the sample files, which are made up and free to
reuse.

### The API (optional)

You need Python 3.10 or newer. The first run downloads the model, around 500 MB.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn api:app --reload --port 8000
```

- `GET /` health check
- `GET /model-info` model name and label list
- `POST /analyse` takes `{"text": "..."}` (1 to 2000 characters) and returns `text`, `label`, `score` and the `scores` for all three classes
- `POST /analyse/batch` takes `{"texts": ["..."]}` (1 to 100 texts) and returns one result per text

See [`backend/README.md`](backend/README.md) for examples and Docker.

### Bring your own models

The Chat and Model lab tabs talk to language models through the chat completions
format, which most providers share. Pick one, and put its address and your key
in `frontend/.env.local`:

```bash
cd frontend
cp .env.example .env.local
```

| Where the models run | `MODEL_API_URL` | Good for |
| --- | --- | --- |
| [OpenRouter](https://openrouter.ai) | `https://openrouter.ai/api/v1` | Open and closed models with one key |
| [Hugging Face](https://huggingface.co/docs/inference-providers) | `https://router.huggingface.co/v1` | Open weight models, using your Hugging Face token |
| [Baseten](https://docs.baseten.co/inference/model-apis/overview) | `https://inference.baseten.co/v1` | Open weight models, or one you deploy yourself |
| Your own machine | `http://localhost:8000/v1` | Nothing leaves your computer and there is no key |

To run one yourself, [vLLM](https://docs.vllm.ai) downloads the weights from
Hugging Face and serves them in the same format.
[gpt-oss 20B](https://huggingface.co/openai/gpt-oss-20b) needs a graphics card
with about 16 GB of memory:

```bash
vllm serve openai/gpt-oss-20b --tool-call-parser openai --enable-auto-tool-choice
```

Then check two things:

1. **Names.** Providers name the same model differently. Change each `id` in [`models.ts`](frontend/src/agent/models.ts) to the one your provider lists, and delete the models it does not have. The Chat tab starts with `DEFAULT_MODEL` from the same file.
2. **Prices.** The costs on the page come from the prices in that file, so set them to what you pay.

The chat needs a model that can call tools. The lab works with any of them.

The live app is hosted on Vercel and uses its AI Gateway, which is what the code
falls back to when no address is set.

### The AI routes

Everything outside the Chat and Model lab tabs works without these.

- `POST /api/answer` takes a model, a question, up to five passages and up to two earlier notes, and returns the answer with its time, tokens and cost. The Model lab calls it once for each model in a race.
- `POST /api/agent` relays one turn of a chat. The tools the model may ask for run in the visitor's browser, not on the server. The Chat tab loops between the two for up to six turns.

On your own machine calls are counted in memory, so the limits below hold until
you restart. To put it online on Vercel, set `VISITOR_HASH_SECRET` to any long
random string and connect a private
[Blob](https://vercel.com/docs/vercel-blob) store for the counts. Without both,
the routes make no calls there, because nothing would be capping your bill.

| Limit | Value |
| --- | --- |
| Models | Only the ones in [`models.ts`](frontend/src/agent/models.ts), answers capped at 900 tokens |
| Chat request | 12 messages, 8 blocks a message, 2,000 characters a block, 40,000 characters in all |
| Lab question | 500 characters, 5 passages of 600, 2 notes of 1,500 |
| Per visitor | 30 calls a day, so a race of three models uses three |
| Everyone | 300 calls a day |

A call is counted before it is made, and if it cannot be counted it is not
made. Only counts are stored, against a daily hash of the caller's address.
No text is written anywhere on the server.

## Tests

```bash
cd frontend && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
cd backend && pip install -r requirements-dev.txt && ruff check . && pytest
pip install -e "cli[dev]" && cd cli && ruff check . && pytest
```

All three sets run in GitHub Actions on every push. The backend tests stub the
model, so they need no download. The command line tests run the real model
files from the repo.

## Project layout

```
frontend/   Next.js app in TypeScript. src/analysis holds the worker and the scoring logic, src/components the UI, src/agent the AI routes, their limits and the tool loop, src/library the vector database, memory and model races, src/study the language study.
cli/        Python command line tool that scores a file with the same model files.
backend/    FastAPI server for scores over HTTP.
examples/   Made up sample reviews and support messages to try it with.
training/   Scripts that fine tune, export and score the browser models.
```

## Design decisions and trade offs

- **Model in the browser instead of on a server.** A hosted Python model means a cold start, a bill and visitor text crossing the network. Running it on the visitor's device removes all three. The cost is a one off download on the first visit.
- **A small model over the most accurate one.** The RoBERTa model the API uses is several times larger. The fine tuned MiniLM gives up some accuracy to be small enough for a phone on mobile data.
- **Percentages that add up.** Rounding three scores separately can show 99.9% or 100.1%. The app rounds with the largest remainder method so the three always total 100.0%.
- **Calibrate the scores rather than print them raw.** An app that shows a percentage to one decimal place should be able to say what that percentage is worth. Temperature scaling needs one fitted number and no retraining, and it cannot change which label wins. The catch is that clear messages now read 94% where they used to read 99%, which looks less impressive and is closer to the truth.
- **Explain on request, not on arrival.** Every figure has a note on how to read it, but the note sits behind a small button beside the heading. The page stays about the message, and the caveats are one tap away rather than gone.
- **Word impact by removal, not attention.** Removing a word and scoring again treats the model as a black box. It shows what changed the score without claiming to read the model's reasoning, and it costs one extra pass per word, so it is capped at 60 words.
- **Half the download for the same answers.** The zero shot model was trained in 16 bit floats but published as a 32 bit ONNX file of 51.1 MB, and its 8 bit file gave poor labels. `training/export_label_model.py` stores the weights as 16 bit with a cast back to 32 bit on load, which gives a 25.6 MB file whose logits match the original.
- **Limits before features.** A public page that can call a paid API needs its ceiling built first. The agent route validates and counts every call before it reaches the model, uses a conditional write so two calls at once cannot both slip under the cap, and refuses to answer if its counter is unreachable.
- **The language model plans, the browser models measure.** The chat model is told never to state a score itself. It asks for a tool, the browser runs it and sends back one plain sentence of numbers, and the visitor sees that same sentence. A rewrite is scored again rather than described as better.
- **One message at a time, even in a batch.** An 8 bit model sets its number ranges from everything it is given at once, padding included. Scored in padded batches of 25, a third of my example messages moved by more than a point and one changed label. So every message goes through the model alone, in the app, the command line tool and the accuracy test, and gets the same score wherever it appears.
- **Themes without a language model.** Grouping is plain clustering over sentence embeddings, and a theme is named with the words it uses more than the other messages do. It is less polished than a written summary, but it runs on the device, gives the same answer every time and cannot make anything up.
- **A vector database in the visitor's browser.** A hosted one would mean holding other people's documents. Running Postgres on their device gives the same SQL and the same index with nothing to look after. The cost is a one off download of a few megabytes, made only when the lab is opened, and a library that does not follow the visitor to another device. Two tabs cannot safely write to it at once, so the second one gets a temporary copy and says so.
- **Backed, not correct.** The lab counts an answer sentence as backed when at least half of its words are in the passages and so is every number. It is easy to check by eye and [caught more than closeness in meaning did](#does-the-backed-count-notice-a-made-up-sentence), but a sentence can use the same words and still get it wrong, so the page says it is not proof.
- **Share links without a database.** The text lives in the link itself, after the `#`, so there is nothing to store and nothing to leak.

## Contributing

Fixes and ideas are welcome. Fork the repo, pick one of the
[good first issues](https://github.com/joshuaboladuro/sentiment_prompt_analyser/labels/good%20first%20issue)
or bring your own idea, and open a pull request.
[`CONTRIBUTING.md`](CONTRIBUTING.md) covers set up and the checks to run.

## Licence

Copyright © 2025-2026 [Joshua Boladuro](https://joshuaboladuro.com).

The code is under the [MIT licence](LICENSE), so you can use and change it as
long as my copyright notice and the licence stay with every copy. The models
and libraries it uses belong to their own authors and keep their own licences.
