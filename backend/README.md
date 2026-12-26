# Backend

FastAPI server that wraps a pre-trained transformer sentiment model
(`cardiffnlp/twitter-roberta-base-sentiment-latest`) and exposes it over HTTP.

## Endpoints

- `GET /`: health check.
- `GET /model-info`: returns the model name and the three sentiment labels.
- `POST /analyse`: body `{"text": "..."}` (1 to 2000 characters), returns
  `{"text", "label", "score", "scores"}`. `scores` holds the model probability
  for each of `positive`, `neutral` and `negative`. `label` is the highest of
  the three and `score` is its probability. User names and links are masked
  before scoring, as in the model's training data, and anything past 512 tokens
  is not read.
- `POST /analyse/batch`: body `{"texts": ["...", "..."]}` (1 to 100 texts),
  returns `{"results": [...]}` with one `/analyse` style result per text, in
  the same order.

```bash
curl -s localhost:8000/analyse -H 'content-type: application/json' \
  -d '{"text": "Honestly, the food was incredible."}'
```

## Run locally

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn api:app --reload --port 8000
```

The first request downloads the model weights, so it will be slow. Subsequent
requests reuse the cached weights.

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
pytest
```

The default run stubs the model, so it needs no download. `pytest -m slow`
also runs the smoke tests against the real weights.

## Docker

From the root of the repo, this starts the API on http://localhost:8000 beside
the web app:

```bash
docker compose --profile api up
```

Or build the API image on its own:

```bash
cd backend
docker build -t spa-backend .
docker run --rm -p 8000:7860 spa-backend
```

The image installs the CPU build of PyTorch and downloads the model while it
builds, so the first request is answered straight away.
