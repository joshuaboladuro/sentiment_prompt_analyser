# Backend

FastAPI server that wraps a pre-trained transformer sentiment model
(`cardiffnlp/twitter-roberta-base-sentiment-latest`) and exposes it over HTTP.

## Endpoints

- `GET /`: health check.
- `GET /model-info`: returns the model name and the three sentiment labels.
- `POST /analyse`: body `{"text": "..."}`, returns `{"text", "label", "score"}`.
  `label` is one of `positive`, `neutral`, `negative`. `score` is the model
  confidence in `[0, 1]`.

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
pytest
```

## Docker

```bash
cd backend
docker build -t spa-backend .
docker run --rm -p 8000:8000 spa-backend
```
