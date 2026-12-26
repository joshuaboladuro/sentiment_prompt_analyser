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

**Score a message**

- Positive, neutral and negative to one decimal place, always adding up to 100.0%, updating as you type.
- Which words moved the score and by how much, plus a score for each sentence.
- The strongest of 28 emotions, and intent, topic and tone if you ask for them.
- A warning when a message does not look like English, which is the only language the model learned.
- Two versions side by side in Compare, with a check that a rewrite still makes the same point.

**Score a lot of messages**

- Paste up to 1,000 lines or upload a CSV, then filter, sort and download the results.
- Split them by any column, such as product or region, and see how they change over time.
- Group them into themes, split more finely when every message is about one subject, or search them by meaning.
- Save a written report, or do the same from the terminal with `spa reviews.csv`.

**Try language models on your own text**

- The Model lab puts one question to up to three models at once, using passages from documents you add. You see the time, the cost and how much of each answer your documents back up.
- Your documents sit in Postgres with pgvector, which runs inside the browser. Only the few passages a question needs are sent to a model.
- The Chat tab can score, rewrite, compare and search for you, and shows each step.
- The Study tab has 64 questions on sarcasm, idioms and what is left unsaid, answered by twenty models, and 48 harder ones for small models. You can try them yourself.

There is no account and no tracking of what you type. Only Chat and the Model lab
send text to a server, and it isn't stored there.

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

![A blunt and a kind version side by side, with the change in points for each label, the words taken out and put in, how close the two are in meaning and a check that says to read both again](docs/screenshots/compare.png)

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
visitor asks for intent, topic and tone, or when the chat rewrites something.
Typing never blocks because the models run off the main thread, and the app
itself is a static site. When the text changes, the page tells the worker to
drop what it was still scoring for the old text, so editing a long message does
not queue up work nobody will see.

A model that fails to download is tried twice more on its own. If it still
fails, the page says so and offers another try, which starts a new worker and
keeps the text already typed.

## The model

The default model is `sentence-transformers/all-MiniLM-L6-v2` fine tuned on the
[TweetEval](https://huggingface.co/datasets/cardiffnlp/tweet_eval) sentiment
task and quantised to 8 bit weights.

| Model                            | Download | Accuracy | Macro recall |
| -------------------------------- | -------- | -------- | ------------ |
| MiniLM-L6 fine tuned, 8 bit ONNX | 23.1 MB  | 68.3%    | 69.3%        |

Measured on the TweetEval sentiment test split with the same file the browser
loads, one tweet at a time, which is how the app scores. Macro recall is the
official measure for the task. The scripts in
[`training/`](training) rebuild and score the model from scratch.

Most of its mistakes involve a neutral tweet. It took positive for negative, or
the other way round, in 190 of the 12,284, which is 1.5%.

| People said | Read as positive | Read as neutral | Read as negative |
| ----------- | ---------------- | --------------- | ---------------- |
| Positive    | 69.9%            | 26.9%           | 3.2%             |
| Neutral     | 14.6%            | 63.8%           | 21.6%            |
| Negative    | 2.9%             | 23.0%           | 74.1%            |

On its own the model is too sure of itself: when it claimed 90% or more, it was
right 82.0% of the time. One number, a temperature of 1.68 fitted on the
separate validation split, evens that out without changing any label.

| Top score   | Right, model on its own | Right, calibrated |
| ----------- | ----------------------- | ----------------- |
| 90% or more | 82.0%                   | 91.6%             |
| 80 to 90%   | 65.9%                   | 79.5%             |
| 70 to 80%   | 58.7%                   | 68.0%             |
| 60 to 70%   | 51.8%                   | 60.1%             |
| 50 to 60%   | 50.1%                   | 53.2%             |
| Under 50%   | 44.6%                   | 45.6%             |

Weighted by how many tweets fall in each row, the gap between what the model
claimed and how often it was right fell from 13.9 points to 4.1 on the test
split. It still claims a little too much between 60% and 90%. The HTTP API uses
a different model, and its scores are not calibrated.

![The model figures with a bar for each level of confidence showing how often the label was right, beside a line for what the model claimed](docs/screenshots/confidence.png)

It was trained on English tweets, so it is at its best on short, informal
English and can miss sarcasm. In other languages it is close to guessing: 36.2%
right on French tweets, against 70.8% on a matching set of English ones. An
angry message in French, "C'est vraiment nul, je ne reviendrai jamais.", comes
out 91.5% neutral, so the page warns you when a message looks like another
language.

## Evaluations

Every number the app shows about itself comes from a test in this repo. Open
"How accurate is it?" at the foot of the page to see them all.

![Eighteen tests as one figure each, in four groups, with the sentiment one open and a table of what the model said for each label people gave](docs/screenshots/evals.png)

| What is tested                     | How                                                                                                     | Result                                                                                                                                                                                    |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sentiment                          | 12,284 public test tweets the model never saw                                                           | 68.3% accuracy, 69.3% macro recall                                                                                                                                                        |
| Honest percentages                 | Claimed confidence against how often it was right, on the same tweets                                   | Average gap cut from 13.9 points to 4.1                                                                                                                                                   |
| Noticing another language          | 136,423 phrases in 50 languages, and 11,826 English tweets                                              | 99.3% noticed, and 0.6% of the English tweets wrongly questioned ([details](docs/evaluations.md#does-it-notice-when-a-message-is-not-in-english))                                         |
| Emotions                           | 5,427 public comments labelled by people                                                                | The emotion it names matched theirs 61.4% of the time ([details](docs/evaluations.md#do-people-see-the-same-emotion))                                                                     |
| Intent                             | 7,081 public texts that people had already sorted, six of the seven intents                             | 64.4% right, averaged over the six ([details](docs/evaluations.md#does-it-see-what-a-message-is-for))                                                                                     |
| Tone                               | 1,792 public comments that people marked as angry, excited or neutral                                   | 66.1% right, averaged over the three, but a third of plain comments get called angry ([details](docs/evaluations.md#does-it-hear-the-right-tone))                                         |
| Topic                              | 12,952 public customer support requests, seven topics                                                   | 72.5% right                                                                                                                                                                               |
| Close in meaning                   | 1,379 public pairs of sentences that people scored for how alike they are                               | A rank correlation of 0.82 with people, but opposites can look close ([details](docs/evaluations.md#is-close-in-meaning-what-people-would-say))                                           |
| Same point                         | 5,000 public pairs, each a paraphrase or an opposite                                                    | 89.3% of the opposites caught, and 4.4% of the paraphrases wrongly questioned ([details](docs/evaluations.md#does-it-notice-when-a-rewrite-says-the-opposite))                            |
| Themes                             | 200 batches of public questions that people sorted into topics                                          | Two messages in one theme share a topic 92.8% of the time ([details](docs/evaluations.md#do-the-themes-match-the-topics-people-see))                                                      |
| Language understanding             | 64 questions on eight skills, put to 20 open and closed models                                          | [The language study](#the-language-study)                                                                                                                                                 |
| Harder language questions          | 48 trickier questions, each asked three ways, put to 8 open models that fit on a laptop                 | From 58.3% to 75.0% right. All eight missed the same five every time ([details](docs/evaluations.md#how-do-small-models-do-on-harder-questions))                                          |
| Finding the right passage          | 5,928 public questions about 35 documents, one document in the library at a time                        | A passage with the answer in the first five for 94.7% ([details](docs/evaluations.md#does-the-library-find-the-right-passage))                                                            |
| Admitting there is no answer       | 208 public questions put to one small open model, Ministral 3 3B at 4 bits                              | It said so for 75.7% of questions about something else, but only 20.0% of those written to look answerable ([details](docs/evaluations.md#does-a-model-say-when-your-text-has-no-answer)) |
| Picking the right tool in the chat | 48 requests written for this project, put to one small open model, Ministral 3 3B at 4 bits             | 85.4% used the tool that was needed, or none when none was ([details](docs/evaluations.md#does-the-chat-pick-the-right-tool))                                                             |
| Kinder rewrites                    | 40 negative public comments, rewritten by the same small model                                          | 87.5% came out less negative, but only 25.0% passed the same point check ([details](docs/evaluations.md#is-a-kinder-rewrite-really-kinder-and-still-the-same-message))                    |
| Spotting a made up sentence        | 5,470 sentences from 875 answers, marked by people                                                      | 56.4% of the made up ones flagged, and 12.9% of the sound ones ([details](docs/evaluations.md#does-the-backed-count-notice-a-made-up-sentence))                                           |
| Answers from your text             | Each sentence of a Model lab answer against the passages it was given                                   | Shown on every answer                                                                                                                                                                     |
| Made up citations                  | Citations to a passage that was never given                                                             | Pointed out on the answer                                                                                                                                                                 |
| Rewrites                           | The rewrite scored beside the original, with how close the two are and whether they make the same point | Shown on every rewrite, and measured again if the answer words it differently                                                                                                             |
| Made up scores                     | Any score in a chat answer that no step measured                                                        | Gets a note under it                                                                                                                                                                      |

The first seventeen can be repeated from [`training/`](training), `npm run study`
and the `npm run eval:` scripts named below. The rest run live on each answer.

How each test was run, and how far to trust it, is in [`docs/evaluations.md`](docs/evaluations.md).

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
so a gap of a few marks can be luck. One small model asked ten times over scored
anywhere from 42 to 48 ([details](docs/evaluations.md#how-much-of-a-study-score-is-chance)).
Ten models scored full marks, so the questions are too easy to rank the best ones, and a
[harder set](docs/evaluations.md#how-do-small-models-do-on-harder-questions) has been started. The times include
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

| Where the models run                                             | `MODEL_API_URL`                    | Good for                                          |
| ---------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------- |
| [OpenRouter](https://openrouter.ai)                              | `https://openrouter.ai/api/v1`     | Open and closed models with one key               |
| [Hugging Face](https://huggingface.co/docs/inference-providers)  | `https://router.huggingface.co/v1` | Open weight models, using your Hugging Face token |
| [Baseten](https://docs.baseten.co/inference/model-apis/overview) | `https://inference.baseten.co/v1`  | Open weight models, or one you deploy yourself    |
| Your own machine                                                 | `http://localhost:8000/v1`         | Nothing leaves your computer and there is no key  |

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

| Limit        | Value                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------ |
| Models       | Only the ones in [`models.ts`](frontend/src/agent/models.ts), answers capped at 900 tokens |
| Chat request | 12 messages, 8 blocks a message, 2,000 characters a block, 40,000 characters in all        |
| Lab question | 500 characters, 5 passages of 600, 2 notes of 1,500                                        |
| Per visitor  | 30 calls a day, so a race of three models uses three                                       |
| Everyone     | 300 calls a day                                                                            |

A call is counted before it is made, and if it cannot be counted it is not
made. Only counts are stored, against a daily hash of the caller's address.
No text is written anywhere on the server.

## Tests

```bash
cd frontend && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
cd backend && pip install -r requirements.txt -r requirements-dev.txt && ruff check . && pytest
pip install -e "cli[dev]" && cd cli && ruff check . && pytest
```

All three sets run in GitHub Actions on every push. The backend tests stub the
model, so they need no download. The command line tests run the real model
files from the repo.

A shorter set opens the built app and uses it in Chromium, Firefox and WebKit,
the engine behind Safari, at laptop and iPhone size:

```bash
cd frontend && npx playwright install && npm run build && npm run test:browsers
```

## Project layout

```
frontend/   Next.js app in TypeScript. src/analysis holds the worker and the scoring logic, src/components the UI, src/agent the AI routes, their limits and the tool loop, src/library the vector database, memory and model races, src/study the language study.
cli/        Python command line tool that scores a file with the same model files.
backend/    FastAPI server for scores over HTTP.
examples/   Made up sample reviews and support messages to try it with.
training/   Scripts that fine tune, export and score the browser models.
```

## Design decisions

- **The models run in your browser.** There's no server to wake up, no bill and no text to look after. You pay for it with one download on the first visit.
- **Small beats most accurate here.** The RoBERTa model behind the API is several times bigger. MiniLM gives up some accuracy so it works on a phone.
- **The percentages are calibrated.** Clear messages now read 94% where they used to read 99%. It looks less impressive, but it's closer to the truth.
- **The chat model never makes up a score.** It asks for a tool, the browser does the measuring, and you see the same numbers it does.
- **Limits came first.** Every paid call is counted before it's made. If the count can't be read, the call isn't made.

The rest are in [`docs/design-decisions.md`](docs/design-decisions.md).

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
