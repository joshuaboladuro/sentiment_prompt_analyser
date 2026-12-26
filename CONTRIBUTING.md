# Contributing

Thanks for taking a look. This is a personal project, but fixes, ideas and
forks are all welcome.

## Getting set up

Press **Fork** at the top of the repo page to make your own copy, then clone it:

```bash
git clone https://github.com/YOUR-USERNAME/sentiment_prompt_analyser
cd sentiment_prompt_analyser/frontend
npm install
npm run dev
```

The model files are in the repo, so the app works straight away at
http://localhost:3000 with no keys or accounts. The command line tool and the
API have their own short set up steps in [`cli/README.md`](cli/README.md) and
[`backend/README.md`](backend/README.md).

## Where things live

| Folder | What is in it |
| --- | --- |
| `frontend/src/analysis` | The web worker that runs the models, and the scoring logic around it |
| `frontend/src/components` | The UI, one component per file |
| `frontend/src/agent` | The AI routes, their limits and the tool loop |
| `cli` | The `spa` command line tool |
| `backend` | The FastAPI server |
| `training` | Scripts that build and score the model files |
| `examples` | Made up sample data |

## Before you open a pull request

Run the checks for the part you changed. CI runs all of them on every push.

```bash
cd frontend && npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
cd backend && ruff check . && pytest
cd cli && ruff check . && pytest
```

A few things that keep the project easy to read:

- One change per pull request, in small commits with plain messages such as "Add /model-info endpoint".
- A test with every change in behaviour.
- Comments only where the reason is not obvious from the code.
- No new accounts, keys or paid services. Everything except the Chat and Model lab tabs has to work with none.
- Any accuracy figure shown in the app or the README comes from a script in `training/` or from the model's own card, with the source named.

## Something to pick up

The [open issues](https://github.com/joshuaboladuro/sentiment_prompt_analyser/issues)
say what is needed and where to look in the code. The ones marked
[good first issue](https://github.com/joshuaboladuro/sentiment_prompt_analyser/labels/good%20first%20issue)
are small, and some need no code at all. Leave a comment on the one you would
like, so two people do not do the same work.

When it is ready, push a branch to your fork and open a pull request here.
Your own ideas are welcome too. For anything big, open an issue first.

## Reporting a problem

Open an issue with the exact message you typed, which tab you were in, what
you saw and what you expected. Small changes in wording can change a score, so
the exact text matters.
